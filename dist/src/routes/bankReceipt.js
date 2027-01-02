import { Router } from "express";
import { createBankReceipt, getBankReceipt, getBankReceiptById, updateBankReceipt, deleteBankReceipt, getBankReceiptVoucher, exportBankReceiptExcel, printBankReceipt, } from "../controllers/bankReceipt.js";
import { getPendingImplementLeads } from "../controllers/cashReceipt.js";
import { verifyToken } from "../middleware/middleware.js";
import { upload } from "../middleware/upload.js";
const router = Router();
// Generate Voucher No.
router.get("/voucher", getBankReceiptVoucher);
// Implement leads jinka payment pending hai (/:id se pehle)
router.get("/implement-leads/pending", verifyToken, getPendingImplementLeads);
// Get All
router.get("/", verifyToken, getBankReceipt);
// Export (/:id se pehle)
router.get("/export/excel", verifyToken, exportBankReceiptExcel);
// Get By Id
router.get("/:id", verifyToken, getBankReceiptById);
// Create / Update / Delete
router.post("/", verifyToken, upload.single("paymentProof"), createBankReceipt);
router.put("/:id", verifyToken, updateBankReceipt);
router.delete("/:id", verifyToken, deleteBankReceipt);
router.get("/:id/print", verifyToken, printBankReceipt);
export default router;
//# sourceMappingURL=bankReceipt.js.map