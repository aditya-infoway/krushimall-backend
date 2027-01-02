import { Router } from "express";
import { verifyToken } from "../middleware/middleware.js";
import { createVendorAdmin, getVendorAdmins, getVendorAdminById, updateVendorAdmin, updateVendorAdminStatus, } from "../controllers/vendorAdminAccount.js";
const router = Router();
router.use(verifyToken);
router.post("/", createVendorAdmin);
router.get("/", getVendorAdmins);
router.get("/:id", getVendorAdminById);
router.put("/:id", updateVendorAdmin);
router.patch("/:id/status", updateVendorAdminStatus);
export default router;
//# sourceMappingURL=vendorAdminAccount.js.map