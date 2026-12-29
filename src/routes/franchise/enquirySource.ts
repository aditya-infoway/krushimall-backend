import { Router, Request, Response, NextFunction } from "express";
import {
  createEnquirySource,
  getEnquirySources,
  getEnquirySourceById,
  updateEnquirySource,
  deleteEnquirySource,
  toggleEnquirySourceStatus,
} from "../../controllers/enquirySource.js";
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

router.post("/", createEnquirySource);
router.get("/", getEnquirySources);
router.get("/:id", getEnquirySourceById);
router.put("/:id", updateEnquirySource);
router.delete("/:id", deleteEnquirySource);
router.patch("/toggle-status/:id", toggleEnquirySourceStatus);

export default router;