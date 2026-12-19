const { randomUUID } = require("node:crypto");
const days = [
  "Historia y realidad actual",
  "Creencias y obstáculos",
  "Cómo razonas y aprendes",
  "Disciplina y ejecución",
  "Relaciones y emociones",
  "Ambición y recursos",
  "Síntesis y prioridades",
];
const facets = ["Histórica", "Actual", "Aspiracional", "Demostrada"];
const metrics = {
  "Claridad mental": "Días con una prioridad definida",
  "Pensamiento crítico": "Supuestos contrastados",
  "Inteligencia estratégica": "Decisiones con alternativas evaluadas",
  "Regulación emocional": "Situaciones en que aplicaste una pausa",
  Disciplina: "Compromisos cumplidos a tiempo",
  Ejecución: "Entregas terminadas",
  "Inteligencia social": "Conversaciones con comprensión confirmada",
  Aprendizaje: "Conceptos aplicados sin ayuda",
  "Autonomía financiera": "Gastos cubiertos con ingresos propios (USD)",
  "Coherencia personal": "Acciones alineadas con tus valores",
};
const modes = ["auto", "calibration", "identity", "train", "simulate", "blind"];
const drills = "omega_a33.ms_omega_identity_drills",
  pred = "omega_a33.ms_omega_predictions";
function install(app, q) {
  async function snapshot() {
    const records = await q(
      "SELECT *,day::text AS local_day FROM omega_a33.progress ORDER BY id DESC",
    );
    const today = (
      await q(
        "SELECT (now() AT TIME ZONE 'America/Puerto_Rico')::date::text AS today",
      )
    )[0].today;
    const baseline = records.filter((x) => x.kind === "calibration");
    const training = await q(
      "SELECT * FROM " + drills + " WHERE user_id='owner' ORDER BY id DESC",
    );
    const predictions = await q(
      "SELECT * FROM " + pred + " WHERE user_id='owner' ORDER BY id DESC",
    );
    const levels = {};
    for (const name of Object.keys(metrics)) {
      const last = training
        .slice()
        .sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at))
        .find((x) => x.identity_facet === name && x.status !== "assigned");
      levels[name] = last
        ? Math.max(
            1,
            Math.min(
              5,
              last.difficulty + (last.status === "completed" ? 1 : -1),
            ),
          )
        : 1;
    }
    return {
      days,
      facets,
      metrics,
      records,
      training,
      predictions,
      levels,
      today,
      next: days.find((d) => !baseline.some((x) => x.facet === d)) || null,
      done: baseline.some((x) => x.local_day === today),
    };
  }
  app.get("/api/growth", async (req, res) => res.json(await snapshot()));
  app.post("/api/growth", async (req, res) => {
    const { kind, facet, note, achieved, planned, criterion, until } =
      req.body || {};
    const valid = (t) => typeof t === "string" && t.trim() && t.length <= 2400;
    const bad = () => res.sendStatus(400);
    if (!valid(note)) return bad();
    const state = await snapshot();
    if (kind === "calibration") {
      if (state.done || !state.next || facet !== state.next)
        return res.sendStatus(409);
    } else if (kind === "identity") {
      if (!facets.includes(facet)) return bad();
    } else if (!Object.hasOwn(metrics, facet)) return bad();
    else if (kind === "metric") {
      if (
        ![achieved, planned].every(
          (n) => Number.isInteger(n) && n >= 0 && n <= 1e9,
        ) ||
        !planned ||
        achieved > planned
      )
        return bad();
    } else if (kind === "train") {
      if (!valid(criterion)) return bad();
      await q(
        "INSERT INTO " +
          drills +
          "(drill_id,user_id,identity_facet,blind_spot_summary,challenge_prompt,observable_criterion,difficulty) VALUES ($1,'owner',$2,'Sin confirmar',$3,$4,$5)",
        [randomUUID(), facet, note, criterion, state.levels[facet]],
      );
      return res.json({});
    } else if (kind === "prediction") {
      if (
        !valid(criterion) ||
        !Number.isFinite(Date.parse(until)) ||
        Date.parse(until) <= Date.now()
      )
        return bad();
      const { level = 1, probability = null } = req.body;
      if (
        ![1, 2, 3].includes(level) ||
        (probability !== null &&
          (!Number.isInteger(probability) ||
            probability < 1 ||
            probability > 99))
      )
        return bad();
      await q(
        "INSERT INTO " +
          pred +
          " (prediction_id,user_id,domain,hypothesis_text,basis_evidence,target_window_end,learning_level,probability,strategy_id,confidence_level) VALUES($1,'owner',$2,$3,$4,$5,$6,$7,(SELECT max(id) FROM omega_a33.strategies),$8)",
        [
          randomUUID(),
          facet,
          note,
          JSON.stringify([criterion]),
          until,
          level,
          probability,
          probability >= 80 ? "high" : probability >= 55 ? "medium" : "low",
        ],
      );
      return res.json({});
    } else return bad();
    const effort = req.body.effort ?? null;
    if (
      effort !== null &&
      (!Number.isInteger(effort) || effort < 0 || effort > 10000000)
    )
      return bad();
    const inserted = await q(
      "INSERT INTO omega_a33.progress(kind,facet,note,achieved,planned,effort) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING RETURNING id",
      [
        kind,
        facet,
        note.trim(),
        kind === "metric" ? achieved : null,
        kind === "metric" ? planned : null,
        effort,
      ],
    );
    return inserted.length ? res.json({}) : res.sendStatus(409);
  });
  app.post("/api/growth/close", async (req, res) => {
    const { id, status, note } = req.body || {};
    if (typeof note !== "string" || !note.trim() || note.length > 1500)
      return res.sendStatus(400);
    const d = ["completed", "dismissed"].includes(status);
    if (!d && !["verified", "falsified", "inconclusive"].includes(status))
      return res.sendStatus(400);
    const result = await q(
      (d
        ? "UPDATE " +
          drills +
          " SET status=$2,user_evidence=$3,completed_at=now() WHERE drill_id=$1 AND status='assigned'"
        : "UPDATE " +
          pred +
          " SET status=$2,observed_outcome=$3,resolved_at=now() WHERE prediction_id=$1 AND status='open'") +
        " AND user_id='owner' RETURNING id",
      [id, status, note.trim()],
    );
    return result.length ? res.json({}) : res.sendStatus(409);
  });
  app.delete("/api/growth/:type/:id", async (req, res) => {
    const table = new Map([
      ["record", "omega_a33.progress"],
      ["train", drills],
      ["prediction", pred],
    ]).get(req.params.type);
    if (!table || !/^\d+$/.test(req.params.id)) return res.sendStatus(400);
    await q("DELETE FROM " + table + " WHERE id=$1", [req.params.id]);
    res.json({});
  });
  return async (mode, facet) => {
    const s = await snapshot();
    const select = (kind) => s.records.filter((r) => r.kind === kind);
    return {
      mode,
      facet,
      level: s.levels[facet],
      levels: s.levels,
      day: s.next,
      done: s.done,
      baseline: select("calibration"),
      identity: facets
        .map((f) => select("identity").find((x) => x.facet === f))
        .filter(Boolean),
      metrics: Object.keys(metrics).flatMap((f) =>
        select("metric")
          .filter((x) => x.facet === f)
          .slice(0, 2),
      ),
      training: s.training
        .filter((x) => x.identity_facet === facet || !facet)
        .slice(0, 4),
      predictions: s.predictions.slice(0, 4),
    };
  };
}
module.exports = { install, modes, metrics, days };
