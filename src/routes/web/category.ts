import { Router } from "express";

import {
  getCategories,
  getPublicCategories,
  getCategoryById,
} from "../../controllers/category.js";

const router = Router();
// router.get("/",  getCategories);
router.get("/", getPublicCategories);
router.get("/:id", getCategoryById);
export default router;
