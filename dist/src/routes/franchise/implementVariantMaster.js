import { Router } from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { upload } from "../../middleware/upload.js";
import { createVendorImplementVariant, getVendorImplementVariants, getActiveVendorImplementVariants, getVendorImplementVariantById, updateVendorImplementVariant, deleteVendorImplementVariant, } from "../../controllers/venodr-admin/vendorImplementVariant.js";
const router = Router();
router.use(verifyFranchise);
router.get("/active", getActiveVendorImplementVariants);
router.get("/", getVendorImplementVariants);
router.get("/:id", getVendorImplementVariantById);
router.post("/", upload.single("image"), createVendorImplementVariant);
router.put("/:id", upload.single("image"), updateVendorImplementVariant);
router.delete("/:id", deleteVendorImplementVariant);
export default router;
//# sourceMappingURL=implementVariantMaster.js.map