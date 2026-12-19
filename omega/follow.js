const styles = {
  equilibrio: "Equilibra escucha, análisis y una acción.",
  práctica: "Prioriza ensayar un paso concreto y pedir evidencia.",
  reflexión:
    "Empieza por una pregunta y comprueba el supuesto antes de aconsejar.",
};
const version = "SELECT * FROM omega_a33.strategies ORDER BY id DESC LIMIT 1";
function slots(now) {
  const d = new Date(now.getTime() - 14400000),
    day = d.toISOString().slice(0, 10),
    m = d.getUTCHours() * 60 + d.getUTCMinutes(),
    month = +day.slice(5, 7);
  const slot =
    m >= 420 && m <= 630 ? "AM" : m >= 1230 && m <= 1410 ? "PM" : null;
  const periods = slot === "PM" ? [["diario", 1]] : [];
  if (d.getUTCDay() === 0) periods.push(["semanal", 7]);
  if (d.getUTCDate() === 1) {
    periods.push(["mensual", 30]);
    if (month % 3 === 1) periods.push(["trimestral", 90]);
    if (month === 1) periods.push(["anual", 365]);
  }
  return { day, slot, periods };
}
async function tick(q, now = new Date()) {
  const { day, slot, periods } = slots(now);
  if (!slot) return "fuera de horario";
  const key = day + slot;
  const [p] = await q(
    "SELECT *, (SELECT max(created) FROM omega_a33.turns) AS activity,(SELECT max(created) FROM omega_a33.inbox) AS last FROM omega_a33.policy",
  );
  const log = async (reason) => {
    await q(
      "INSERT INTO omega_a33.cadence(slot,reason) VALUES($1,$2) ON CONFLICT(slot) DO UPDATE SET reason=excluded.reason,updated=now() WHERE omega_a33.cadence.reason<>$3 AND omega_a33.cadence.reason<>excluded.reason",
      [key, reason, "publicado"],
    );
    return reason;
  };
  if (!p.enabled) return log("desactivado");
  if (p.muted > now) return log("silenciado");
  if (p.activity && now - p.activity < 5400000)
    return log("actividad reciente");
  if (p.last && now - p.last < 36000000) return log("pausa de diez horas");
  const [pending] = await q(
    "SELECT (SELECT count(*) FROM omega_a33.audits WHERE reviewed IS NULL AND (plan->>'due')::timestamptz <= $1)+(SELECT count(*) FROM omega_a33.memory WHERE review_at <= $1 AND outcome IS NULL)+(SELECT count(*) FROM omega_a33.ms_omega_predictions WHERE status='open' AND target_window_end <= $1) AS n",
    [now],
  );
  const parts = +pending.n
    ? [
        slot === "AM"
          ? "¿Qué revisión quieres priorizar hoy?"
          : "¿Qué ocurrió frente a lo previsto?",
        pending.n + " revisiones pendientes.",
      ]
    : [];
  const due = await q(
    `SELECT * FROM (SELECT DISTINCT ON (lower(project),lower(metric)) project,metric,amount,target,review FROM omega_a33.portfolio WHERE metric IS NOT NULL ORDER BY lower(project),lower(metric),id DESC) m WHERE review<=$1 AND amount<target ORDER BY review LIMIT 1`,
    [day],
  );
  if (due.length) {
    const d = due[0];
    parts.push(
      "Revisa " +
        d.project +
        " · " +
        d.metric +
        " " +
        d.amount +
        " de " +
        d.target +
        ". ¿Cuál es el resultado actualizado?",
    );
  }
  for (const [name, days] of periods) {
    const r = await require("./reports").report(q, days, now);
    if (r.summary) parts.push("Balance " + name + " · " + r.summary);
  }
  const topic = p.research_topic;
  const scheduled =
    slot === "AM" &&
    periods.some(([name]) => name === "semanal") &&
    Object.hasOwn(require("./cognition").topics, topic);
  if (scheduled) parts.push("Investigación semanal · " + topic);
  if (!parts.length) return log("sin pendientes");
  const posted = await q(
    "INSERT INTO omega_a33.inbox(slot,message,created) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING slot",
    [key, parts.join(" "), now],
  );
  if (posted.length && scheduled) {
    try {
      const results = await require("./core").search(
        require("./cognition").topics[topic],
      );
      await q("UPDATE omega_a33.inbox SET sources=$2 WHERE slot=$1", [
        key,
        JSON.stringify(results),
      ]);
    } catch {
      await q(
        "UPDATE omega_a33.inbox SET message=message||' · Sin resultados disponibles' WHERE slot=$1",
        [key],
      );
    }
  }
  return log(posted.length ? "publicado" : "duplicado");
}
async function state(q) {
  const history = await q(
    "SELECT * FROM omega_a33.strategies ORDER BY id DESC",
  );
  const reviews = await q(
    "SELECT a.*,t.created,t.body->>'mode' AS mode FROM omega_a33.audits a JOIN omega_a33.turns t ON t.id=a.turn_id ORDER BY turn_id DESC",
  );
  const stats = history.map((v) => {
    const items = reviews.filter((x) => x.version === v.id && x.reviewed);
    const good = items.filter((x) => x.result === "útil").length,
      bad = items.filter((x) => x.result === "falló").length;
    return {
      ...v,
      good,
      bad,
      unknown: items.length - good - bad,
      alert: good + bad >= 5 && bad / (good + bad) > 0.6,
    };
  });
  return { stats, reviews };
}
function install(app, q, audit) {
  const active = async () => (await q(version))[0];
  app.get("/api/report/:days", async (req, res) => {
    const n = Number(req.params.days);
    if (![1, 7, 30, 90, 365].includes(n)) return res.sendStatus(400);
    res.json(await require("./reports").report(q, n));
  });
  app.get("/api/follow", async (req, res) =>
    res.json({
      ...(await state(q)),
      policy: (await q("SELECT * FROM omega_a33.policy"))[0],
      inbox: await q(
        "SELECT * FROM omega_a33.inbox ORDER BY created DESC LIMIT 20",
      ),
      cadence: await q(
        "SELECT * FROM omega_a33.cadence ORDER BY updated DESC LIMIT 8",
      ),
      commitments: await q(
        "SELECT id,note,review_at,outcome FROM omega_a33.memory WHERE review_at IS NOT NULL ORDER BY review_at DESC",
      ),
      topics: Object.keys(require("./cognition").topics),
      styles,
    }),
  );
  app.get("/api/export", async (req, res) => {
    const exportData = { created: new Date(), schema: "shadow-4" };
    for (const name of [
      "memory",
      "turns",
      "portfolio",
      "progress",
      "ms_omega_predictions",
      "ms_omega_identity_drills",
      "strategies",
      "audits",
      "inbox",
      "policy",
      "cadence",
    ])
      exportData[name] = await q("SELECT * FROM omega_a33." + name);
    res.attachment("Shadow.json").json(exportData);
  });
  app.get("/api/unread", async (req, res) =>
    res.json(
      (await q("SELECT count(*) AS n FROM omega_a33.inbox WHERE NOT seen"))[0],
    ),
  );
  app.post("/api/follow", async (req, res) => {
    const { op, id, note, result, style, hours } = req.body || {};
    const valid = (s) => typeof s === "string" && s.trim() && s.length <= 2000;
    let r;
    if (
      op === "research" &&
      (note === null || Object.hasOwn(require("./cognition").topics, note))
    )
      r = await q(
        "UPDATE omega_a33.policy SET research_topic=$1 RETURNING id",
        [note],
      );
    else if (op === "seen")
      r = await q("UPDATE omega_a33.inbox SET seen=true WHERE NOT seen");
    else if (
      op === "policy" &&
      typeof req.body.enabled === "boolean" &&
      [0, 24, 168].includes(hours)
    )
      r = await q("UPDATE omega_a33.policy SET enabled=$1,muted=$2", [
        req.body.enabled,
        hours ? new Date(Date.now() + hours * 3600000) : null,
      ]);
    else if (op === "restore" && /^\d+$/.test(id))
      r = await q(
        "INSERT INTO omega_a33.strategies(style,reason,source_id) SELECT style,'Recuperación de v'||id,id FROM omega_a33.strategies WHERE id=$1 RETURNING id",
        [id],
      );
    else if (op === "style" && Object.hasOwn(styles, style) && valid(note))
      r = await q(
        "INSERT INTO omega_a33.strategies(style,reason) VALUES($1,$2)",
        [style, note],
      );
    else if (!/^\d+$/.test(id)) return res.sendStatus(400);
    else if (op === "commit" && valid(note))
      r = await q(
        "UPDATE omega_a33.memory SET outcome=$2 WHERE id=$1 AND outcome IS NULL RETURNING id",
        [id, note],
      );
    else if (op === "forget")
      r = await q(
        "DELETE FROM omega_a33.audits WHERE turn_id=$1 RETURNING turn_id",
        [id],
      );
    else if (op === "track" && valid(note)) {
      r = await q(
        "INSERT INTO omega_a33.audits(turn_id,version,plan) SELECT id,coalesce((body->>'version')::bigint,0),jsonb_build_object('advice',left(body->>'reply',1500),'expected',$2::text,'due',now()+interval '1 day') FROM omega_a33.turns WHERE id=$1 ON CONFLICT DO NOTHING RETURNING turn_id",
        [id, note],
      );
    } else if (
      op === "resolve" &&
      valid(note) &&
      ["útil", "falló", "incierto", "no ejecutado"].includes(result)
    ) {
      const [row] = await q(
        "SELECT a.*,t.body->>'model' AS author FROM omega_a33.audits a JOIN omega_a33.turns t ON t.id=a.turn_id WHERE a.turn_id=$1 AND a.reviewed IS NULL",
        [id],
      );
      if (!row) return res.sendStatus(409);
      let review;
      try {
        review = await audit({
          author: row.author,
          plan: row.plan,
          result,
          outcome: note,
        });
      } catch {
        return res.status(502).json({ error: "Revisión no disponible" });
      }
      r = await q(
        "UPDATE omega_a33.audits SET reviewed=now(),outcome=$2,result=$3,audit=$4 WHERE turn_id=$1 AND reviewed IS NULL RETURNING turn_id",
        [id, note, result, JSON.stringify(review)],
      );
    } else return res.sendStatus(400);
    if (!r.length && !["seen", "policy", "style"].includes(op))
      return res.sendStatus(409);
    res.json({});
  });
  return {
    active,
    async context(mode) {
      const current = await active();
      const lessons = await q(
        "SELECT a.result,a.audit FROM omega_a33.audits a JOIN omega_a33.turns t ON t.id=a.turn_id WHERE a.reviewed IS NOT NULL AND a.version IN ($1,$3) AND (t.body->>'mode'=$2 OR $2='auto') ORDER BY reviewed DESC LIMIT 4",
        [current.id, mode, current.source_id ?? current.id],
      );
      const [balance] = await q(
        "SELECT count(*) FILTER(WHERE result='falló')::int AS failures,count(*) FILTER(WHERE result IN ('útil','falló'))::int AS decided FROM omega_a33.audits WHERE version=$1 AND reviewed IS NOT NULL",
        [current.id],
      );
      const review =
        balance.decided >= 5 && balance.failures / balance.decided > 0.6;
      return {
        version: current.id,
        style: styles[current.style],
        lessons,
        balance,
        review,
      };
    },
  };
}
module.exports = { install, tick, slots };
