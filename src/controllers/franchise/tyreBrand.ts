import { Request, Response } from "express";
import prisma from "../../lib/prisma.js";

const getFranchiseId = (req: Request): number => (req as any).franchise.id;

const findOwnBrand = (id: number, franchiseId: number) =>
  prisma.tyreBrand.findFirst({ where: { id, franchiseId } });

const nameTaken = (brandName: string, franchiseId: number, excludeId?: number) =>
  prisma.tyreBrand.findFirst({
    where: {
      franchiseId,
      brandName: { equals: brandName, mode: "insensitive" },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });

const fail = (res: Response, status: number, message: string) =>
  res.status(status).json({ success: false, message });

// Create
export const createTyreBrand = async (req: Request, res: Response) => {
  try {
    const franchiseId = getFranchiseId(req);
    const brandName = (req.body.brandName || req.body.name || "").trim();

    if (!brandName) return fail(res, 400, "Brand name is required");
    if (await nameTaken(brandName, franchiseId))
      return fail(res, 400, "Tyre brand already exists");

    const brand = await prisma.tyreBrand.create({
      data: {
        franchiseId,
        brandName,
        status: req.body.status || "ACTIVE",
        image: req.file?.filename || null,
      },
    });

    return res.status(201).json({ success: true, data: brand });
  } catch (error) {
    console.error(error);
    return fail(res, 500, "Failed to create tyre brand");
  }
};

// Get all
export const getTyreBrands = async (req: Request, res: Response) => {
  try {
    const brands = await prisma.tyreBrand.findMany({
      where: { franchiseId: getFranchiseId(req) },
      orderBy: { id: "desc" },
    });
    return res.status(200).json({ success: true, data: brands });
  } catch (error) {
    console.error(error);
    return fail(res, 500, "Failed to fetch tyre brands");
  }
};

// Get active (dropdown)
export const getActiveTyreBrands = async (req: Request, res: Response) => {
  try {
    const brands = await prisma.tyreBrand.findMany({
      where: { franchiseId: getFranchiseId(req), status: "ACTIVE" },
      orderBy: { id: "desc" },
    });
    return res.status(200).json({ success: true, data: brands });
  } catch (error) {
    console.error(error);
    return fail(res, 500, "Failed to fetch active tyre brands");
  }
};

// Get by id
export const getTyreBrandById = async (req: Request, res: Response) => {
  try {
    const brand = await findOwnBrand(Number(req.params.id), getFranchiseId(req));
    if (!brand) return fail(res, 404, "Tyre brand not found");

    return res.status(200).json({ success: true, data: brand });
  } catch (error) {
    console.error(error);
    return fail(res, 500, "Failed to fetch tyre brand");
  }
};

// Update
export const updateTyreBrand = async (req: Request, res: Response) => {
  try {
    const franchiseId = getFranchiseId(req);
    const id = Number(req.params.id);

    const existing = await findOwnBrand(id, franchiseId);
    if (!existing) return fail(res, 404, "Tyre brand not found");

    const brandName =
      (req.body.brandName || req.body.name || "").trim() || existing.brandName;
    if (await nameTaken(brandName, franchiseId, id))
      return fail(res, 400, "Tyre brand already exists");

    const updated = await prisma.tyreBrand.update({
      where: { id },
      data: {
        brandName,
        status: req.body.status || existing.status,
        ...(req.file ? { image: req.file.filename } : {}),
      },
    });

    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    console.error(error);
    return fail(res, 500, "Failed to update tyre brand");
  }
};

// Delete
export const deleteTyreBrand = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const existing = await findOwnBrand(id, getFranchiseId(req));
    if (!existing) return fail(res, 404, "Tyre brand not found");

    await prisma.tyreBrand.delete({ where: { id } });
    return res
      .status(200)
      .json({ success: true, message: "Tyre brand deleted successfully" });
  } catch (error: any) {
    console.error(error);
    if (error.code === "P2003")
      return fail(res, 400, "This brand has tyre items, so it can't be deleted");
    return fail(res, 500, "Failed to delete tyre brand");
  }
};