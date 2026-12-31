import express from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { createTyrePurchase, getTyrePurchases, getTyrePurchaseById, deleteTyrePurchase, getTyrePurchaseBillNo, updateTyrePurchase, verifyTyrePurchase, submitTyrePurchaseItemInward, saveTyrePurchaseTransport, getTyrePurchaseTransport, getTyreStockInventory, getTyreStockHistory, } from "../../controllers/franchise/tyrePurchase.js";
const router = express.Router();
router.use(verifyFranchise);
router.get("/generate-bill-no", getTyrePurchaseBillNo);
router.post("/", createTyrePurchase);
router.get("/", getTyrePurchases);
router.get("/stock-inventory", getTyreStockInventory);
router.get("/stock-history/:id", getTyreStockHistory);
router.put("/purchase-items/:id/inward", submitTyrePurchaseItemInward);
router.put("/:id/verify", verifyTyrePurchase);
router.put("/:id/transport", saveTyrePurchaseTransport);
router.get("/:id/transport", getTyrePurchaseTransport);
router.get("/:id", getTyrePurchaseById);
router.put("/:id", updateTyrePurchase);
router.delete("/:id", deleteTyrePurchase);
export default router;
//# sourceMappingURL=tyrePurchase.js.map