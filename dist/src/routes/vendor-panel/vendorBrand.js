// src/routes/vendor/vendorBrand.ts
import { Router } from "express";
import { getPublicVendorBrands } from "../../controllers/venodr-admin/vendorBrand.js";
import { verifyVendorToken } from "../../middleware/verifyVendorToken.js";
const router = Router();
router.get("/", verifyVendorToken, getPublicVendorBrands);
export default router;
//# sourceMappingURL=vendorBrand.js.map