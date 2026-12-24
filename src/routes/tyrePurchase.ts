import express from "express";
import {
  createTyrePurchase,
  getTyrePurchases,
  getTyrePurchaseById,
  deleteTyrePurchase,
  getTyrePurchaseBillNo,
  updateTyrePurchase,
  verifyTyrePurchase,
  submitTyrePurchaseItemInward,
  saveTyrePurchaseTransport,
  getTyrePurchaseTransport,
  getTyreStockInventory,
  getTyreStockHistory,
} from "../controllers/tyrePurchase.js";
import { verifyToken } from "../middleware/middleware.js";
import { verifyAnyToken } from "../middleware/verifyAnyToken.js";

const router = express.Router();

// Fixed routes first
router.get("/generate-bill-no", verifyAnyToken, getTyrePurchaseBillNo);

router.post("/", verifyToken, createTyrePurchase);
router.get("/", verifyToken, getTyrePurchases);

router.get("/stock-inventory", verifyAnyToken, getTyreStockInventory);
router.get("/stock-history/:id", verifyAnyToken, getTyreStockHistory);

router.put(
  "/purchase-items/:id/inward",
  verifyToken,
  submitTyrePurchaseItemInward,
);

router.put("/:id/verify", verifyToken, verifyTyrePurchase);
router.put("/:id/transport", verifyToken, saveTyrePurchaseTransport);
router.get("/:id/transport", verifyToken, getTyrePurchaseTransport);

router.get("/:id", verifyToken, getTyrePurchaseById);
router.put("/:id", verifyToken, updateTyrePurchase);
router.delete("/:id", verifyToken, deleteTyrePurchase);

export default router;
