function calibration(list) {
  const groups = {};
  for (const r of list) {
    const key = [r.strategy_id ?? "anterior", r.learning_level, r.domain].join(
      " · ",
    );
    const g = (groups[key] ??= {
      key,
      correct: 0,
      wrong: 0,
      open: 0,
      inconclusive: 0,
      expired: 0,
      forecast: 0,
      events: 0,
      prob: 0,
      error: 0,
    });
    if (r.status === "verified" || r.status === "falsified") {
      const y = Number(r.status === "verified");
      if (y) g.correct++;
      else g.wrong++;
      if (r.probability != null) {
        const p = r.probability / 100;
        g.forecast++;
        g.events += y;
        g.prob += p;
        g.error += (p - y) ** 2;
      }
    } else if (
      r.status === "open" &&
      r.target_window_end &&
      new Date(r.target_window_end) < new Date()
    )
      g.expired++;
    else g[r.status]++;
  }
  return Object.values(groups).map((g) => ({
    ...g,
    rate: g.correct + g.wrong ? g.correct / (g.correct + g.wrong) : null,
    brier: g.forecast ? g.error / g.forecast : null,
    confidence: g.forecast ? g.prob / g.forecast : null,
    actual: g.forecast ? g.events / g.forecast : null,
  }));
}
async function report(q, days, now = new Date()) {
  const from = new Date(+now - days * 86400000);
  const range = [from, now];
  const records = await q(
    "SELECT * FROM omega_a33.progress WHERE created BETWEEN $1 AND $2 ORDER BY id DESC",
    range,
  );
  const attempts = await q(
    "SELECT * FROM omega_a33.ms_omega_identity_drills WHERE completed_at BETWEEN $1 AND $2 ORDER BY completed_at DESC",
    range,
  );
  const predictions = await q(
    "SELECT * FROM omega_a33.ms_omega_predictions WHERE coalesce(resolved_at,created_at) BETWEEN $1 AND $2",
    range,
  );
  const reviews = await q(
    "SELECT version,result,audit,reviewed FROM omega_a33.audits WHERE reviewed BETWEEN $1 AND $2 ORDER BY reviewed DESC",
    range,
  );
  const commitments = await q(
    "SELECT note,outcome FROM omega_a33.memory WHERE review_at BETWEEN $1 AND $2",
    range,
  );
  const changes = [];
  for (const facet of new Set(
    records.filter((x) => x.kind === "metric").map((x) => x.facet),
  )) {
    const items = records.filter(
        (x) => x.kind === "metric" && x.facet === facet,
      ),
      last = items[0],
      first = items.at(-1);
    const diff =
      items.length > 1
        ? Math.round(
            100 *
              (last.achieved / last.planned - first.achieved / first.planned),
          )
        : null;
    const flat =
      items.length >= 3 &&
      items
        .slice(0, 3)
        .every((x) => x.achieved * last.planned === last.achieved * x.planned);
    changes.push({
      facet,
      count: items.length,
      diff,
      flat,
      evidence: last.note,
      achieved: last.achieved,
      planned: last.planned,
      effort: last.effort,
    });
  }
  const successful = reviews.filter((x) => x.result === "útil").length,
    failed = reviews.filter((x) => x.result === "falló").length;
  const messages = [];
  if (attempts.length)
    messages.push(
      attempts.filter((x) => x.status === "completed").length +
        " de " +
        attempts.length +
        " retos completados.",
    );
  if (changes.length) {
    const x = changes.find((x) => x.flat) || changes[0];
    messages.push(
      x.facet +
        " · " +
        x.achieved +
        "/" +
        x.planned +
        (x.flat
          ? " · tres proporciones iguales."
          : x.diff === null
            ? " · primera medición."
            : " · cambio de " + x.diff + " puntos porcentuales."),
    );
  }
  if (commitments.length)
    messages.push(
      commitments.filter((x) => x.outcome).length +
        " de " +
        commitments.length +
        " compromisos revisados.",
    );
  if (reviews.length)
    messages.push(
      "Shadow · " +
        successful +
        " útiles, " +
        failed +
        " fallidos y " +
        (reviews.length - failed - successful) +
        " sin conclusión.",
    );
  if (predictions.length)
    messages.push(predictions.length + " predicciones registradas o cerradas.");
  if (records.some((x) => x.kind !== "metric"))
    messages.push(
      records.filter((x) => x.kind !== "metric").length +
        " reflexiones de identidad o calibración.",
    );
  const comparisons = [...new Set(reviews.map((x) => x.version))].map((id) => {
    const v = reviews.filter((x) => x.version === id);
    return {
      id,
      good: v.filter((x) => x.result === "útil").length,
      bad: v.filter((x) => x.result === "falló").length,
    };
  });
  return {
    days,
    summary: messages.join(" "),
    changes,
    comparisons,
    calibration: calibration(predictions),
    identity: records.filter((x) => x.kind !== "metric").slice(0, 8),
    lessons: reviews.slice(0, 4).map((x) => x.audit),
    commitments: commitments.slice(0, 4),
    practice: attempts
      .slice(0, 4)
      .map((x) => [x.identity_facet, x.status, x.user_evidence]),
  };
}
module.exports = { report, calibration };
