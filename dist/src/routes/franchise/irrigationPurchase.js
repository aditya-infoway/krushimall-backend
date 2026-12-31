import { Router } from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { createIrrigationPurchase, getIrrigationPurchases, getIrrigationPurchaseById, deleteIrrigationPurchase, getIrrigationPurchaseBillNo, updateIrrigationPurchase, verifyIrrigationPurchase, submitIrrigationPurchaseItemInward, saveIrrigationPurchaseTransport, getIrrigationPurchaseTransport, getIrrigationStockInventory, getIrrigationStockHistory, } from "../../controllers/franchise/irrigationPurchase.js";
const router = Router();
router.use(verifyFranchise);
router.get("/generate-bill-no", getIrrigationPurchaseBillNo);
router.post("/", createIrrigationPurchase);
router.get("/", getIrrigationPurchases);
router.get("/stock-inventory", getIrrigationStockInventory);
router.get("/stock-history/:id", getIrrigationStockHistory);
router.put("/purchase-items/:id/inward", submitIrrigationPurchaseItemInward);
router.put("/:id/verify", verifyIrrigationPurchase);
router.put("/:id/transport", saveIrrigationPurchaseTransport);
router.get("/:id/transport", getIrrigationPurchaseTransport);
router.get("/:id", getIrrigationPurchaseById);
router.put("/:id", updateIrrigationPurchase);
router.delete("/:id", deleteIrrigationPurchase);
export default router;
//# sourceMappingURL=irrigationPurchase.js.map