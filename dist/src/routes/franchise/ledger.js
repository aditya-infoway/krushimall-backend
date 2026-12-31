import { Router } from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { getLedgerDetails, getLedgerReport, exportLedgerReport, exportLedgerDetails, } from "../../controllers/franchise/ledger.js";
const router = Router();
router.use(verifyFranchise);
// Report (all accounts)
router.get("/report", getLedgerReport);
router.get("/report/export", exportLedgerReport);
// Details (single account)
router.get("/details/:id", getLedgerDetails);
router.get("/details/:id/export", exportLedgerDetails);
export default router;
//# sourceMappingURL=ledger.js.map