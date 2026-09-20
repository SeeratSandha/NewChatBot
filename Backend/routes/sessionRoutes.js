import express from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  startSession,
  logSessionEvent,
  endSession,
  listSessions,
  getSessionMessages,
  updateSession,
  deleteSession,
} from "../controllers/sessionController.js";

const router = express.Router();

router.get("/", requireAuth, listSessions);
router.post("/start", requireAuth, startSession);
router.get("/:id/messages", requireAuth, getSessionMessages);
router.post("/:id/event", requireAuth, logSessionEvent);
router.post("/:id/end", requireAuth, endSession);
router.patch("/:id", requireAuth, updateSession);
router.delete("/:id", requireAuth, deleteSession);

export default router;
