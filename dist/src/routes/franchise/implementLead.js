import { Router } from "express";
import { createImplementLead, getImplementLeads, getImplementLeadById, deleteImplementLead, updateImplementQuotation, getImplementQuotationHistoryList, getImplementQuotationHistoryByLeadId, getImplementLeadPayments, } from "../../controllers/franchise/implementLead.js";
import { generateFranchiseImplementQuotationPdf } from "../../controllers/franchise/implementQuotationPdf.js";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
const router = Router();
router.use(verifyFranchise);
// Create
router.post("/", createImplementLead);
// List
router.get("/", getImplementLeads);
// Quotation history (must be before "/:id")
router.get("/quotation-history", getImplementQuotationHistoryList);
router.get("/quotation-history/:id", getImplementQuotationHistoryByLeadId);
// Lead payments
router.get("/:id/payments", getImplementLeadPayments);
// Quotation PDF
router.get("/:id/Quotation", generateFranchiseImplementQuotationPdf);
// Update quotation (R1, R2, ...)
router.put("/:id/quotation", updateImplementQuotation);
// Get by id
router.get("/:id", getImplementLeadById);
// Delete
router.delete("/:id", deleteImplementLead);
export default router;
//# sourceMappingURL=implementLead.js.map