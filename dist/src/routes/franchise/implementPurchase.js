import express from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { createImplementPurchase, getImplementPurchases, getImplementPurchaseById, updateImplementPurchase, deleteImplementPurchase, verifyImplementPurchase, getImplementPurchaseBillNo, updateImplementPurchaseItemStatus, getImplementPurchaseHistory, getImplementInventory, getPendingImplementPurchasesForCashPayment, } from "../../controllers/franchise/implementPurchase.js";
const router = express.Router();
router.use(verifyFranchise);
router.post("/", createImplementPurchase);
router.get("/", getImplementPurchases);
router.get("/inventory", getImplementInventory);
router.get("/pending", getPendingImplementPurchasesForCashPayment);
router.get("/bill-no", getImplementPurchaseBillNo);
router.get("/history/:implementId", getImplementPurchaseHistory);
router.get("/:id", getImplementPurchaseById);
router.put("/:id", updateImplementPurchase);
router.delete("/:id", deleteImplementPurchase);
router.patch("/:id/verify", verifyImplementPurchase);
router.patch("/item/:id/status", updateImplementPurchaseItemStatus);
export default router;
//# sourceMappingURL=implementPurchase.js.map