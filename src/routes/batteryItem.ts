import { Router } from "express";
import {
  createBatteryItem,
  getBatteryItems,
  getActiveBatteryItems,
  getBatteryItemById,
  updateBatteryItem,
  deleteBatteryItem,
} from "../controllers/batteryItem.js";

import { verifyToken } from "../middleware/middleware.js";
import { verifyAnyToken } from "../middleware/verifyAnyToken.js";

const router = Router();

router.post("/", verifyToken, createBatteryItem);
router.get("/", verifyAnyToken, getBatteryItems);
router.get("/active", verifyAnyToken, getActiveBatteryItems);
router.get("/:id", verifyAnyToken, getBatteryItemById);
router.put("/:id", verifyToken, updateBatteryItem);
router.delete("/:id", verifyToken, deleteBatteryItem);

export default router;
