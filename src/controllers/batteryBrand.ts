import { Request, Response } from "express";
import prisma from "../lib/prisma.js";

// Create Battery Brand
export const createBatteryBrand = async (req: Request, res: Response) => {
  try {
    const brandName = req.body.brandName || req.body.name;

    if (!brandName || !brandName.trim()) {
      return res.status(400).json({
        success: false,
        message: "Brand name is required",
      });
    }

    const existingBrand = await prisma.batteryBrand.findFirst({
      where: {
        brandName: {
          equals: brandName.trim(),
          mode: "insensitive",
        },
      },
    });

    if (existingBrand) {
      return res.status(400).json({
        success: false,
        message: "Battery brand already exists",
      });
    }

    const brand = await prisma.batteryBrand.create({
      data: {
        brandName: brandName.trim(),
        status: req.body.status || "ACTIVE",
        image: req.file?.filename || null,
      },
    });

    return res.status(201).json({
      success: true,
      data: brand,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to create battery brand",
    });
  }
};

// Get All Battery Brands
export const getBatteryBrands = async (req: Request, res: Response) => {
  try {
    const brands = await prisma.batteryBrand.findMany({
      orderBy: { id: "desc" },
    });

    return res.status(200).json({
      success: true,
      data: brands,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch battery brands",
    });
  }
};

// Get Active Battery Brands (for dropdown)
export const getActiveBatteryBrands = async (req: Request, res: Response) => {
  try {
    const brands = await prisma.batteryBrand.findMany({
      where: { status: "ACTIVE" },
      orderBy: { id: "desc" },
    });

    return res.status(200).json({
      success: true,
      data: brands,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch active battery brands",
    });
  }
};

// Get Battery Brand by ID
export const getBatteryBrandById = async (req: Request, res: Response) => {
  try {
    const brand = await prisma.batteryBrand.findUnique({
      where: { id: Number(req.params.id) },
    });

    if (!brand) {
      return res.status(404).json({
        success: false,
        message: "Battery brand not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: brand,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch battery brand",
    });
  }
};

// Update Battery Brand
export const updateBatteryBrand = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    const existing = await prisma.batteryBrand.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Battery brand not found",
      });
    }

    const brandName = req.body.brandName || req.body.name;
    const updateData: {
      brandName: string;
      status: typeof existing.status;
      image?: string;
    } = {
      brandName: brandName ? brandName.trim() : existing.brandName,
      status: req.body.status || existing.status,
    };

    if (req.file) updateData.image = req.file.filename;

    const updated = await prisma.batteryBrand.update({
      where: { id },
      data: updateData,
    });

    return res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to update battery brand",
    });
  }
};

// Delete Battery Brand
export const deleteBatteryBrand = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    const existing = await prisma.batteryBrand.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Battery brand not found",
      });
    }

    await prisma.batteryBrand.delete({ where: { id } });

    return res.status(200).json({
      success: true,
      message: "Battery brand deleted successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete battery brand",
    });
  }
};
