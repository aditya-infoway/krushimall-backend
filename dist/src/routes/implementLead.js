import { Router } from "express";
import { verifyToken } from "../middleware/middleware.js";
import { verifyAnyToken } from "../middleware/verifyAnyToken.js";
import { createImplementLead, getImplementLeads, getImplementLeadById, deleteImplementLead, updateImplementQuotation, getImplementQuotationHistoryList, getImplementQuotationHistoryByLeadId, getImplementLeadPayments } from "../controllers/implementLeadController.js";
import { generateImplementQuotationPdf } from "../controllers/implementQuotationPdf.js";
const router = Router();
// Create (lead jaisa: verifyToken)
router.post("/", verifyToken, createImplementLead);
router.get("/", verifyAnyToken, getImplementLeads);
router.get("/quotation-history", verifyAnyToken, getImplementQuotationHistoryList);
router.get("/quotation-history/:id", verifyAnyToken, getImplementQuotationHistoryByLeadId);
router.get("/:id/payments", verifyAnyToken, getImplementLeadPayments);
router.get("/:id/Quotation", generateImplementQuotationPdf);
router.put("/:id/quotation", verifyToken, updateImplementQuotation);
router.get("/:id", verifyAnyToken, getImplementLeadById);
router.delete("/:id", verifyToken, deleteImplementLead);
export default router;
//# sourceMappingURL=implementLead.js.map