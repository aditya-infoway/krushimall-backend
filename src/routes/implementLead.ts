import { Router } from "express";
import { verifyToken } from "../middleware/middleware.js";
import { verifyAnyToken } from "../middleware/verifyAnyToken.js";

import {
  createImplementLead,
  getImplementLeads,
  getImplementLeadById,
  deleteImplementLead,
} from "../controllers/implementLeadController.js";

const router = Router();

// Create (lead jaisa: verifyToken)
router.post("/", verifyToken, createImplementLead);

// List
router.get("/", verifyAnyToken, getImplementLeads);

// Single lead
router.get("/:id", verifyAnyToken, getImplementLeadById);

// Delete
router.delete("/:id", verifyToken, deleteImplementLead);

export default router;