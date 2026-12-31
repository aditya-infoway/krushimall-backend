import { Router } from "express";
import { createIrrigationItem, getIrrigationItems, getActiveIrrigationItems, getIrrigationItemById, updateIrrigationItem, deleteIrrigationItem, } from "../../controllers/franchise/irrigationItem.js";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
const router = Router();
router.use(verifyFranchise);
router.post("/", createIrrigationItem);
router.get("/", getIrrigationItems);
router.get("/active", getActiveIrrigationItems);
router.get("/:id", getIrrigationItemById);
router.put("/:id", updateIrrigationItem);
router.delete("/:id", deleteIrrigationItem);
export default router;
//# sourceMappingURL=irrigationItem.js.map