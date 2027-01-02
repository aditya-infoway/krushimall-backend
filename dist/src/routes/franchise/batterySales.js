import express from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { getBatterySaleBillNo, getAvailableStock, createBatterySale, getBatterySales, getBatterySaleById, updateBatterySale, deleteBatterySale, } from "../../controllers/franchise/batterySales.js";
const router = express.Router();
router.use(verifyFranchise);
router.get("/bill-no", getBatterySaleBillNo);
router.get("/available-stock", getAvailableStock);
router.post("/", createBatterySale);
router.get("/", getBatterySales);
router.get("/:id", getBatterySaleById);
router.put("/:id", updateBatterySale);
router.delete("/:id", deleteBatterySale);
export default router;
//# sourceMappingURL=batterySales.js.map