import { Router } from "express";
import prisma from "../../lib/prisma.js";
import { verifyVendorToken } from "../../middleware/verifyVendorToken.js";
const router = Router();
router.use(verifyVendorToken);
const getVendorAdminId = (req) => req.vendor?.vendorAdminId ?? null;
const noAdmin = (res) => res.status(400).json({
    success: false,
    message: "No vendor admin assigned to your account.",
});
router.get("/categories", async (req, res) => {
    const vendorAdminId = getVendorAdminId(req);
    if (!vendorAdminId)
        return noAdmin(res);
    const data = await prisma.category.findMany({
        where: { vendorId: vendorAdminId, status: "ACTIVE" },
        orderBy: { id: "desc" },
    });
    return res.json({ success: true, data });
});
router.get("/brands", async (req, res) => {
    const vendorAdminId = getVendorAdminId(req);
    if (!vendorAdminId)
        return noAdmin(res);
    const data = await prisma.brand.findMany({
        where: { vendorId: vendorAdminId, status: "ACTIVE" },
        orderBy: { id: "desc" },
    });
    return res.json({ success: true, data });
});
router.get("/models", async (req, res) => {
    const vendorAdminId = getVendorAdminId(req);
    if (!vendorAdminId)
        return noAdmin(res);
    const data = await prisma.model.findMany({
        where: { vendorId: vendorAdminId, status: "ACTIVE" },
        orderBy: { id: "desc" },
    });
    return res.json({ success: true, data });
});
router.get("/model-years", async (req, res) => {
    const vendorAdminId = getVendorAdminId(req);
    if (!vendorAdminId)
        return noAdmin(res);
    const data = await prisma.modelYear.findMany({
        where: { vendorId: vendorAdminId, status: "ACTIVE" },
        orderBy: { id: "desc" },
    });
    return res.json({ success: true, data });
});
router.get("/variants", async (req, res) => {
    const vendorAdminId = getVendorAdminId(req);
    if (!vendorAdminId)
        return noAdmin(res);
    const data = await prisma.variant.findMany({
        where: { vendorId: vendorAdminId, status: "ACTIVE" },
        orderBy: { id: "desc" },
    });
    return res.json({ success: true, data });
});
// Vendor admin data only (vendorId not null). If this web vendor is linked
// to a specific admin, narrow to that admin; otherwise show all admin data.
const implementScope = (req) => {
    const id = getVendorAdminId(req);
    return id ? id : { not: null };
};
router.get("/implement-categories", async (req, res) => {
    const data = await prisma.implementCategory.findMany({
        where: { vendorId: implementScope(req), status: "ACTIVE" },
        orderBy: { categoryName: "asc" },
    });
    return res.json({ success: true, data });
});
router.get("/implement-brands", async (req, res) => {
    const data = await prisma.implementBrand.findMany({
        where: { vendorId: implementScope(req), status: "ACTIVE" },
        orderBy: { brandName: "asc" },
    });
    return res.json({ success: true, data });
});
router.get("/implement-models", async (req, res) => {
    const data = await prisma.implementModel.findMany({
        where: { vendorId: implementScope(req), status: "ACTIVE" },
        orderBy: { modelName: "asc" },
    });
    return res.json({ success: true, data });
});
router.get("/implement-variants", async (req, res) => {
    const data = await prisma.implementVariantMaster.findMany({
        where: { vendorId: implementScope(req), status: "ACTIVE" },
        orderBy: { variantName: "asc" },
    });
    return res.json({ success: true, data });
});
export default router;
//# sourceMappingURL=master.js.map