import { Router, Request, Response, NextFunction } from "express";
import {
  createEnquiryType,
  getEnquiryTypes,
  getEnquiryTypeById,
  updateEnquiryType,
  deleteEnquiryType,
  toggleEnquiryTypeStatus,
} from "../../controllers/enquiryType.js";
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

router.post("/", createEnquiryType);
router.get("/", getEnquiryTypes);
router.get("/:id", getEnquiryTypeById);
router.put("/:id", updateEnquiryType);
router.delete("/:id", deleteEnquiryType);
router.patch("/toggle-status/:id", toggleEnquiryTypeStatus);

export default router;