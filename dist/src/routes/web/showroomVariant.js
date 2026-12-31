import express from "express";
import { getShowroomVariants, getShowroomVariantById, } from "../../controllers/showroomVariant.js";
const router = express.Router();
router.get("/", getShowroomVariants);
router.get("/:id", getShowroomVariantById);
export default router;
//# sourceMappingURL=showroomVariant.js.map