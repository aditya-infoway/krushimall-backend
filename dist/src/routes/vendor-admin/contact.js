import { Router } from "express";
import { getContactMessages, updateContactStatus, } from "../../controllers/web/contact.js";
import { verifyVendorToken } from "../../middleware/verifyVendorAdminToken.js";
const router = Router();
router.use(verifyVendorToken);
router.get("/", getContactMessages); // ?page=1&limit=20&status=NEW
router.patch("/:id/status", updateContactStatus); // body: { status }
export default router;
//# sourceMappingURL=contact.js.map