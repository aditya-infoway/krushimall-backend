import { Request, Response } from "express";
import prisma from "../lib/prisma.js";

// Create Tyre Brand
export const createTyreBrand = async (req: Request, res: Response) => {
  try {
    const brandName = req.body.brandName || req.body.name;

    if (!brandName || !brandName.trim()) {
      return res.status(400).json({
        success: false,
        message: "Brand name is required",
      });
    }

    const existingBrand = await prisma.tyreBrand.findFirst({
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
        message: "Tyre brand already exists",
      });
    }

    const brand = await prisma.tyreBrand.create({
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
      message: "Failed to create tyre brand",
    });
  }
};

// Get All Tyre Brands
export const getTyreBrands = async (req: Request, res: Response) => {
  try {
    const brands = await prisma.tyreBrand.findMany({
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
      message: "Failed to fetch tyre brands",
    });
  }
};

// Get Active Tyre Brands (for dropdown)
export const getActiveTyreBrands = async (req: Request, res: Response) => {
  try {
    const brands = await prisma.tyreBrand.findMany({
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
      message: "Failed to fetch active tyre brands",
    });
  }
};

// Get Tyre Brand by ID
export const getTyreBrandById = async (req: Request, res: Response) => {
  try {
    const brand = await prisma.tyreBrand.findUnique({
      where: { id: Number(req.params.id) },
    });

    if (!brand) {
      return res.status(404).json({
        success: false,
        message: "Tyre brand not found",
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
      message: "Failed to fetch tyre brand",
    });
  }
};

// Update Tyre Brand
export const updateTyreBrand = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    const existing = await prisma.tyreBrand.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Tyre brand not found",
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

    const updated = await prisma.tyreBrand.update({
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
      message: "Failed to update tyre brand",
    });
  }
};

// Delete Tyre Brand
export const deleteTyreBrand = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    const existing = await prisma.tyreBrand.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Tyre brand not found",
      });
    }

    await prisma.tyreBrand.delete({ where: { id } });

    return res.status(200).json({
      success: true,
      message: "Tyre brand deleted successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete tyre brand",
    });
  }
};
