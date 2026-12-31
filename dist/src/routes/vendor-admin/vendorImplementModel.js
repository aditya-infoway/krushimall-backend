import { Router } from "express";
import { createImplementModel, getImplementModels, getActiveImplementModels, getImplementModelById, updateImplementModel, deleteImplementModel, } from "../../controllers/venodr-admin/implementModel.js";
import { upload } from "../../middleware/upload.js";
import { verifyVendorToken } from "../../middleware/verifyVendorAdminToken.js";
const router = Router();
router.post("/", verifyVendorToken, upload.single("image"), createImplementModel);
router.get("/", verifyVendorToken, getImplementModels);
router.get("/active", verifyVendorToken, getActiveImplementModels);
router.get("/:id", verifyVendorToken, getImplementModelById);
router.put("/:id", verifyVendorToken, upload.single("image"), updateImplementModel);
router.delete("/:id", verifyVendorToken, deleteImplementModel);
export default router;
//# sourceMappingURL=vendorImplementModel.js.map