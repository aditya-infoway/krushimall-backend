import { Router } from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { upload } from "../../middleware/upload.js";
import { getBankReceipts, getBankReceiptById, createBankReceipt, updateBankReceipt, deleteBankReceipt, getBankReceiptVoucher, exportBankReceiptExcel, printBankReceipt, getPendingImplementLeads } from "../../controllers/franchise/bankReceipt.js";
const router = Router();
router.use(verifyFranchise);
router.get("/generate-voucher", getBankReceiptVoucher);
router.get("/export/excel", exportBankReceiptExcel);
router.post("/", upload.single("paymentProof"), createBankReceipt);
router.get("/", getBankReceipts);
router.get("/pending-implement-leads", getPendingImplementLeads);
router.get("/:id", getBankReceiptById);
router.get("/:id/print", printBankReceipt);
router.put("/:id", updateBankReceipt);
router.delete("/:id", deleteBankReceipt);
export default router;
//# sourceMappingURL=bankReceipt.js.map