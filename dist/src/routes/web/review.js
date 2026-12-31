import express from "express";
import { verifyWebToken } from "../../middleware/verifyWebToken.js";
import { getReviews, createReview, deleteMyReview, } from "../../controllers/web/review.js";
const router = express.Router();
// public — guest bhi dekh sake
router.get("/:productType/:productId", getReviews);
// login required
router.post("/", verifyWebToken, createReview);
router.delete("/:id", verifyWebToken, deleteMyReview);
export default router;
//# sourceMappingURL=review.js.map