import { Router } from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { createImplementBrand, getImplementBrands, getActiveImplementBrands, getImplementBrandById, updateImplementBrand, deleteImplementBrand, } from "../../controllers/venodr-admin/implementBrand.js";
const router = Router();
router.use(verifyFranchise);
router.get("/active", getActiveImplementBrands);
router.get("/", getImplementBrands);
router.get("/:id", getImplementBrandById);
router.post("/", createImplementBrand);
router.put("/:id", updateImplementBrand);
router.delete("/:id", deleteImplementBrand);
export default router;
//# sourceMappingURL=implementBrand.js.map