import { Router } from "express";
import { verifyToken } from "../middleware/middleware.js";
import { verifyAnyToken } from "../middleware/verifyAnyToken.js";
import { createImplementFollowUp, getImplementFollowUpsByLead, getLatestImplementFollowUpByLead, } from "../controllers/implementFollowUpController.js";
const router = Router();
router.post("/", verifyToken, createImplementFollowUp);
router.get("/lead/:leadId/latest", verifyAnyToken, getLatestImplementFollowUpByLead);
router.get("/lead/:leadId", verifyAnyToken, getImplementFollowUpsByLead);
export default router;
//# sourceMappingURL=implementFollowUpRoutes.js.map