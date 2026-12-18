import express from "express";
import { verifyToken } from "../../middleware/middleware.js";
import {
  createContactMessage,
  getContactMessages,
  updateContactStatus,
} from "../../controllers/web/contact.js";

const router = express.Router();

// public — guest bhi bhej sake
router.post("/", createContactMessage);

// admin panel only
router.get("/", verifyToken, getContactMessages);
router.patch("/:id/status", verifyToken, updateContactStatus);

export default router;