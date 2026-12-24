import express from "express";
import {
  createBatteryPurchase,
  getBatteryPurchases,
  getBatteryPurchaseById,
  deleteBatteryPurchase,
  getBatteryPurchaseBillNo,
  updateBatteryPurchase,
  verifyBatteryPurchase,
  submitBatteryPurchaseItemInward,
  saveBatteryPurchaseTransport,
  getBatteryPurchaseTransport,
  getBatteryStockInventory,
  getBatteryStockHistory,
} from "../controllers/batteryPurchase.js";

import { verifyToken } from "../middleware/middleware.js";
import { verifyAnyToken } from "../middleware/verifyAnyToken.js";

const router = express.Router();

// Fixed routes first
router.get("/generate-bill-no", verifyAnyToken, getBatteryPurchaseBillNo);

router.post("/", verifyToken, createBatteryPurchase);
router.get("/", verifyToken, getBatteryPurchases);

router.get("/stock-inventory", verifyAnyToken, getBatteryStockInventory);
router.get("/stock-history/:id", verifyAnyToken, getBatteryStockHistory);

router.put(
  "/purchase-items/:id/inward",
  verifyToken,
  submitBatteryPurchaseItemInward,
);

router.put("/:id/verify", verifyToken, verifyBatteryPurchase);
router.put("/:id/transport", verifyToken, saveBatteryPurchaseTransport);
router.get("/:id/transport", verifyToken, getBatteryPurchaseTransport);

router.get("/:id", verifyToken, getBatteryPurchaseById);
router.put("/:id", verifyToken, updateBatteryPurchase);
router.delete("/:id", verifyToken, deleteBatteryPurchase);

export default router;
