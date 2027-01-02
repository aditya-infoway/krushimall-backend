// src/routes/batteryItem.ts
import { Router } from "express";
import { createBatteryItem, getBatteryItems, getActiveBatteryItems, getBatteryItemById, updateBatteryItem, deleteBatteryItem, getNextBatteryBarcode, } from "../../controllers/franchise/batteryItem.js";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
const router = Router();
// All routes are Franchise-only
router.use(verifyFranchise);
router.post("/", createBatteryItem);
router.get("/", getBatteryItems);
router.get("/active", getActiveBatteryItems);
router.get("/next-barcode", getNextBatteryBarcode);
router.get("/:id", getBatteryItemById);
router.put("/:id", updateBatteryItem);
router.delete("/:id", deleteBatteryItem);
export default router;
//# sourceMappingURL=batteryItem.js.map