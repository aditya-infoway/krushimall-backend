import { Router } from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { createImplement, getImplements, getImplementById, updateImplement, deleteImplement, } from "../../controllers/venodr-admin/implement.js";
const router = Router();
router.use(verifyFranchise);
router.get("/", getImplements);
router.get("/:id", getImplementById);
router.post("/", createImplement);
router.put("/:id", updateImplement);
router.delete("/:id", deleteImplement);
export default router;
//# sourceMappingURL=implement.js.map