// src/routes/batteryBrand.ts
import { Router } from "express";
import { createBatteryBrand, getBatteryBrands, getActiveBatteryBrands, getBatteryBrandById, updateBatteryBrand, deleteBatteryBrand, } from "../../controllers/franchise/batteryBrand.js";
import { upload } from "../../middleware/upload.js";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
const router = Router();
// ─── All routes are Franchise-only ──────────────────────────────────────────
router.use(verifyFranchise);
router.post("/", upload.single("image"), createBatteryBrand);
router.get("/", getBatteryBrands);
router.get("/active", getActiveBatteryBrands);
router.get("/:id", getBatteryBrandById);
router.put("/:id", upload.single("image"), updateBatteryBrand);
router.delete("/:id", deleteBatteryBrand);
export default router;
//# sourceMappingURL=batteryBrand.js.map