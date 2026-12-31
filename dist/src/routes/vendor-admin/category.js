import { Router } from "express";
import { createCategory, getCategories, getActiveCategories, getCategoryById, updateCategory, deleteCategory, } from "../../controllers/venodr-admin/category.js";
import { upload } from "../../middleware/upload.js";
import { verifyVendorToken } from "../../middleware/verifyVendorAdminToken.js";
const router = Router();
router.use(verifyVendorToken);
router.post("/", upload.single("image"), createCategory);
router.get("/", getCategories);
router.get("/active", getActiveCategories);
router.get("/:id", getCategoryById);
router.put("/:id", upload.single("image"), updateCategory);
router.delete("/:id", deleteCategory);
export default router;
//# sourceMappingURL=category.js.map