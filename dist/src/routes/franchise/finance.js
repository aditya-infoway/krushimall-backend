import { Router } from "express";
import { createFinance, getFinances, getFinanceById, updateFinance, deleteFinance, toggleFinanceStatus, } from "../../controllers/finance.js";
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
router.post("/", createFinance);
router.get("/", getFinances);
router.get("/:id", getFinanceById);
router.put("/:id", updateFinance);
router.delete("/:id", deleteFinance);
router.patch("/toggle-status/:id", toggleFinanceStatus);
export default router;
//# sourceMappingURL=finance.js.map