import express from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { getIrrigationSaleBillNo, getAvailableStock, createIrrigationSale, getIrrigationSales, getIrrigationSaleById, updateIrrigationSale, deleteIrrigationSale, } from "../../controllers/franchise/irrigationSales.js";
const router = express.Router();
router.use(verifyFranchise);
router.get("/bill-no", getIrrigationSaleBillNo);
router.get("/available-stock", getAvailableStock);
router.post("/", createIrrigationSale);
router.get("/", getIrrigationSales);
router.get("/:id", getIrrigationSaleById);
router.put("/:id", updateIrrigationSale);
router.delete("/:id", deleteIrrigationSale);
export default router;
//# sourceMappingURL=irrigationSales.js.map