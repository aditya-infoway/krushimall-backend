import { Router } from "express";
import { vendorAdminLogin, getVendorAdminProfile, updateVendorAdminProfile, } from "../controllers/vendorAdmin.js";
import { verifyProfileToken } from "../middleware/verifyProfileToken.js";
const router = Router();
router.post("/login", vendorAdminLogin);
router.get("/profile", verifyProfileToken, getVendorAdminProfile);
router.put("/profile", verifyProfileToken, updateVendorAdminProfile);
export default router;
//# sourceMappingURL=vendorAdmin.js.map