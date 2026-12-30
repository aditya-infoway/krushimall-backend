import { Router, Request, Response, NextFunction } from "express";
import {
  createImplementFollowUp,
  getImplementFollowUpsByLead,
  getLatestImplementFollowUpByLead,
  getImplementFollowUpBoard
} from "../../controllers/implementFollowUpController.js";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";

const router = Router();

const setFranchiseScope = (req: Request, res: Response, next: NextFunction) => {
  const r = req as any;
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