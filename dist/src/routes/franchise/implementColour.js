import { Router } from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { createImplementColour, getImplementColours, getActiveImplementColours, getImplementColourById, updateImplementColour, deleteImplementColour, } from "../../controllers/venodr-admin/implementColour.js";
const router = Router();
router.use(verifyFranchise);
router.get("/active", getActiveImplementColours);
router.get("/", getImplementColours);
router.get("/:id", getImplementColourById);
router.post("/", createImplementColour);
router.put("/:id", updateImplementColour);
router.delete("/:id", deleteImplementColour);
export default router;
//# sourceMappingURL=implementColour.js.map