import { Router } from "express";
import { getBarcodeList, setBarcode, autoGenerateBarcode, bulkGenerateBarcodes, scanBarcode, } from "../../controllers/franchise/batteryBarcode.js";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
const router = Router();
router.use(verifyFranchise);
router.get("/list", getBarcodeList);
router.put("/set", setBarcode);
router.post("/auto-generate", autoGenerateBarcode);
router.post("/bulk-generate", bulkGenerateBarcodes);
router.get("/scan", scanBarcode);
export default router;
//# sourceMappingURL=batteryBarcode.js.map