import { Router } from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { createBatteryPurchase, getBatteryPurchases, getBatteryPurchaseById, deleteBatteryPurchase, getBatteryPurchaseBillNo, updateBatteryPurchase, verifyBatteryPurchase, submitBatteryPurchaseItemInward, saveBatteryPurchaseTransport, getBatteryPurchaseTransport, getBatteryStockInventory, getBatteryStockHistory, } from "../../controllers/franchise/batteryPurchase.js";
const router = Router();
router.use(verifyFranchise);
router.get("/generate-bill-no", getBatteryPurchaseBillNo);
router.post("/", createBatteryPurchase);
router.get("/", getBatteryPurchases);
router.get("/stock-inventory", getBatteryStockInventory);
router.get("/stock-history/:id", getBatteryStockHistory);
router.put("/purchase-items/:id/inward", submitBatteryPurchaseItemInward);
router.put("/:id/verify", verifyBatteryPurchase);
router.put("/:id/transport", saveBatteryPurchaseTransport);
router.get("/:id/transport", getBatteryPurchaseTransport);
router.get("/:id", getBatteryPurchaseById);
router.put("/:id", updateBatteryPurchase);
router.delete("/:id", deleteBatteryPurchase);
export default router;
//# sourceMappingURL=batteryPurchase.js.map