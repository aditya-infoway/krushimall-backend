import { Router } from "express";
import { createShowroomVariant, getShowroomVariants, getShowroomVariantById, updateShowroomVariant, deleteShowroomVariant, } from "../../controllers/venodr-admin/showroomVariant.js";
import { verifyVendorToken } from "../../middleware/verifyVendorAdminToken.js";
const router = Router();
router.use(verifyVendorToken);
router.post("/", createShowroomVariant);
router.get("/", getShowroomVariants);
router.get("/:id", getShowroomVariantById);
router.put("/:id", updateShowroomVariant);
router.delete("/:id", deleteShowroomVariant);
export default router;
//# sourceMappingURL=showroomVariant.js.map