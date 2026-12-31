import { Router } from "express";
import { createVendorImplementVariant, getVendorImplementVariants, getActiveVendorImplementVariants, getVendorImplementVariantById, updateVendorImplementVariant, deleteVendorImplementVariant, } from "../../controllers/venodr-admin/vendorImplementVariant.js";
import { upload } from "../../middleware/upload.js";
import { verifyVendorToken } from "../../middleware/verifyVendorAdminToken.js";
const router = Router();
router.post("/", verifyVendorToken, upload.single("image"), createVendorImplementVariant);
router.get("/", verifyVendorToken, getVendorImplementVariants);
router.get("/active", verifyVendorToken, getActiveVendorImplementVariants);
router.get("/:id", verifyVendorToken, getVendorImplementVariantById);
router.put("/:id", verifyVendorToken, upload.single("image"), updateVendorImplementVariant);
router.delete("/:id", verifyVendorToken, deleteVendorImplementVariant);
export default router;
//# sourceMappingURL=vendorImplementVariant.js.map