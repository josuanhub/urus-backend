const table = "omega_a33.portfolio";
function event(item, message) {
  if (
    !item ||
    typeof item.project !== "string" ||
    typeof item.evidence !== "string"
  )
    return null;
  const project = item.project.trim(),
    evidence = item.evidence.trim();
  if (
    !project ||
    project.length > 70 ||
    evidence.length < 8 ||
    evidence.length > 400 ||
    !message.includes(project) ||
    !message.includes(evidence) ||
    /(?:no (?:guard|registr|anot)|contrase|clave|token|secreto|@|\d{8})/i.test(
      message,
    )
  )
    return null;
  return { project, evidence };
}
async function snapshot(q) {
  return q(`WITH ranked AS (SELECT id,project,evidence,metric,amount,target,review::text,created,row_number() OVER(PARTITION BY lower(project),lower(coalesce(metric,'')) ORDER BY id DESC) AS rn FROM ${table})
 SELECT * FROM ranked WHERE rn<=2 ORDER BY id DESC LIMIT 40`);
}
function install(app, q) {
  app.get("/api/portfolio", async (req, res) =>
    res.json(
      await q(
        "SELECT id,project,evidence,metric,amount,target,review::text,created FROM " +
          table +
          " ORDER BY id DESC",
      ),
    ),
  );
  app.post("/api/portfolio", async (req, res) => {
    const { project, evidence, metric, amount, target, review } =
      req.body || {};
    if (
      ![project, evidence, metric].every(
        (t) => typeof t === "string" && t.trim(),
      ) ||
      project.length > 70 ||
      evidence.length > 400 ||
      metric.length > 60 ||
      ![amount, target].every(
        (n) => Number.isFinite(n) && n >= 0 && n <= 1e12,
      ) ||
      target === 0 ||
      !/^\d{4}-\d\d-\d\d$/.test(review) ||
      !Number.isFinite(Date.parse(review)) ||
      new Date(review).toISOString().slice(0, 10) !== review
    )
      return res.sendStatus(400);
    await q(
      "INSERT INTO " +
        table +
        "(project,evidence,metric,amount,target,review) VALUES($1,$2,$3,$4,$5,$6)",
      [project.trim(), evidence.trim(), metric.trim(), amount, target, review],
    );
    res.json({ ok: true });
  });
  app.delete("/api/portfolio/:id", async (req, res) => {
    if (!/^\d+$/.test(req.params.id)) return res.sendStatus(400);
    await q("DELETE FROM " + table + " WHERE id=$1", [req.params.id]);
    res.json({ ok: true });
  });
}
module.exports = { event, snapshot, install };
