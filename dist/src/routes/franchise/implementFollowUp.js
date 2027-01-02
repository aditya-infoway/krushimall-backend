import { Router } from "express";
import { createImplementFollowUp, getImplementFollowUpsByLead, getLatestImplementFollowUpByLead, getImplementFollowUpBoard } from "../../controllers/implementFollowUpController.js";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
const router = Router();
const setFranchiseScope = (req, res, next) => {
    const r = req;
    const id = r.franchise?.id ?? r.franchiseId ?? r.user?.franchiseId ?? r.user?.id;
    if (!id) {
        return res.status(401).json({ success: false, message: "Franchise not found" });
    }
    r.franchiseScopeId = Number(id);
    next();
};
router.use(verifyFranchise, setFranchiseScope);
router.post("/", createImplementFollowUp);
router.get("/board", getImplementFollowUpBoard);
router.get("/lead/:leadId/latest", getLatestImplementFollowUpByLead);
router.get("/lead/:leadId", getImplementFollowUpsByLead);
export default router;
//# sourceMappingURL=implementFollowUp.js.map