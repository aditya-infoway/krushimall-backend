import { Router } from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { upload } from "../../middleware/upload.js";
import { createCashPayment, getCashPayments, getCashPaymentById, updateCashPayment, deleteCashPayment, getCashPaymentVoucher, } from "../../controllers/franchise/cashPayment.js";
import { getPendingPurchases } from "../../controllers/franchise/purchaseDues.js";
const router = Router();
router.use(verifyFranchise);
router.get("/generate-voucher", getCashPaymentVoucher);
router.post("/", upload.single("paymentProof"), createCashPayment);
router.get("/", getCashPayments);
router.get("/pending-purchases/:type", getPendingPurchases);
router.get("/:id", getCashPaymentById);
router.put("/:id", updateCashPayment);
router.delete("/:id", deleteCashPayment);
export default router;
//# sourceMappingURL=cashPayment.js.map