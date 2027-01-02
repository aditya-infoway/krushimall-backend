import express from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { createTyreSale, getTyreSales, getTyreSaleById, updateTyreSale, deleteTyreSale, getAvailableStock, getTyreSaleBillNo } from "../../controllers/franchise/tyreSales.js";
import { getTyreItemSerials } from "../../controllers/franchise/tyrePurchase.js";
const router = express.Router();
router.use(verifyFranchise);
router.get("/serials/:id", getTyreItemSerials);
router.post("/", createTyreSale);
router.get("/", getTyreSales);
router.get("/available-stock", getAvailableStock);
router.get("/bill-no", getTyreSaleBillNo);
router.get("/:id", getTyreSaleById);
router.put("/:id", updateTyreSale);
router.delete("/:id", deleteTyreSale);
export default router;
//# sourceMappingURL=tyreSales.js.map