const assert = require("node:assert/strict");
const { calibration } = require("./reports");
const { coordinate } = require("./team");
const { complete } = require("./cognition");
(async () => {
  const p = {
    domain: "Aprendizaje",
    learning_level: 1,
    strategy_id: 0,
    probability: 80,
  };
  const rows = calibration(
    ["verified", "falsified", "inconclusive", "open"]
      .map((status) => ({ ...p, status }))
      .concat([{ ...p, status: "open", strategy_id: 1 }]),
  );
  assert.equal(rows.length, 2);
  assert.equal(rows[0].rate, 0.5);
  assert.equal(rows[0].forecast, 2);
  assert(Math.abs(rows[0].brier - 0.34) < 1e-8);
  assert.equal(rows[1].rate, null);
  let searches = [];
  const msg = "Quiero practicar negociación cada semana";
  const run = (topics, research, remember) =>
    coordinate(
      async (t, x, j) =>
        j
          ? JSON.stringify({
              mode: "train",
              research,
              remember,
              challenge: "práctica",
              criterion: "dos ensayos",
            })
          : "nota",
      {
        profile: { mode: "auto" },
        history: [],
        memory: [],
        solicitud: msg,
        fuentes: [],
        topics,
        search: async (k) => {
          searches.push(k);
          return [{ title: "example" }];
        },
      },
    );
  const a = await run([], "negociación", msg);
  assert.equal(a.remember, msg);
  assert.equal(a.practice.note, "práctica");
  const b = await run(["negociación"], msg, "esto es un dato inventado");
  assert.equal(b.remember, "");
  assert.equal(searches.length, 0);
  await run(["negociación"], "negociación", msg);
  assert.deepEqual(searches, ["negociación"]);
  const strategy = await coordinate(
    async (t, x, j) =>
      j
        ? JSON.stringify({
            mode: "direct",
            founder: true,
            research: "validación comercial",
          })
        : "análisis",
    {
      profile: { mode: "auto" },
      history: [],
      memory: [],
      solicitud: "Compara mis proyectos",
      fuentes: [],
      topics: ["validación comercial"],
      search: async () => [{ title: "ejemplo" }],
    },
  );
  assert.equal(strategy.deep, true);
  assert.equal(strategy.mode, "simulate");
  for (const role of ["Fundador", "Estrategia", "Crítica", "Investigación"])
    assert.ok(strategy.advice[role]);
  const r = await complete(
    async (url) => {
      if (url.includes("openai")) throw Error("429");
      return {
        choices: [{ finish_reason: "stop", message: { content: "test" } }],
      };
    },
    [],
    "OpenAI",
  );
  assert.equal(r.fallback, "OpenAI");
  console.log(
    "OK aislamiento de investigación, recuerdo literal, práctica, calibración y contingencia",
  );
})();
