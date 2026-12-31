import { Router } from "express";
import { createModel, getModels, getActiveModels, getModelById, updateModel, deleteModel, } from "../../controllers/venodr-admin/model.js";
import { upload } from "../../middleware/upload.js";
import { verifyVendorToken } from "../../middleware/verifyVendorAdminToken.js";
const router = Router();
router.use(verifyVendorToken);
router.post("/", upload.single("image"), createModel);
router.get("/", getModels);
router.get("/active", getActiveModels);
router.get("/:id", getModelById);
router.put("/:id", upload.single("image"), updateModel);
router.delete("/:id", deleteModel);
export default router;
//# sourceMappingURL=model.js.map