import express from "express";
import { verifyToken } from "../middleware/middleware.js";
import {
  getcashReceipt,
  getcashReceiptById,
  createCashReceipt,
  updateCashReceipt,
  deleteCashReceipt,
  getCashReceiptVoucher,
  exportCashReceiptExcel,
  printCashReceipt,
  getPendingImplementLeads,
} from "../controllers/cashReceipt.js";

const router = express.Router();

router.get("/", verifyToken, getcashReceipt);
router.get("/voucher", getCashReceiptVoucher);

// Implement leads jinka payment pending hai (/:id se pehle)
router.get("/implement-leads/pending", verifyToken, getPendingImplementLeads);

router.get("/:id", getcashReceiptById);
router.post("/", verifyToken, createCashReceipt);
router.put("/:id", verifyToken, updateCashReceipt);
router.delete("/:id", verifyToken, deleteCashReceipt);
router.get("/export/excel", exportCashReceiptExcel);
router.get("/:id/print", printCashReceipt);

export default router;