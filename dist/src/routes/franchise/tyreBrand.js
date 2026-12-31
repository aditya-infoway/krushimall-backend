import { Router } from "express";
import { createTyreBrand, getTyreBrands, getActiveTyreBrands, getTyreBrandById, updateTyreBrand, deleteTyreBrand, } from "../../controllers/franchise/tyreBrand.js";
import { upload } from "../../middleware/upload.js";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
const router = Router();
// All routes are Franchise-only
router.use(verifyFranchise);
router.post("/", upload.single("image"), createTyreBrand);
router.get("/", getTyreBrands);
router.get("/active", getActiveTyreBrands);
router.get("/:id", getTyreBrandById);
router.put("/:id", upload.single("image"), updateTyreBrand);
router.delete("/:id", deleteTyreBrand);
export default router;
//# sourceMappingURL=tyreBrand.js.map