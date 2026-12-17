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

import vendorSubSubCategoryRoutes from "../vendor-admin/vendorSubSubCategory.js";
import websiteVariantRoutes from "./websiteVariant.js";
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

export default router;
