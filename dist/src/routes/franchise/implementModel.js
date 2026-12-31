import { Router } from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { upload } from "../../middleware/upload.js";
import { createImplementModel, getImplementModels, getActiveImplementModels, getImplementModelById, updateImplementModel, deleteImplementModel, } from "../../controllers/venodr-admin/implementModel.js";
const router = Router();
router.use(verifyFranchise);
router.get("/active", getActiveImplementModels);
router.get("/", getImplementModels);
router.get("/:id", getImplementModelById);
router.post("/", upload.single("image"), createImplementModel);
router.put("/:id", upload.single("image"), updateImplementModel);
router.delete("/:id", deleteImplementModel);
export default router;
//# sourceMappingURL=implementModel.js.map