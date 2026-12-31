import { Router } from "express";
import { getBrands, getBrandById, } from "../../controllers/brand.js";
const router = Router();
router.get("/", getBrands);
router.get("/:id", getBrandById);
export default router;
//# sourceMappingURL=brand.js.map