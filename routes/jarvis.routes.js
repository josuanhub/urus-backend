const express = require("express");
const router = express.Router();
const controller = require("./controllers/jarvis.controller");
const { panelHandler } = require("./jarvis-panels");

router.post("/chat", controller.chat);
// These routes handle the panels before the legacy handlers in server.js.
router.post("/day", panelHandler("day"));
router.post("/morning", panelHandler("morning"));
router.post("/strategos", panelHandler("strategos"));
router.post("/execute", controller.execute);
router.post("/memory", controller.saveMemory);
router.get("/memory", controller.getMemory);
router.get("/health", controller.health);
router.get("/embed-existing", controller.embedExistingMemory);

module.exports = router;
