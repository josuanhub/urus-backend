const assert = require("node:assert/strict");
const { PGlite } = require("@electric-sql/pglite");
const { build } = require("./index");
const { coordinate } = require("./team");
async function check() {
  const db = new PGlite(),
    pass = crypto.randomUUID();
  let context;
  const app = await build(
    { query: (q, a) => (a ? db.query(q, a) : db.exec(q)) },
    pass,
    async (x) => {
      context = x;
      return { reply: "prueba", sources: [] };
    },
  );
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  try {
    const base = "http://127.0.0.1:" + server.address().port + "/api/";
    let cookie = "";
    async function api(path, data, status = 200) {
      const r = await fetch(base + path, {
        method: data ? "POST" : "GET",
        headers: { cookie, "Content-Type": "application/json" },
        body: data ? JSON.stringify(data) : undefined,
      });
      assert.equal(r.status, status, path);
      if (path === "login") cookie = r.headers.get("set-cookie").split(";")[0];
      if (r.ok) return r.json();
    }
    await api("growth", null, 401);
    await api("login", { password: pass });
    const s = await api("growth"),
      facet = "Ejecución";
    assert.equal(Object.keys(s.metrics).length, 10);
    for (const day of s.days) {
      const rec = { kind: "calibration", facet: day, note: "ejemplo" };
      await api("growth", rec);
      await api("growth", rec, 409);
      await db.query(
        "UPDATE omega_a33.progress SET day=day-1 WHERE kind='calibration'",
      );
    }
    assert.equal((await api("growth")).next, null);
    for (const f of s.facets)
      await api("growth", { kind: "identity", facet: f, note: "test" });
    await api(
      "growth",
      { kind: "metric", facet, note: "real", achieved: 4, planned: 2 },
      400,
    );
    await api("growth", {
      kind: "metric",
      facet,
      note: "real",
      achieved: 1,
      planned: 2,
    });
    for (const kind of ["train", "prediction"]) {
      await api("growth", {
        kind,
        facet,
        note: "demo",
        criterion: "1 entrega",
        until: "2099-01-01T00:00Z",
      });
      const state = await api("growth");
      const close =
        kind === "train"
          ? { id: state.training[0].drill_id, status: "completed" }
          : { id: state.predictions[0].prediction_id, status: "falsified" };
      close.note = "observación";
      await api("growth/close", close);
      await api("growth/close", close, 409);
    }
    await api("chat", {
      message: "practicar",
      thread: crypto.randomUUID(),
      model: "DeepSeek",
      mode: "train",
      facet,
    });
    assert.equal(context.profile.level, 2);
    assert.equal(context.profile.identity.length, 4);
    assert.equal(context.profile.predictions[0].status, "falsified");
    const t = await coordinate(
      async (task, data, json) =>
        json ? '{"corregir":"Crítica","observacion":"insuficiente"}' : "prueba",
      { profile: { mode: "simulate" }, fuentes: [] },
    );
    assert.equal(t.trace.length, 5);
    assert.match(t.trace.at(-1).agent, /corrección/);
    console.log(
      "OK siete días, identidad, evidencia, progresión, predicción, cierre único y revisión limitada",
    );
  } finally {
    server.close();
    await db.close();
  }
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
