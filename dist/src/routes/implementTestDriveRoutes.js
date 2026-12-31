import { Router } from "express";
import * as ImplementTestDriveController from "../controllers/implementTestDriveController.js";
import { verifyToken } from "../middleware/middleware.js";
const router = Router();
router.post("/", verifyToken, ImplementTestDriveController.createImplementTestDrive);
router.get("/", verifyToken, ImplementTestDriveController.getImplementTestDrives);
// Test Drive History
router.get("/history", verifyToken, ImplementTestDriveController.getImplementTestDriveHistory);
router.get("/history/:id", verifyToken, ImplementTestDriveController.getImplementTestDriveHistoryByLead);
// Single / update / delete (/:id wale routes hamesha last me)
router.get("/:id", verifyToken, ImplementTestDriveController.getImplementTestDriveById);
router.put("/:id", verifyToken, ImplementTestDriveController.updateImplementTestDrive);
router.delete("/:id", verifyToken, ImplementTestDriveController.deleteImplementTestDrive);
export default router;
//# sourceMappingURL=implementTestDriveRoutes.js.map