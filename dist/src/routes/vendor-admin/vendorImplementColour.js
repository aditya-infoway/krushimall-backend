import { Router } from "express";
import { createImplementColour, getImplementColours, getActiveImplementColours, getImplementColourById, updateImplementColour, deleteImplementColour, } from "../../controllers/venodr-admin/implementColour.js";
import { verifyVendorToken } from "../../middleware/verifyVendorAdminToken.js";
const router = Router();
router.post("/", verifyVendorToken, createImplementColour);
router.get("/", verifyVendorToken, getImplementColours);
router.get("/active", verifyVendorToken, getActiveImplementColours);
router.get("/:id", verifyVendorToken, getImplementColourById);
router.put("/:id", verifyVendorToken, updateImplementColour);
router.delete("/:id", verifyVendorToken, deleteImplementColour);
export default router;
//# sourceMappingURL=vendorImplementColour.js.map