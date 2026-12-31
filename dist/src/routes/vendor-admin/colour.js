import { Router } from "express";
import { createColour, getColours, getActiveColours, getColourById, updateColour, deleteColour, } from "../../controllers/venodr-admin/colour.js";
import { verifyVendorToken } from "../../middleware/verifyVendorAdminToken.js";
const router = Router();
router.use(verifyVendorToken);
router.post("/", createColour);
router.get("/", getColours);
router.get("/active", getActiveColours);
router.get("/:id", getColourById);
router.put("/:id", updateColour);
router.delete("/:id", deleteColour);
export default router;
//# sourceMappingURL=colour.js.map