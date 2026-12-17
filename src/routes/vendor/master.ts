import { Router } from "express";
import prisma from "../../lib/prisma.js";
import { verifyVendorToken } from "../../middleware/verifyVendorToken.js";

const router = Router();
router.use(verifyVendorToken);

const getVendorAdminId = (req: any): number | null =>
  req.vendor?.vendorAdminId ?? null;

const noAdmin = (res: any) =>
  res.status(400).json({
    success: false,
    message: "No vendor admin assigned to your account.",
  });

router.get("/categories", async (req: any, res) => {
  const vendorAdminId = getVendorAdminId(req);
  if (!vendorAdminId) return noAdmin(res);

  const data = await prisma.category.findMany({
    where: { vendorId: vendorAdminId, status: "ACTIVE" },
    orderBy: { id: "desc" },
  });
  return res.json({ success: true, data });
});

router.get("/brands", async (req: any, res) => {
  const vendorAdminId = getVendorAdminId(req);
  if (!vendorAdminId) return noAdmin(res);

  const data = await prisma.brand.findMany({
    where: { vendorId: vendorAdminId, status: "ACTIVE" },
    orderBy: { id: "desc" },
  });
  return res.json({ success: true, data });
});

router.get("/models", async (req: any, res) => {
  const vendorAdminId = getVendorAdminId(req);
  if (!vendorAdminId) return noAdmin(res);

  const data = await prisma.model.findMany({
    where: { vendorId: vendorAdminId, status: "ACTIVE" },
    orderBy: { id: "desc" },
  });
  return res.json({ success: true, data });
});

router.get("/model-years", async (req: any, res) => {
  const vendorAdminId = getVendorAdminId(req);
  if (!vendorAdminId) return noAdmin(res);

  const data = await prisma.modelYear.findMany({
    where: { vendorId: vendorAdminId, status: "ACTIVE" },
    orderBy: { id: "desc" },
  });
  return res.json({ success: true, data });
});

router.get("/variants", async (req: any, res) => {
  const vendorAdminId = getVendorAdminId(req);
  if (!vendorAdminId) return noAdmin(res);

  const data = await prisma.variant.findMany({
    where: { vendorId: vendorAdminId, status: "ACTIVE" },
    orderBy: { id: "desc" },
  });
  return res.json({ success: true, data });
});

export default router;
