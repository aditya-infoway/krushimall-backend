import { Router } from "express";

import {
  createBatteryBrand,
  getBatteryBrands,
  getActiveBatteryBrands,
  getBatteryBrandById,
  updateBatteryBrand,
  deleteBatteryBrand,
} from "../controllers/batteryBrand.js";
import { upload } from "../middleware/upload.js";
import { verifyToken } from "../middleware/middleware.js";
import { verifyAnyToken } from "../middleware/verifyAnyToken.js";

const router = Router();

// Admin create
router.post("/", verifyToken, upload.single("image"), createBatteryBrand);

// Admin, Branch, Employee can view
router.get("/", verifyAnyToken, getBatteryBrands);

// Dropdown
router.get("/active", verifyAnyToken, getActiveBatteryBrands);

router.get("/:id", verifyAnyToken, getBatteryBrandById);

router.put("/:id", verifyToken, upload.single("image"), updateBatteryBrand);
router.delete("/:id", verifyToken, deleteBatteryBrand);

export default router;
