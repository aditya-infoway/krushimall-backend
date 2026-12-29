import { Router, Request, Response, NextFunction } from "express";
import {
  createEnquiryStatus,
  getEnquiryStatuses,
  getEnquiryStatusById,
  updateEnquiryStatus,
  deleteEnquiryStatus,
  toggleEnquiryStatus,
} from "../../controllers/enquiryStatus.js";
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

router.post("/", createEnquiryStatus);
router.get("/", getEnquiryStatuses);
router.get("/:id", getEnquiryStatusById);
router.put("/:id", updateEnquiryStatus);
router.delete("/:id", deleteEnquiryStatus);
router.patch("/toggle-status/:id", toggleEnquiryStatus);

export default router;