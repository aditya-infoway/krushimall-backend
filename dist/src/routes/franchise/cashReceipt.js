import { Router } from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { upload } from "../../middleware/upload.js";
import { getCashReceipts, getCashReceiptById, createCashReceipt, updateCashReceipt, deleteCashReceipt, getCashReceiptVoucher, getPendingImplementLeads, printCashReceipt, } from "../../controllers/franchise/cashReceipt.js";
const router = Router();
router.use(verifyFranchise);
// Voucher preview
router.get("/generate-voucher", getCashReceiptVoucher);
// Pending implement leads (for party dropdown)
router.get("/pending-implement-leads", getPendingImplementLeads);
// CRUD
router.post("/", upload.single("paymentProof"), createCashReceipt);
router.get("/", getCashReceipts);
router.get("/:id", getCashReceiptById);
router.get("/:id/print", printCashReceipt);
router.put("/:id", updateCashReceipt);
router.delete("/:id", deleteCashReceipt);
export default router;
//# sourceMappingURL=cashReceipt.js.map