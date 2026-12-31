import { Router } from "express";
import { createImplementCategory, getImplementCategories, getActiveImplementCategories, getImplementCategoryById, updateImplementCategory, deleteImplementCategory, } from "../../controllers/venodr-admin/implementCategory.js";
import { verifyVendorToken } from "../../middleware/verifyVendorAdminToken.js";
const router = Router();
router.post("/", verifyVendorToken, createImplementCategory);
router.get("/", verifyVendorToken, getImplementCategories);
router.get("/active", verifyVendorToken, getActiveImplementCategories);
router.get("/:id", verifyVendorToken, getImplementCategoryById);
router.put("/:id", verifyVendorToken, updateImplementCategory);
router.delete("/:id", verifyVendorToken, deleteImplementCategory);
export default router;
//# sourceMappingURL=vendorImplementCategory.js.map