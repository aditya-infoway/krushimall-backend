import { Router } from "express";
import { createModelYear, getModelYears, getActiveModelYears, getModelYearById, updateModelYear, deleteModelYear, } from "../../controllers/venodr-admin/modelYear.js";
import { upload } from "../../middleware/upload.js";
import { verifyVendorToken } from "../../middleware/verifyVendorAdminToken.js";
const router = Router();
router.use(verifyVendorToken);
router.post("/", upload.single("image"), createModelYear);
router.get("/", getModelYears);
router.get("/active", getActiveModelYears);
router.get("/:id", getModelYearById);
router.put("/:id", upload.single("image"), updateModelYear);
router.delete("/:id", deleteModelYear);
export default router;
//# sourceMappingURL=modelYear.js.map