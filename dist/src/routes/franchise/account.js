import { Router } from "express";
import { createFranchiseAccount, getFranchiseAccounts, getFranchiseAccountById, updateFranchiseAccount, deleteFranchiseAccount, } from "../../controllers/franchise/account.js";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
const router = Router();
router.use(verifyFranchise);
router.post("/", createFranchiseAccount);
router.get("/", getFranchiseAccounts);
router.get("/:id", getFranchiseAccountById);
router.put("/:id", updateFranchiseAccount);
router.delete("/:id", deleteFranchiseAccount);
export default router;
//# sourceMappingURL=account.js.map