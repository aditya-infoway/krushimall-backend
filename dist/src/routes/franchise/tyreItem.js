import { Router } from "express";
import { createTyreItem, getTyreItems, getActiveTyreItems, getTyreItemById, updateTyreItem, deleteTyreItem, } from "../../controllers/franchise/tyreItem.js";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
const router = Router();
// All routes are Franchise-only
router.use(verifyFranchise);
router.post("/", createTyreItem);
router.get("/", getTyreItems);
router.get("/active", getActiveTyreItems);
router.get("/:id", getTyreItemById);
router.put("/:id", updateTyreItem);
router.delete("/:id", deleteTyreItem);
export default router;
//# sourceMappingURL=tyreItem.js.map