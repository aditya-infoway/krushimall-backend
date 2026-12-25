import { Router } from "express";
import batteryBrandRoutes from "./batteryBrand.js";
import batteryItemRoutes from "./batteryItem.js";
import tyreBrandRoutes from "./tyreBrand.js";
import tyreItemRoutes from "./tyreItem.js";

const router = Router();

router.use("/battery-brands", batteryBrandRoutes);
router.use("/battery-items", batteryItemRoutes);
router.use("/tyre-brands", tyreBrandRoutes);
router.use("/tyre-items", tyreItemRoutes);

export default router;
