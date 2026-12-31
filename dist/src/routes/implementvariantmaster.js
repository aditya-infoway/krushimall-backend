import { Router } from "express";
import { createImplementVariantMaster, getImplementVariantMasters, getImplementVariantMasterById, updateImplementVariantMaster, deleteImplementVariantMaster, } from "../controllers/implementvariantmaster.js";
import { upload } from "../middleware/upload.js";
import { verifyToken } from "../middleware/middleware.js";
import { verifyAnyToken } from "../middleware/verifyAnyToken.js";
const router = Router();
// Sirf Admin create/edit/delete kar sakta hai
router.post("/", verifyToken, upload.single("image"), createImplementVariantMaster);
// Admin, Branch, Employee sab list/dropdown ke liye dekh sakte hain
router.get("/", verifyAnyToken, getImplementVariantMasters);
router.get("/:id", verifyAnyToken, getImplementVariantMasterById);
router.put("/:id", verifyToken, upload.single("image"), updateImplementVariantMaster);
router.delete("/:id", verifyToken, deleteImplementVariantMaster);
export default router;
//# sourceMappingURL=implementvariantmaster.js.map