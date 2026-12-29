import { Router, Request, Response, NextFunction } from "express";
import {
  createProfession,
  getProfessions,
  getProfessionById,
  updateProfession,
  deleteProfession,
  toggleProfessionStatus,
} from "../../controllers/profession.js";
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

router.post("/", createProfession);
router.get("/", getProfessions);
router.get("/:id", getProfessionById);
router.put("/:id", updateProfession);
router.delete("/:id", deleteProfession);
router.patch("/toggle-status/:id", toggleProfessionStatus);

export default router;