import { Router } from "express";

import {
  createTyreBrand,
  getTyreBrands,
  getActiveTyreBrands,
  getTyreBrandById,
  updateTyreBrand,
  deleteTyreBrand,
} from "../controllers/tyreBrand.js";
import { upload } from "../middleware/upload.js";
import { verifyToken } from "../middleware/middleware.js";
import { verifyAnyToken } from "../middleware/verifyAnyToken.js";

const router = Router();

// Admin create
router.post("/", verifyToken, upload.single("image"), createTyreBrand);

// Admin, Branch, Employee can view
router.get("/", verifyAnyToken, getTyreBrands);

// Dropdown
router.get("/active", verifyAnyToken, getActiveTyreBrands);

router.get("/:id", verifyAnyToken, getTyreBrandById);

router.put("/:id", verifyToken, upload.single("image"), updateTyreBrand);
router.delete("/:id", verifyToken, deleteTyreBrand);

export default router;
