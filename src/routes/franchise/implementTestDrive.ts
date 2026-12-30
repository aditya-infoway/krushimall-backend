import { Router, Request, Response, NextFunction } from "express";
import * as C from "../../controllers/implementTestDriveController.js";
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

router.post("/", C.createImplementTestDrive);
router.get("/", C.getImplementTestDrives);
router.get("/history", C.getImplementTestDriveHistory);
router.get("/history/:id", C.getImplementTestDriveHistoryByLead);
router.get("/:id", C.getImplementTestDriveById);
router.put("/:id", C.updateImplementTestDrive);
router.delete("/:id", C.deleteImplementTestDrive);

export default router;