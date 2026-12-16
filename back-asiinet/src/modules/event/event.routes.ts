import { Router } from "express";
import {
  requireAuth,
  requirePermission,
  requireRole,
} from "../../middlewares/auth.js";
import {
  createEvent,
  deleteEvent,
  getCalendarLogs,
  getEvents,
  updateEvent,
} from "./event.controller.js";

const router = Router();

router.get(
  "/logs",
  requireAuth,
  requireRole("admin", "supervisor"),
  getCalendarLogs
);
router.get("/", requireAuth, requirePermission("calendar:read"), getEvents);
router.post("/", requireAuth, requirePermission("calendar:write"), createEvent);
router.put("/:id", requireAuth, requirePermission("calendar:write"), updateEvent);
router.delete("/:id", requireAuth, requirePermission("calendar:write"), deleteEvent);

export default router;
