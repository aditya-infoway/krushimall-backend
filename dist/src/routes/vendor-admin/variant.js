import { Router } from "express";
import { createVariant, getVariants, getActiveVariants, getVariantById, updateVariant, deleteVariant, } from "../../controllers/venodr-admin/variant.js";
import { upload } from "../../middleware/upload.js";
import { verifyVendorToken } from "../../middleware/verifyVendorAdminToken.js";
const router = Router();
router.use(verifyVendorToken);
router.post("/", upload.single("image"), createVariant);
router.get("/", getVariants);
router.get("/active", getActiveVariants);
router.get("/:id", getVariantById);
router.put("/:id", upload.single("image"), updateVariant);
router.delete("/:id", deleteVariant);
export default router;
//# sourceMappingURL=variant.js.map