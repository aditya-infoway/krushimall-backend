import { Response } from "express";
import prisma from "../../lib/prisma.js";
import { VendorAuthedRequest } from "../../middleware/verifyVendorAdminToken.js";
import { getVendorId, parseId, sendError } from "./utils.js";

export const createImplementCategory = async (
  req: VendorAuthedRequest,
  res: Response,
) => {
  try {
    const vendorId = getVendorId(req);
    const categoryName = String(
      req.body.categoryName || req.body.name || "",
    ).trim();
    if (!categoryName)
      return sendError(res, 400, "categoryName is required");

    const existing = await prisma.implementCategory.findFirst({
      where: { vendorId, categoryName },
    });
    if (existing)
      return sendError(res, 400, "Implement Category already exists");

    const category = await prisma.implementCategory.create({
      data: {
        vendorId,
        categoryName,
        status: req.body.status || "ACTIVE",
      },
    });
    return res.status(201).json({ success: true, data: category });
  } catch (e) {
    console.error("createImplementCategory:", e);
    return sendError(res, 500, "Failed to create implement category");
  }
};

export const getImplementCategories = async (
  req: VendorAuthedRequest,
  res: Response,
) => {
  try {
    const vendorId = getVendorId(req);
    const categories = await prisma.implementCategory.findMany({
      where: { vendorId },
      orderBy: { id: "desc" },
    });
    return res.status(200).json({ success: true, data: categories });
  } catch (e) {
    console.error("getImplementCategories:", e);
    return sendError(res, 500, "Failed to fetch implement categories");
  }
};

export const getActiveImplementCategories = async (
  req: VendorAuthedRequest,
  res: Response,
) => {
  try {
    const vendorId = getVendorId(req);
    const categories = await prisma.implementCategory.findMany({
      where: { vendorId, status: "ACTIVE" },
      orderBy: { categoryName: "asc" },
    });
    return res.status(200).json({ success: true, data: categories });
  } catch (e) {
    console.error("getActiveImplementCategories:", e);
    return sendError(res, 500, "Failed to fetch active implement categories");
  }
};

export const getImplementCategoryById = async (
  req: VendorAuthedRequest,
  res: Response,
) => {
  try {
    const vendorId = getVendorId(req);
    const id = parseId(req.params.id);
    if (!id) return sendError(res, 400, "Invalid id");

    const category = await prisma.implementCategory.findFirst({
      where: { id, vendorId },
    });
    if (!category) return sendError(res, 404, "Implement Category not found");
    return res.status(200).json({ success: true, data: category });
  } catch (e) {
    console.error("getImplementCategoryById:", e);
    return sendError(res, 500, "Failed to fetch implement category");
  }
};

export const updateImplementCategory = async (
  req: VendorAuthedRequest,
  res: Response,
) => {
  try {
    const vendorId = getVendorId(req);
    const id = parseId(req.params.id);
    if (!id) return sendError(res, 400, "Invalid id");

    const existing = await prisma.implementCategory.findFirst({
      where: { id, vendorId },
    });
    if (!existing) return sendError(res, 404, "Implement Category not found");

    const data: any = {};
    if (req.body.categoryName !== undefined || req.body.name !== undefined) {
      const name = String(
        req.body.categoryName ?? req.body.name ?? "",
      ).trim();
      if (!name) return sendError(res, 400, "categoryName cannot be empty");

      const dup = await prisma.implementCategory.findFirst({
        where: { vendorId, categoryName: name, NOT: { id } },
      });
      if (dup)
        return sendError(res, 400, "Implement Category already exists");
      data.categoryName = name;
    }
    if (req.body.status !== undefined) data.status = req.body.status;

    const category = await prisma.implementCategory.update({
      where: { id },
      data,
    });
    return res.status(200).json({ success: true, data: category });
  } catch (e) {
    console.error("updateImplementCategory:", e);
    return sendError(res, 500, "Failed to update implement category");
  }
};

export const deleteImplementCategory = async (
  req: VendorAuthedRequest,
  res: Response,
) => {
  try {
    const vendorId = getVendorId(req);
    const id = parseId(req.params.id);
    if (!id) return sendError(res, 400, "Invalid id");

    const existing = await prisma.implementCategory.findFirst({
      where: { id, vendorId },
    });
    if (!existing) return sendError(res, 404, "Implement Category not found");

    await prisma.implementCategory.delete({ where: { id } });
    return res
      .status(200)
      .json({ success: true, message: "Implement Category deleted" });
  } catch (e) {
    console.error("deleteImplementCategory:", e);
    return sendError(res, 500, "Failed to delete implement category");
  }
};