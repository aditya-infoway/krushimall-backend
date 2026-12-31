import { Router } from "express";
import { createImplementBrand, getImplementBrands, getActiveImplementBrands, getImplementBrandById, updateImplementBrand, deleteImplementBrand, } from "../../controllers/venodr-admin/implementBrand.js";
import { verifyVendorToken } from "../../middleware/verifyVendorAdminToken.js";
const router = Router();
router.post("/", verifyVendorToken, createImplementBrand);
router.get("/", verifyVendorToken, getImplementBrands);
router.get("/active", verifyVendorToken, getActiveImplementBrands);
router.get("/:id", verifyVendorToken, getImplementBrandById);
router.put("/:id", verifyVendorToken, updateImplementBrand);
router.delete("/:id", verifyVendorToken, deleteImplementBrand);
export default router;
//# sourceMappingURL=vendorImplementBrand.js.map