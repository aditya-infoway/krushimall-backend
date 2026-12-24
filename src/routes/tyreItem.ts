import { Router } from "express";
import {
  createTyreItem,
  getTyreItems,
  getActiveTyreItems,
  getTyreItemById,
  updateTyreItem,
  deleteTyreItem,
} from "../controllers/tyreItem.js";
import { verifyToken } from "../middleware/middleware.js";
import { verifyAnyToken } from "../middleware/verifyAnyToken.js";

const router = Router();

router.post("/", verifyToken, createTyreItem);
router.get("/", verifyAnyToken, getTyreItems);
router.get("/active", verifyAnyToken, getActiveTyreItems);
router.get("/:id", verifyAnyToken, getTyreItemById);
router.put("/:id", verifyToken, updateTyreItem);
router.delete("/:id", verifyToken, deleteTyreItem);

export default router;
