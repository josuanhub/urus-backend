const express = require("express");
const controller = require("./controllers/moltbook.controller");

const router = express.Router();

router.get("/health", controller.health);
router.get("/agents", controller.agents);

// Bootstrap only in the isolated Railway test service, on its private network.
if (process.env.RAILWAY_ENVIRONMENT_ID === "3c5a4d63-d7b5-4850-af38-62cb4db2dd66" &&
    process.env.RAILWAY_SERVICE_ID === "d3ef19e2-8462-47a1-ad39-e5977e5741f0") {
  let ready;
  async function ensureSchema() {
    if (new URL(process.env.DATABASE_URL).hostname !== "postgres-zo5c.railway.internal")
      throw new Error("unexpected database");
    const db = await global.__URUS_DB__.connect();
    try {
      await db.query("BEGIN");
      await db.query("SET LOCAL lock_timeout = '3s'");
      await db.query("SELECT pg_advisory_xact_lock(82301762)");
      await db.query(`CREATE TABLE IF NOT EXISTS public.moltbook_messages (
        id bigserial PRIMARY KEY, direction text, actor text, target text,
        content text, urus_status text, created_at timestamptz DEFAULT now()
      )`);
      await db.query(`CREATE TABLE IF NOT EXISTS public.moltbook_audit (
        id bigserial PRIMARY KEY, event text, actor text, target text,
        reason text, message text, created_at timestamptz DEFAULT now()
      )`);
      await db.query("SELECT id,direction,actor,target,content,urus_status,created_at FROM moltbook_messages LIMIT 0");
      await db.query("SELECT id,event,actor,target,reason,message,created_at FROM moltbook_audit LIMIT 0");
      await db.query("COMMIT");
      console.info("MOLTBOOK_SCHEMA_READY");
    } catch (err) {
      await db.query("ROLLBACK").catch(()=>{});
      throw err;
    } finally { db.release(); }
  }
  router.use(async (req,res,next)=>{
    try { await (ready ||= ensureSchema()); }
    catch (err) {
      ready = undefined;
      console.error("MOLTBOOK_SCHEMA_FAILED", err.code || "config");
      return res.status(503).json({ok:false,error:"schema_unavailable"});
    }
    next();
  });
}
router.get("/state", controller.state);

router.post("/message", controller.message);
router.post("/autonomous/run", controller.autonomousRun);

router.get("/history", controller.history);
router.get("/agent/:id/history", controller.agentHistory);
router.get("/audit", controller.audit);
router.get("/internal/history", controller.internalHistory);

module.exports = router;
