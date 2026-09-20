import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { getSessionAnalytics, getMoodCalendar } from "../controllers/analyticsController.js";

const router = express.Router();

router.get("/sessions", requireAuth, getSessionAnalytics);
router.get("/calendar", requireAuth, getMoodCalendar);

export default router;
