import { Router } from "express";
import { requireAuth, requireRole } from "../../middlewares/auth.js";
import * as cuadrillaController from "./cuadrilla.controller.js";

const router = Router();
const cuadrillaAccess = [requireAuth, requireRole("admin", "supervisor")];

router.get("/", ...cuadrillaAccess, cuadrillaController.getAll);
router.post("/", ...cuadrillaAccess, cuadrillaController.create);
router.put("/:id", ...cuadrillaAccess, cuadrillaController.update);
router.delete("/:id", ...cuadrillaAccess, cuadrillaController.remove);

export default router;
