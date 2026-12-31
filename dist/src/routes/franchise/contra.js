import { Router } from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { upload } from "../../middleware/upload.js";
import { getNextContraVoucher, createContra, getContras, getContraById, exportContraExcel, } from "../../controllers/franchise/contra.js";
const router = Router();
router.use(verifyFranchise);
router.get("/generate-voucher", getNextContraVoucher);
router.get("/export/excel", exportContraExcel);
router.post("/", upload.single("paymentProof"), createContra);
router.get("/", getContras);
router.get("/:id", getContraById);
export default router;
//# sourceMappingURL=contra.js.map