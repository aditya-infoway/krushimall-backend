import { Router } from "express";
import { listVendorWebsiteVariants, getVendorWebsiteVariantById, toggleVendorWebsiteVariantStatus, } from "../../controllers/venodr-admin/vendorWebsiteVariant.js";
import { verifyVendorToken } from "../../middleware/verifyVendorAdminToken.js";
const router = Router();
router.use(verifyVendorToken);
router.get("/", listVendorWebsiteVariants);
router.get("/:id", getVendorWebsiteVariantById);
router.patch("/:id/toggle-status", toggleVendorWebsiteVariantStatus);
export default router;
//# sourceMappingURL=vendorWebsiteVariant.js.map