import { Router } from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { upload } from "../../middleware/upload.js";
import { getBankPayments, getBankPaymentById, createBankPayment, updateBankPayment, deleteBankPayment, getBankPaymentVoucher, exportBankPaymentExcel, } from "../../controllers/franchise/bankPayment.js";
import { getPendingPurchases } from "../../controllers/franchise/purchaseDues.js";
const router = Router();
router.use(verifyFranchise);
router.get("/generate-voucher", getBankPaymentVoucher);
router.get("/export/excel", exportBankPaymentExcel);
router.post("/", upload.single("paymentProof"), createBankPayment);
router.get("/", getBankPayments);
router.get("/pending-purchases/:type", getPendingPurchases);
router.get("/:id", getBankPaymentById);
router.put("/:id", updateBankPayment);
router.delete("/:id", deleteBankPayment);
export default router;
//# sourceMappingURL=bankPayment.js.map