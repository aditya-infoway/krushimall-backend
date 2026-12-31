import { Router } from "express";
import { createIrrigationBrand, getIrrigationBrands, getActiveIrrigationBrands, getIrrigationBrandById, updateIrrigationBrand, deleteIrrigationBrand, } from "../../controllers/franchise/irrigationBrand.js";
import { upload } from "../../middleware/upload.js";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
const router = Router();
router.use(verifyFranchise);
router.post("/", upload.single("image"), createIrrigationBrand);
router.get("/", getIrrigationBrands);
router.get("/active", getActiveIrrigationBrands);
router.get("/:id", getIrrigationBrandById);
router.put("/:id", upload.single("image"), updateIrrigationBrand);
router.delete("/:id", deleteIrrigationBrand);
export default router;
//# sourceMappingURL=irrigationBrand.js.map