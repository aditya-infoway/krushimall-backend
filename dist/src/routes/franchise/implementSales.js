import express from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { getImplementSaleBillNo, getAvailableImplementStock, createImplementSale, getImplementSales, getImplementSaleById, updateImplementSale, deleteImplementSale, } from "../../controllers/franchise/implementSales.js";
const router = express.Router();
router.use(verifyFranchise);
router.get("/bill-no", getImplementSaleBillNo);
router.get("/available-stock", getAvailableImplementStock);
router.post("/", createImplementSale);
router.get("/", getImplementSales);
router.get("/:id", getImplementSaleById);
router.put("/:id", updateImplementSale);
router.delete("/:id", deleteImplementSale);
export default router;
//# sourceMappingURL=implementSales.js.map