import { Router } from "express";
import { createBanker, getBankers, getBankerById, updateBanker, deleteBanker, toggleBankerStatus, } from "../../controllers/banker.js";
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
router.post("/", createBanker);
router.get("/", getBankers);
router.get("/:id", getBankerById);
router.put("/:id", updateBanker);
router.delete("/:id", deleteBanker);
router.patch("/toggle-status/:id", toggleBankerStatus);
export default router;
//# sourceMappingURL=banker.js.map