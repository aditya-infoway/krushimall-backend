import express from "express";
import { verifyWebToken } from "../../middleware/verifyWebToken.js";
import { createContactMessage, getContactMessages, updateContactStatus, } from "../../controllers/web/contact.js";
const router = express.Router();
// public — guest bhi bhej sake
router.post("/", verifyWebToken, createContactMessage);
// admin panel only
router.get("/", verifyWebToken, getContactMessages);
router.patch("/:id/status", verifyWebToken, updateContactStatus);
export default router;
//# sourceMappingURL=contact.js.map