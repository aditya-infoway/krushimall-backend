import { Router } from "express";
import { createBrand, getBrands, getActiveBrands, getBrandById, updateBrand, deleteBrand, } from "../../controllers/venodr-admin/brand.js";
import { upload } from "../../middleware/upload.js";
import { verifyVendorToken } from "../../middleware/verifyVendorAdminToken.js";
const router = Router();
router.use(verifyVendorToken);
router.post("/", upload.single("image"), createBrand);
router.get("/", getBrands);
router.get("/active", getActiveBrands);
router.get("/:id", getBrandById);
router.put("/:id", upload.single("image"), updateBrand);
router.delete("/:id", deleteBrand);
export default router;
//# sourceMappingURL=brand.js.map