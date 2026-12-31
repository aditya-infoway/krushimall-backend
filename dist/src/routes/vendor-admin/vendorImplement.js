import { Router } from "express";
import { createImplement, getImplements, getImplementById, updateImplement, deleteImplement, } from "../../controllers/venodr-admin/implement.js";
import { verifyVendorToken } from "../../middleware/verifyVendorAdminToken.js";
const router = Router();
router.post("/", verifyVendorToken, createImplement);
router.get("/", verifyVendorToken, getImplements);
router.get("/:id", verifyVendorToken, getImplementById);
router.put("/:id", verifyVendorToken, updateImplement);
router.delete("/:id", verifyVendorToken, deleteImplement);
export default router;
//# sourceMappingURL=vendorImplement.js.map