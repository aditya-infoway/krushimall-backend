import { Router } from "express";
import { verifyToken } from "../middleware/middleware.js";
import {
  createFranchise,
  getFranchises,
  getFranchise,
  updateFranchise,
  updateFranchiseStatus,
} from "../controllers/franchise.js";
import { franchiseLogin, franchiseMe } from "../controllers/franchiseAuth.js";
import { verifyFranchise } from "../middleware/verifyFranchise.js";

const router = Router();

router.post("/login", franchiseLogin);
router.get("/me", verifyFranchise, franchiseMe);

router.use(verifyToken);

router.post("/", createFranchise);
router.get("/", getFranchises);
router.get("/:id", getFranchise);
router.put("/:id", updateFranchise);
router.patch("/:id/status", updateFranchiseStatus);

export default router;
