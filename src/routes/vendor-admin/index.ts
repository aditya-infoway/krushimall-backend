import { Router } from "express";

import vendorCategoryRoutes from "../vendor-admin/vendorCategory.js";
import vendorBrandRoutes from "../vendor-admin/vendorBrand.js";
import vendorSubCategoryRoutes from "../vendor-admin/vendorSubCategory.js";

import masterCategoryRoutes from "./category.js";
import masterBrandRoutes from "./brand.js";
import masterModelRoutes from "./model.js";
import masterModelYearRoutes from "./modelYear.js";
import masterColourRoutes from "./colour.js";
import masterVariantRoutes from "./variant.js";
import masterShowroomVariantRoutes from "./showroomVariant.js";
import vendorImplementCategoryRoutes from "./vendorImplementCategory.js";
import vendorImplementBrandRoutes from "../vendor-admin/vendorImplementBrand.js";
import vendorImplementModelRoutes from "../vendor-admin/vendorImplementModel.js";
import vendorImplementVariantRoutes from "../vendor-admin/vendorImplementVariant.js";
import vendorImplementColourRoutes from "../vendor-admin/vendorImplementColour.js";
import vendorImplementVariantPricingRoutes from "../vendor-admin/vendorImplementVariantPricing.js";
import vendorImplementRoutes from "../vendor-admin/vendorImplement.js";
import vendorImplementWebsiteVariantRoutes from "../vendor-admin/vendorImplementWebsiteVariant.js";
import vendorSubSubCategoryRoutes from "../vendor-admin/vendorSubSubCategory.js";
import websiteVariantRoutes from "./websiteVariant.js";
import contactRoutes from "./contact.js";
import reviewRoutes from "./review.js";
import vendorWebsiteVariantRoutes from "./vendorWebsiteVariant.js";

const router = Router();

router.use("/category", vendorCategoryRoutes);
router.use("/brand", vendorBrandRoutes);
router.use("/subcategory", vendorSubCategoryRoutes);
router.use("/subsubcategory", vendorSubSubCategoryRoutes);

router.use("/master/category", masterCategoryRoutes);
router.use("/master/brand", masterBrandRoutes);
router.use("/master/model", masterModelRoutes);
router.use("/master/model-year", masterModelYearRoutes);
router.use("/master/colour", masterColourRoutes);

router.use("/website-variants", websiteVariantRoutes);
router.use("/master/variant", masterVariantRoutes);
router.use("/master/showroom-variant", masterShowroomVariantRoutes);

router.use("/master/implement-category", vendorImplementCategoryRoutes);
router.use("/master/implement-brand", vendorImplementBrandRoutes);
router.use("/master/implement-model", vendorImplementModelRoutes);
router.use("/master/implement-variant-master", vendorImplementVariantRoutes);
router.use("/master/implement-colour", vendorImplementColourRoutes);
router.use("/master/implement-variant", vendorImplementVariantPricingRoutes);
router.use("/master/implement", vendorImplementRoutes);
router.use(
  "/master/implement-website-variant",
  vendorImplementWebsiteVariantRoutes,
);
router.use("/contact", contactRoutes);
router.use("/reviews", reviewRoutes);
router.use("/website-variant-requests", vendorWebsiteVariantRoutes);
export default router;
