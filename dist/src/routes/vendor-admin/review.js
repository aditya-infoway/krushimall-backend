import { Router } from "express";
import { getAllReviews, getReviews } from "../../controllers/web/review.js";
import { verifyVendorToken } from "../../middleware/verifyVendorAdminToken.js";
const router = Router();
router.use(verifyVendorToken);
router.get("/", getAllReviews);
// ek product ke saare reviews + summary
router.get("/:productType/:productId", getReviews);
export default router;
//# sourceMappingURL=review.js.map