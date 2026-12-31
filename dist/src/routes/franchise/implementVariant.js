import { Router } from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { createImplementVariantPricing, getImplementVariantPricings, getActiveImplementVariantPricings, getImplementVariantPricingById, updateImplementVariantPricing, deleteImplementVariantPricing, } from "../../controllers/venodr-admin/vendorImplementVariantPricing.js";
const router = Router();
router.use(verifyFranchise);
router.get("/active", getActiveImplementVariantPricings);
router.get("/", getImplementVariantPricings);
router.get("/:id", getImplementVariantPricingById);
router.post("/", createImplementVariantPricing);
router.put("/:id", updateImplementVariantPricing);
router.delete("/:id", deleteImplementVariantPricing);
export default router;
//# sourceMappingURL=implementVariant.js.map