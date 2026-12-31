import { Router } from "express";
import { createImplementVariantPricing, getImplementVariantPricings, getActiveImplementVariantPricings, getImplementVariantPricingById, updateImplementVariantPricing, deleteImplementVariantPricing, } from "../../controllers/venodr-admin/vendorImplementVariantPricing.js";
import { verifyVendorToken } from "../../middleware/verifyVendorAdminToken.js";
const router = Router();
router.post("/", verifyVendorToken, createImplementVariantPricing);
router.get("/", verifyVendorToken, getImplementVariantPricings);
router.get("/active", verifyVendorToken, getActiveImplementVariantPricings);
router.get("/:id", verifyVendorToken, getImplementVariantPricingById);
router.put("/:id", verifyVendorToken, updateImplementVariantPricing);
router.delete("/:id", verifyVendorToken, deleteImplementVariantPricing);
export default router;
//# sourceMappingURL=vendorImplementVariantPricing.js.map