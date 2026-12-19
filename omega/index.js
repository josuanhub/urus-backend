const express = require("express"),
  crypto = require("node:crypto"),
  { rateLimit } = require("express-rate-limit"),
  core = require("./core");
const schema = `CREATE SCHEMA IF NOT EXISTS omega_a33;
CREATE TABLE IF NOT EXISTS omega_a33.turns(id bigserial primary key,thread uuid not null,body jsonb not null,created timestamptz default now());
CREATE TABLE IF NOT EXISTS omega_a33.memory(id bigserial primary key,kind text not null,note text not null,updated timestamptz default now());`;
async function build(db, password, answer = core.answer, audit = core.audit) {
  if (!password || password.length < 20)
    throw Error("Configura OMEGA_PASSWORD");
  await db.query(schema);
  await db.query(require("node:fs").readFileSync("evolution.sql", "utf8"));
  const app = express(),
    sessions = new Map();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(
    require("helmet")({
      contentSecurityPolicy: {
        directives: { "upgrade-insecure-requests": null },
      },
    }),
    express.json({ limit: "96kb" }),
    express.static("public"),
  );
  app.get("/health", async (req, res) => {
    await db.query("SELECT 1");
    res.json({ ok: true });
  });
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (req.method !== "GET" && !req.is("application/json"))
      return res.sendStatus(415);
    if (req.headers["sec-fetch-site"] === "cross-site")
      return res.sendStatus(403);
    next();
  });
  const hash = (s) => crypto.createHash("sha256").update(String(s)).digest();
  app.post(
    "/api/login",
    rateLimit({ limit: 10, windowMs: 900000 }),
    (req, res) => {
      if (!crypto.timingSafeEqual(hash(password), hash(req.body?.password)))
        return res.sendStatus(401);
      const token = crypto.randomUUID();
      for (const [id, end] of sessions)
        if (end < Date.now()) sessions.delete(id);
      sessions.set(token, Date.now() + 43200000);
      res
        .cookie("a33", token, {
          httpOnly: true,
          sameSite: "strict",
          secure: true,
          maxAge: 43200000,
        })
        .json({});
    },
  );
  app.use("/api", (req, res, next) => {
    req.token = req.headers.cookie?.match(/(?:^|; *)a33=([\w-]+)/)?.[1];
    if (!(sessions.get(req.token) > Date.now())) return res.sendStatus(401);
    next();
  });
  app.post("/api/logout", (req, res) => {
    sessions.delete(req.token);
    res.clearCookie("a33").json({});
  });
  const rows = async (sql, args = []) => (await db.query(sql, args)).rows;
  const founder = require("./founder");
  founder.install(app, rows);
  const follow = require("./follow");
  const evolution = follow.install(app, rows, audit);
  app.locals.tick = () => follow.tick(rows);
  const memories = () =>
    rows("SELECT * FROM omega_a33.memory ORDER BY updated DESC");
  app.get("/api/state", async (req, res) =>
    res.json({
      types: core.types,
      memory: await memories(),
      threads: await rows(
        "SELECT thread,max(created) AS last_at,(array_agg(left(body->>'message',45) order by id))[1] title FROM omega_a33.turns group by thread order by max(id) desc",
      ),
    }),
  );
  const growth = require("./growth");
  const contextFor = growth.install(app, rows);
  const valid = (s) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(s);
  app.post("/api/history/search", async (req, res) => {
    const term = req.body?.term;
    if (typeof term !== "string" || !term.trim() || term.length > 160)
      return res.sendStatus(400);
    res.json(
      await rows(
        "SELECT DISTINCT thread FROM omega_a33.turns WHERE position(lower($1) in lower(body->>'message'))>0 OR position(lower($1) in lower(body->>'reply'))>0",
        [term.trim()],
      ),
    );
  });
  app.get("/api/thread/:id", async (req, res) =>
    valid(req.params.id)
      ? res.json(
          await rows(
            "SELECT * FROM omega_a33.turns WHERE thread=$1 order by id",
            [req.params.id],
          ),
        )
      : res.sendStatus(400),
  );
  app.delete("/api/thread/:id", async (req, res) =>
    valid(req.params.id)
      ? res.json(
          await rows("DELETE FROM omega_a33.turns WHERE thread=$1", [
            req.params.id,
          ]),
        )
      : res.sendStatus(400),
  );
  app.post("/api/memory", async (req, res) => {
    const { kind, note, id } = req.body;
    if (
      !core.types.includes(kind) ||
      typeof note !== "string" ||
      !note.trim() ||
      note.length > 800
    )
      return res.sendStatus(400);
    if (id)
      await rows(
        "UPDATE omega_a33.memory SET kind=$1,note=$2,updated=now() WHERE id=$3",
        [kind, note, id],
      );
    else
      await rows(
        "INSERT INTO omega_a33.memory(kind,note,review_at) VALUES($1,$2,$3)",
        [kind, note, req.body.reviewAt || null],
      );
    res.json({});
  });
  app.delete("/api/memory/:id", async (req, res) => {
    await rows("DELETE FROM omega_a33.memory WHERE id=$1", [req.params.id]);
    res.json({});
  });
  app.post(
    "/api/chat",
    rateLimit({ limit: 30, windowMs: 600000 }),
    async (req, res) => {
      const { thread, message, model, query = "", file = "" } = req.body;
      const { mode = "auto", facet = "" } = req.body;
      if (
        !growth.modes.includes(mode) ||
        typeof facet !== "string" ||
        (facet && !Object.hasOwn(growth.metrics, facet))
      )
        return res.sendStatus(400);
      if (
        !valid(thread) ||
        ![message, query, file].every((s) => typeof s === "string") ||
        !message.trim() ||
        message.length > 5000 ||
        query.length > 300 ||
        file.length > 18000 ||
        !["OpenAI", "DeepSeek", "Auto", "Razonamiento"].includes(model)
      )
        return res.sendStatus(400);
      const across = req.body.across !== false,
        research = req.body.research !== false;
      const { history, excerpts } = await require("./continuity").loadContext(
        rows,
        thread,
        message,
        across,
      );
      const notes = await memories();
      const adaptation = await evolution.context(mode);
      const coach = require("./coach");
      const profile = await contextFor(mode, facet);
      profile.portfolio = await founder.snapshot(rows);
      profile.totalNotas = notes.length;
      profile.research = research;
      profile.entreHilos = across;
      await coach.enrich(rows, profile);
      let output;
      try {
        output =
          (!file &&
            !query &&
            (await coach.command(rows, profile, message, thread))) ||
          (await answer({
            profile: {
              ...profile,
              historialRelacionado: excerpts,
              totalNotas: notes.length,
              research: research,
              adaptation,
            },
            history,
            memory: require("./mentor").recall(notes, message, history),
            message,
            model,
            query,
            file,
          }));
      } catch {
        return res.status(502).json({
          error:
            "No se completó la consulta. Revisa el proveedor o la búsqueda.",
        });
      }
      const { plan, cycle, milestone, ...response } = output;
      const update = founder.event(milestone, message);
      if (profile.orientation)
        response.reply = profile.overview + "\n\n" + response.reply;
      if (cycle)
        response.reply +=
          "\n\nVamos a entrenar " +
          cycle.facet +
          " durante " +
          cycle.duration +
          " días. " +
          cycle.note +
          "\n\nLo mediremos así. " +
          cycle.criterion;
      if (response.reflection?.note)
        response.reply +=
          "\n\nMi borrador para hoy es «" +
          response.reflection.note +
          "». Si te representa, di «confirmo mi reflexión» o corrígelo.";
      const body = {
        message,
        model,
        query,
        ...response,
        version: adaptation.version,
      };
      const [saved] = await rows(
        `WITH turn AS (INSERT INTO omega_a33.turns(thread,body) VALUES($1,$2) RETURNING id),
      asset AS (INSERT INTO omega_a33.portfolio(turn_id,project,evidence) SELECT id,$10::text,$11::text FROM turn WHERE $10 IS NOT NULL),
      assigned AS (INSERT INTO omega_a33.ms_omega_identity_drills(drill_id,user_id,identity_facet,blind_spot_summary,challenge_prompt,observable_criterion,difficulty,cycle_days)
      SELECT 'auto-'||id,'owner',$5::text,'Hipótesis de práctica',$6,$7,$8,$9 FROM turn WHERE $5 IS NOT NULL ON CONFLICT DO NOTHING RETURNING id),
      tracked AS (INSERT INTO omega_a33.audits(turn_id,version,plan) SELECT id,$3,$4::jsonb FROM turn WHERE $4::jsonb IS NOT NULL)
      SELECT id,EXISTS(SELECT 1 FROM assigned) AS assigned FROM turn`,
        [
          thread,
          JSON.stringify(body),
          adaptation.version,
          plan ? JSON.stringify(plan) : null,
          cycle?.facet || null,
          cycle?.note || null,
          cycle?.criterion || null,
          cycle?.level || null,
          cycle?.duration || null,
          update?.project || null,
          update?.evidence || null,
        ],
      );
      res.json({
        ...body,
        projectUpdated: update?.project,
        assigned: saved.assigned,
        id: saved.id,
        tracked: !!plan,
        contextCount: history.length,
        relatedCount: excerpts.length,
      });
    },
  );
  app.use((err, req, res, next) =>
    res.status(err.status || 500).json({ error: "Operación fallida" }),
  );
  return app;
}
if (require.main === module) {
  const db = new (require("pg").Pool)({
    connectionString: process.env.DATABASE_URL,
    max: 4,
    connectionTimeoutMillis: 8000,
  });
  build(db, process.env.OMEGA_PASSWORD)
    .then((app) => {
      app.listen(process.env.PORT || 3000);
      const check = () =>
        app.locals
          .tick()
          .catch(() => console.error("No se pudo revisar la cadencia"));
      check();
      setInterval(check, 300000).unref();
    })
    .catch((e) => {
      console.error("Inicio fallido", e.code || e.name);
      process.exit(1);
    });
}
module.exports = { build };
if (require.main === module && process.env.SMOKE_A33 === "1") {
  (async () => {
    for (const model of ["OpenAI", "DeepSeek"]) {
      try {
        const out = await core.answer({
          history: [],
          memory: [],
          message: "Responde solamente OK",
          file: "",
          query: "",
          model,
        });
        console.log("A33 probe", model, !!out.reply);
      } catch (e) {
        console.log(
          "A33 probe",
          model,
          e.message.startsWith("Proveedor") ? e.message : "error",
        );
      }
    }
    try {
      const out = await core.answer({
        history: [],
        memory: [],
        message: "Cita el primer resultado",
        file: "",
        query: "PostgreSQL documentation",
        model: "DeepSeek",
      });
      console.log("A33 web", out.sources.length);
    } catch {
      console.log("A33 web error");
    }
  })();
}
