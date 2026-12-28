import { Router } from "express";
import batteryBrandRoutes from "./batteryBrand.js";
import batteryItemRoutes from "./batteryItem.js";
import tyreBrandRoutes from "./tyreBrand.js";
import tyreItemRoutes from "./tyreItem.js";
import accountRoutes from "./account.js";
import implementCategoryRoutes from "./implementCategory.js";
import implementBrandRoutes from "./implementBrand.js";
import implementModelRoutes from "./implementModel.js";
import implementVariantMasterRoutes from "./implementVariantMaster.js";
import implementVariantRoutes from "./implementVariant.js";
import implementColourRoutes from "./implementColour.js";
import implementRoutes from "./implement.js";
import implementWebsiteVariantRoutes from "./implementWebsiteVariant.js";
import batteryPurchaseRoutes from "./batteryPurchase.js";


const router = Router();

router.use("/battery-brands", batteryBrandRoutes);
router.use("/battery-items", batteryItemRoutes);
router.use("/battery-purchases", batteryPurchaseRoutes);
router.use("/tyre-brands", tyreBrandRoutes);
router.use("/tyre-items", tyreItemRoutes);
router.use("/accounts", accountRoutes);
router.use("/implement-category", implementCategoryRoutes);
router.use("/implement-brand", implementBrandRoutes);
router.use("/implement-model", implementModelRoutes);
router.use("/implement-variant-master", implementVariantMasterRoutes);
router.use("/implement-variant", implementVariantRoutes);
router.use("/implement-colour", implementColourRoutes);
router.use("/implement", implementRoutes);
router.use("/implement-website-variant", implementWebsiteVariantRoutes);

export default router;
