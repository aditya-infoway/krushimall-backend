// routes/franchise/implementCategory.ts
import { Router } from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { createImplementCategory, getImplementCategories, getActiveImplementCategories, getImplementCategoryById, updateImplementCategory, deleteImplementCategory, } from "../../controllers/venodr-admin/implementCategory.js";
const router = Router();
router.use(verifyFranchise);
router.get("/active", getActiveImplementCategories);
router.get("/", getImplementCategories);
router.get("/:id", getImplementCategoryById);
router.post("/", createImplementCategory);
router.put("/:id", updateImplementCategory);
router.delete("/:id", deleteImplementCategory);
export default router;
//# sourceMappingURL=implementCategory.js.map