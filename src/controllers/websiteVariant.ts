import { Request, Response } from "express";
import prisma from "../lib/prisma.js";

export const createWebsiteVariant = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const role = user?.role?.toUpperCase();

    const createData: any = {
      ...req.body,

      currentStep: 1,
      status: "DRAFT",

      createdType: role,
      createdBy: user?.employeeName || user?.name,
      createdById: user?.id,
    };

    const files = req.files as {
      [fieldname: string]: Express.Multer.File[];
    };

    if (files) {
      Object.keys(files).forEach((fieldName) => {
        if (files[fieldName] && files[fieldName].length > 0) {
          createData[fieldName] = `/uploads/${files[fieldName][0].filename}`;
        }
      });
    }

    const websiteVariant = await prisma.websiteVariant.create({
      data: createData,
    });

    return res.status(201).json({
      success: true,
      data: websiteVariant,
      message: "Website Variant created successfully",
    });
  } catch (error) {
    console.error("Create Website Variant Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create Website Variant",
    });
  }
};

// export const getWebsiteVariants = async (req: Request, res: Response) => {
//   try {
//     const { status, isUpcoming, publicOnly, hideVendorAdmin } = req.query;

//     const where: any = {};

//     if (status) {
//       where.status = status;
//     }

//     if (isUpcoming !== undefined) {
//       where.isUpcoming = isUpcoming === "true";
//     }

//     // Public website: hide vendor admin templates
//     if (publicOnly === "true") {
//       where.vendorAdminId = null;
//     }

//     // Super admin list: hide vendor admin templates, vendor products stay visible
//     if (hideVendorAdmin === "true") {
//       where.vendorAdminId = null;
//     }

//     const variants = await prisma.websiteVariant.findMany({
//       where,
//       include: {
//         category: true,
//         brand: true,
//         model: true,
//         variant: true,
//         modelYear: true,
//       },
//       orderBy: {
//         id: "desc",
//       },
//     });

//     return res.status(200).json({
//       success: true,
//       data: variants,
//     });
//   } catch (error) {
//     console.error(error);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch Website Variants",
//     });
//   }
// };

// Admin panel: returns any variant (including vendor admin templates)

export const getWebsiteVariants = async (req: Request, res: Response) => {
  try {
    const { status, isUpcoming, publicOnly, hideVendorAdmin } = req.query;
    const statusFilter = status ? String(status) : undefined;
    const upcomingFilter =
      isUpcoming !== undefined ? isUpcoming === "true" : undefined;

    // ---- 1) PUBLIC WEBSITE: admin rows + approved vendor requests (merged) ----
    if (publicOnly === "true") {
      const adminWhere: any = { vendorAdminId: null };
      if (statusFilter) adminWhere.status = statusFilter;
      if (upcomingFilter !== undefined) adminWhere.isUpcoming = upcomingFilter;

      const vendorWhere: any = { isCompleted: true };
      if (statusFilter) vendorWhere.status = statusFilter;
      if (upcomingFilter !== undefined) vendorWhere.isUpcoming = upcomingFilter;

      const [admins, vendors] = await Promise.all([
        prisma.websiteVariant.findMany({
          where: adminWhere,
          include: { category: true, brand: true, model: true, variant: true, modelYear: true },
          orderBy: { id: "desc" },
        }),
        prisma.vendorWebsiteVariant.findMany({
          where: vendorWhere,
          include: {
            masterWebsiteVariant: {
              include: { category: true, brand: true, model: true, variant: true, modelYear: true },
            },
          },
          orderBy: { id: "desc" },
        }),
      ]);

      const adminCards = admins.map((r: any) => ({ ...r, source: "ADMIN" }));
      const vendorCards = vendors.map((r: any) => {
        const m = r.masterWebsiteVariant ?? {};
        const ov = (r.overrides && typeof r.overrides === "object") ? r.overrides : {};
        return {
          ...m,
          ...ov,
          id: r.id,
          requestId: r.id,
          productName: r.productName ?? ov.productName ?? m.productName ?? null,
          variantCode: r.variantCode ?? ov.variantCode ?? m.variantCode ?? null,
          frontView: ov.frontView ?? m.frontView ?? null,
          exShowroomPrice: r.exShowroomPrice ?? ov.exShowroomPrice ?? m.exShowroomPrice ?? null,
          onRoadPrice: r.onRoadPrice ?? ov.onRoadPrice ?? m.onRoadPrice ?? null,
          offerPrice: r.offerPrice ?? ov.offerPrice ?? m.offerPrice ?? null,
          horsePower: r.horsePower ?? ov.horsePower ?? m.horsePower ?? null,
          fuelType: r.fuelType ?? ov.fuelType ?? m.fuelType ?? null,
          state: r.state ?? ov.state ?? m.state ?? null,
          city: r.city ?? ov.city ?? m.city ?? null,
          isUpcoming: r.isUpcoming ?? m.isUpcoming ?? false,
          enquiryCount: r.enquiryCount ?? m.enquiryCount ?? 0,
          createdAt: r.createdAt,
          updatedAt: r.updatedAt,
          status: r.status,
          isCompleted: r.isCompleted,
          category: m.category ?? null,
          brand: m.brand ?? null,
          model: m.model ?? null,
          variant: m.variant ?? null,
          modelYear: m.modelYear ?? null,
          masterWebsiteVariantId: r.masterWebsiteVariantId,
          source: "VENDOR_REQUEST",
        };
      });

      const combined = [...adminCards, ...vendorCards].sort(
        (a: any, b: any) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );

      return res.status(200).json({ success: true, data: combined });
    }

    // ---- 2) SUPERADMIN (and anything else): admin rows only, no vendor requests ----
    const where: any = {};
    if (statusFilter) where.status = statusFilter;
    if (upcomingFilter !== undefined) where.isUpcoming = upcomingFilter;
    if (hideVendorAdmin === "true") where.vendorAdminId = null;

    const variants = await prisma.websiteVariant.findMany({
      where,
      include: { category: true, brand: true, model: true, variant: true, modelYear: true },
      orderBy: { id: "desc" },
    });

    return res.status(200).json({ success: true, data: variants });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to fetch Website Variants" });
  }
};

export const getWebsiteVariantByIdAdmin = async (
  req: Request,
  res: Response,
) => {
  try {
    const id = Number(req.params.id);

    const variant = await prisma.websiteVariant.findUnique({
      where: { id },
      include: {
        brand: true,
        category: true,
        model: true,
        variant: true,
        modelYear: true,
      },
    });

    if (!variant) {
      return res.status(404).json({
        success: false,
        message: "Website Variant not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: variant,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch Website Variant",
    });
  }
};



// export const getWebsiteVariantById = async (req: Request, res: Response) => {
//   try {
//     const id = Number(req.params.id);

//     // vendor admin ke templates public me nahi dikhenge
//     const current = await prisma.websiteVariant.findFirst({
//       where: {
//         id,
//         vendorAdminId: null,
//       },
//       include: {
//         brand: true,
//         category: true,
//         model: true,
//         variant: true,
//         modelYear: true,
//       },
//     });

//     if (!current) {
//       return res.status(404).json({
//         success: false,
//         message: "Website Variant not found",
//       });
//     }

//     // ===========================
//     // Similar Products
//     // Same Brand + Same Category
//     // ===========================

//     const similarProducts = await prisma.websiteVariant.findMany({
//       where: {
//         id: {
//           not: current.id,
//         },
//         status: "ACTIVE",
//         vendorAdminId: null,
//         categoryId: current.categoryId,
//         brandId: current.brandId,
//       },
//       include: {
//         brand: true,
//         model: true,
//       },
//       take: 4,
//     });

//     // Fill remaining from same category if less than 4

//     if (similarProducts.length < 4) {
//       const extraProducts = await prisma.websiteVariant.findMany({
//         where: {
//           id: {
//             notIn: [current.id, ...similarProducts.map((item) => item.id)],
//           },
//           status: "ACTIVE",
//           vendorAdminId: null,
//           categoryId: current.categoryId,
//         },
//         include: {
//           brand: true,
//           model: true,
//         },
//         take: 4 - similarProducts.length,
//       });

//       similarProducts.push(...extraProducts);
//     }

//     // ===========================
//     // Related Products
//     // Same Category
//     // ===========================

//     const relatedProducts = await prisma.websiteVariant.findMany({
//       where: {
//         id: {
//           not: current.id,
//         },
//         status: "ACTIVE",
//         vendorAdminId: null,
//         categoryId: current.categoryId,
//       },
//       include: {
//         brand: true,
//         model: true,
//       },
//       orderBy: {
//         createdAt: "desc",
//       },
//       take: 8,
//     });

//     return res.status(200).json({
//       success: true,
//       data: {
//         ...current,
//         similarProducts,
//         relatedProducts,
//       },
//     });
//   } catch (error) {
//     console.error(error);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch Website Variant",
//     });
//   }
// };

export const getWebsiteVariantById = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    // ---- 1) Try SuperAdmin/global WebsiteVariant first (unchanged behavior) ----
    const current = await prisma.websiteVariant.findFirst({
      where: { id, vendorAdminId: null },
      include: {
        brand: true,
        category: true,
        model: true,
        variant: true,
        modelYear: true,
      },
    });

    if (current) {
      const similarProducts = await prisma.websiteVariant.findMany({
        where: {
          id: { not: current.id },
          status: "ACTIVE",
          vendorAdminId: null,
          categoryId: current.categoryId,
          brandId: current.brandId,
        },
        include: { brand: true, model: true },
        take: 4,
      });

      if (similarProducts.length < 4) {
        const extraProducts = await prisma.websiteVariant.findMany({
          where: {
            id: { notIn: [current.id, ...similarProducts.map((i) => i.id)] },
            status: "ACTIVE",
            vendorAdminId: null,
            categoryId: current.categoryId,
          },
          include: { brand: true, model: true },
          take: 4 - similarProducts.length,
        });
        similarProducts.push(...extraProducts);
      }

      const relatedProducts = await prisma.websiteVariant.findMany({
        where: {
          id: { not: current.id },
          status: "ACTIVE",
          vendorAdminId: null,
          categoryId: current.categoryId,
        },
        include: { brand: true, model: true },
        orderBy: { createdAt: "desc" },
        take: 8,
      });

      return res.status(200).json({
        success: true,
        data: { ...current, source: "ADMIN", similarProducts, relatedProducts },
      });
    }

    // ---- 2) Fallback: approved VendorWebsiteVariant (merged with master) ----
    const row = await prisma.vendorWebsiteVariant.findFirst({
      where: { id, status: "ACTIVE", isCompleted: true },
      include: {
        vendor: { select: { id: true, name: true, email: true, number: true } },
        masterWebsiteVariant: {
          include: {
            category: true,
            brand: true,
            model: true,
            variant: true,
            modelYear: true,
          },
        },
      },
    });

    if (!row) {
      return res.status(404).json({ success: false, message: "Website Variant not found" });
    }

    const m: any = row.masterWebsiteVariant ?? {};
    const ov = (row.overrides && typeof row.overrides === "object") ? row.overrides : {};

    // merged record: master base, overrides on top, promoted columns win
    const merged: any = { ...m, ...ov, id: row.id, requestId: row.id,
      masterWebsiteVariantId: row.masterWebsiteVariantId,
      source: "VENDOR_REQUEST", vendor: row.vendor };

    for (const k of [
      "productName","variantCode","exShowroomPrice","onRoadPrice","offerPrice",
      "horsePower","fuelType","driveType","stockStatus","state","city",
    ]) {
      if ((row as any)[k] != null) merged[k] = (row as any)[k];
    }
    if (row.isUpcoming != null) merged.isUpcoming = row.isUpcoming;
    merged.enquiryCount = row.enquiryCount ?? m.enquiryCount ?? 0;

    // similar + related from OTHER active vendor requests in the same category
    const similarProducts = await prisma.vendorWebsiteVariant.findMany({
      where: {
        id: { not: row.id },
        status: "ACTIVE",
        isCompleted: true,
        masterWebsiteVariant: {
          categoryId: m.categoryId ?? undefined,
          brandId: m.brandId ?? undefined,
        },
      },
      include: {
        masterWebsiteVariant: { include: { brand: true, model: true } },
      },
      take: 4,
    });

    const relatedProducts = await prisma.vendorWebsiteVariant.findMany({
      where: {
        id: { not: row.id },
        status: "ACTIVE",
        isCompleted: true,
        masterWebsiteVariant: { categoryId: m.categoryId ?? undefined },
      },
      include: {
        masterWebsiteVariant: { include: { brand: true, model: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 8,
    });

    const shapeSimilar = (list: any[]) =>
      list.map((r) => {
        const mm = r.masterWebsiteVariant ?? {};
        const oo = (r.overrides && typeof r.overrides === "object") ? r.overrides : {};
        return {
          id: r.id,
          productName: r.productName ?? oo.productName ?? mm.productName,
          frontView: oo.frontView ?? mm.frontView ?? null,
          exShowroomPrice: r.exShowroomPrice ?? oo.exShowroomPrice ?? mm.exShowroomPrice ?? null,
          brand: mm.brand ?? null,
          model: mm.model ?? null,
          source: "VENDOR_REQUEST",
        };
      });

    return res.status(200).json({
      success: true,
      data: {
        ...merged,
        similarProducts: shapeSimilar(similarProducts),
        relatedProducts: shapeSimilar(relatedProducts),
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch Website Variant",
    });
  }
};



export const updateWebsiteVariant = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    const existing = await prisma.websiteVariant.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Website Variant not found",
      });
    }

    const updateData: any = {
      ...req.body,
    };

    // Uploaded Files
    const files = req.files as {
      [fieldname: string]: Express.Multer.File[];
    };

    if (files) {
      Object.keys(files).forEach((fieldName) => {
        if (files[fieldName] && files[fieldName].length > 0) {
          updateData[fieldName] = `/uploads/${files[fieldName][0].filename}`;
        }
      });
    }

    const websiteVariant = await prisma.websiteVariant.update({
      where: {
        id,
      },
      data: updateData,
    });

    return res.status(200).json({
      success: true,
      data: websiteVariant,
      message: "Website Variant updated successfully",
    });
  } catch (error) {
    console.error("Update Website Variant Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update Website Variant",
    });
  }
};

export const saveStep = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    const updateData: any = {
      ...req.body,
    };

    const files = req.files as {
      [fieldname: string]: Express.Multer.File[];
    };

    if (files) {
      Object.keys(files).forEach((fieldName) => {
        if (files[fieldName] && files[fieldName].length > 0) {
          updateData[fieldName] = `/uploads/${files[fieldName][0].filename}`;
        }
      });
    }

    const websiteVariant = await prisma.websiteVariant.update({
      where: { id },
      data: updateData,
    });

    return res.status(200).json({
      success: true,
      data: websiteVariant,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to save step",
    });
  }
};

export const submitWebsiteVariant = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    const websiteVariant = await prisma.websiteVariant.update({
      where: { id },
      data: {
        agreed: true,
        isCompleted: true,
        status: "PENDING_REVIEW",
      },
    });

    return res.status(200).json({
      success: true,
      data: websiteVariant,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to submit Website Variant",
    });
  }
};

export const deleteWebsiteVariant = async (req: Request, res: Response) => {
  try {
    await prisma.websiteVariant.delete({
      where: {
        id: Number(req.params.id),
      },
    });

    return res.status(200).json({
      success: true,
      message: "Website Variant deleted successfully",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete Website Variant",
    });
  }
};
export const toggleWebsiteVariantStatus = async (
  req: Request,
  res: Response,
) => {
  try {
    const id = Number(req.params.id);

    const existing = await prisma.websiteVariant.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Website Variant not found",
      });
    }

    const newStatus = existing.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

    const updated = await prisma.websiteVariant.update({
      where: { id },
      data: {
        status: newStatus,
      },
    });

    return res.status(200).json({
      success: true,
      message: `Status changed to ${newStatus}`,
      data: updated,
    });
  } catch (error) {
    console.error("Toggle Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update status",
    });
  }
};

// ---- SuperAdmin card select (same as before) ----
const adminCardSelect = {
  id: true,
  productName: true,
  frontView: true,
  exShowroomPrice: true,
  horsePower: true,
  fuelType: true,
  state: true,
  city: true,
  enquiryCount: true,
  createdAt: true,
  isUpcoming: true,
  brand: { select: { brandName: true } },
  model: { select: { modelName: true } },
};

// ---- Vendor request card select ----
const vendorCardSelect = {
  id: true,
  productName: true,
  exShowroomPrice: true,
  horsePower: true,
  fuelType: true,
  state: true,
  city: true,
  isUpcoming: true,
  enquiryCount: true,
  createdAt: true,
  isCompleted: true,
  status: true,
  overrides: true,
  masterWebsiteVariantId: true,
  masterWebsiteVariant: {
    select: {
      id: true,
      productName: true,
      frontView: true,
      exShowroomPrice: true,
      horsePower: true,
      fuelType: true,
      state: true,
      city: true,
      enquiryCount: true,
      createdAt: true,
      brand: { select: { brandName: true } },
      model: { select: { modelName: true } },
    },
  },
};

// SuperAdmin row → card (unchanged shape from before)
const toAdminCard = (r: any) => ({
  id: r.id,
  productName: r.productName,
  frontView: r.frontView,
  exShowroomPrice: r.exShowroomPrice,
  horsePower: r.horsePower,
  fuelType: r.fuelType,
  createdAt: r.createdAt,
  state: r.state,
  city: r.city,
  enquiryCount: r.enquiryCount ?? 0,
  brand: r.brand ?? null,
  model: r.model ?? null,
  source: "ADMIN",
});

// Vendor request row → card (merge master + overrides + promoted)
const toVendorCard = (r: any) => {
  const m = r.masterWebsiteVariant ?? {};
  const ov = r.overrides && typeof r.overrides === "object" ? r.overrides : {};
  return {
    id: r.id,
    productName: r.productName ?? ov.productName ?? m.productName ?? null,
    frontView: ov.frontView ?? m.frontView ?? null,
    exShowroomPrice:
      r.exShowroomPrice ?? ov.exShowroomPrice ?? m.exShowroomPrice ?? null,
    horsePower: r.horsePower ?? ov.horsePower ?? m.horsePower ?? null,
    fuelType: r.fuelType ?? ov.fuelType ?? m.fuelType ?? null,
    createdAt: r.createdAt,
    state: r.state ?? ov.state ?? m.state ?? null,
    city: r.city ?? ov.city ?? m.city ?? null,
    enquiryCount: r.enquiryCount ?? m.enquiryCount ?? 0,
    brand: m.brand ?? null,
    model: m.model ?? null,
    source: "VENDOR_REQUEST",
  };
};

// shared: fetch both sources and merge
const fetchCards = async (opts: {
  isUpcoming?: boolean;
  sortByEnquiry?: boolean;
}) => {
  const upcoming = opts.isUpcoming ?? false;

  const adminWhere: any = {
    status: "ACTIVE",
    vendorAdminId: null, // SuperAdmin's own global rows (unchanged behavior)
    isUpcoming: upcoming,
    AND: [
      { frontView: { not: null } },
      { frontView: { not: "" } },
      { productName: { not: null } },
      { productName: { not: "" } },
    ],
  };

  const vendorWhere: any = {
    status: "ACTIVE", // VendorAdmin toggled it on = approved
    isCompleted: true,
    isUpcoming: upcoming,
    masterWebsiteVariant: {
      AND: [
        { frontView: { not: null } },
        { frontView: { not: "" } },
        { productName: { not: null } },
        { productName: { not: "" } },
      ],
    },
  };

  const adminOrder = opts.sortByEnquiry
    ? [{ enquiryCount: "desc" as const }, { createdAt: "desc" as const }]
    : [{ createdAt: "desc" as const }];
  const vendorOrder = opts.sortByEnquiry
    ? [{ enquiryCount: "desc" as const }, { createdAt: "desc" as const }]
    : [{ createdAt: "desc" as const }];

  const [admins, vendors] = await Promise.all([
    prisma.websiteVariant.findMany({
      where: adminWhere,
      select: adminCardSelect,
      orderBy: adminOrder,
      take: 8,
    }),
    prisma.vendorWebsiteVariant.findMany({
      where: vendorWhere,
      select: vendorCardSelect,
      orderBy: vendorOrder,
      take: 8,
    }),
  ]);

  const cards: any[] = [
    ...admins.map(toAdminCard),
    ...vendors.map(toVendorCard),
  ];

  cards.sort((a, b) => {
    if (opts.sortByEnquiry) {
      const d = (b.enquiryCount ?? 0) - (a.enquiryCount ?? 0);
      if (d !== 0) return d;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return cards.slice(0, 8);
};

export const getLatestWebsiteVariants = async (req: Request, res: Response) => {
  try {
    return res.json({
      success: true,
      data: await fetchCards({ isUpcoming: false, sortByEnquiry: false }),
    });
  } catch (e) {
    console.error(e);
    return res
      .status(500)
      .json({ success: false, message: "Failed to fetch latest tractors" });
  }
};

export const getPopularWebsiteVariants = async (
  req: Request,
  res: Response,
) => {
  try {
    return res.json({
      success: true,
      data: await fetchCards({ isUpcoming: false, sortByEnquiry: true }),
    });
  } catch (e) {
    console.error(e);
    return res
      .status(500)
      .json({ success: false, message: "Failed to fetch popular tractors" });
  }
};

export const getUpcomingWebsiteVariants = async (
  req: Request,
  res: Response,
) => {
  try {
    return res.json({
      success: true,
      data: await fetchCards({ isUpcoming: true, sortByEnquiry: false }),
    });
  } catch (e) {
    console.error(e);
    return res
      .status(500)
      .json({ success: false, message: "Failed to fetch upcoming tractors" });
  }
};

// export const getLatestWebsiteVariants = async (req: Request, res: Response) => {
//   try {
//     const variants = await prisma.websiteVariant.findMany({
//       where: {
//         status: "ACTIVE",
//           vendorAdminId: null,
//           isUpcoming: false,
//         AND: [
//           { frontView: { not: null } },
//           { frontView: { not: "" } },
//           { productName: { not: null } },
//           { productName: { not: "" } },
//         ],
//       },
//       select: {
//         id: true,
//         productName: true,
//         frontView: true,
//         exShowroomPrice: true,
//         horsePower: true,
//         fuelType: true,
//         createdAt: true,
//         state: true,
//         city: true,
//         brand: { select: { brandName: true } },
//         model: { select: { modelName: true } },
//       },
//       orderBy: {
//         createdAt: "desc",
//       },
//       take: 8,
//     });

//     return res.status(200).json({
//       success: true,
//       data: variants,
//     });
//   } catch (error) {
//     console.error(error);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch latest tractors",
//     });
//   }
// };

// export const getPopularWebsiteVariants = async (
//   req: Request,
//   res: Response,
// ) => {
//   try {
//     const variants = await prisma.websiteVariant.findMany({
//       where: {
//         status: "ACTIVE",
//           vendorAdminId: null,
//           isUpcoming: false,
//         AND: [
//           { frontView: { not: null } },
//           { frontView: { not: "" } },
//           { productName: { not: null } },
//           { productName: { not: "" } },
//         ],
//       },

//       select: {
//         id: true,
//         productName: true,
//         frontView: true,
//         exShowroomPrice: true,
//         horsePower: true,
//         fuelType: true,
//         createdAt: true,
//         state: true,
//         city: true,
//         enquiryCount: true,

//         brand: {
//           select: {
//             brandName: true,
//           },
//         },

//         model: {
//           select: {
//             modelName: true,
//           },
//         },
//       },

//       orderBy: [
//         {
//           enquiryCount: "desc",
//         },
//         {
//           createdAt: "desc",
//         },
//       ],

//       take: 8,
//     });

//     return res.status(200).json({
//       success: true,
//       data: variants,
//     });
//   } catch (error) {
//     console.error(error);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch popular tractors",
//     });
//   }
// };
// export const getUpcomingWebsiteVariants = async (
//   req: Request,
//   res: Response,
// ) => {
//   try {
//     const variants = await prisma.websiteVariant.findMany({
//       where: {
//         status: "ACTIVE",
//           vendorAdminId: null,
//         isUpcoming: true,
//         AND: [
//           { frontView: { not: null } },
//           { frontView: { not: "" } },
//           { productName: { not: null } },
//           { productName: { not: "" } },
//         ],
//       },
//       select: {
//         id: true,
//         productName: true,
//         frontView: true,
//         exShowroomPrice: true,
//         horsePower: true,
//         fuelType: true,
//         state: true,
//         city: true,
//         brand: {
//           select: {
//             brandName: true,
//           },
//         },
//         model: {
//           select: {
//             modelName: true,
//           },
//         },
//       },
//       orderBy: {
//         createdAt: "desc",
//       },
//       take: 8,
//     });

//     return res.status(200).json({
//       success: true,
//       data: variants,
//     });
//   } catch (error) {
//     console.error(error);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch upcoming tractors",
//     });
//   }
// };
// ============================================================
// FIELD TYPE SETS
// ============================================================
type FieldType =
  | "string"
  | "slug"
  | "upper"
  | "yesno"
  | "int"
  | "float"
  | "bool"
  | "date"
  | "array";

type FieldConfig = { type: FieldType; aliases?: string[] };

// "Ex-Showroom Price" -> "exshowroomprice"
const norm = (s: unknown) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const isEmpty = (v: unknown) => {
  const s = String(v ?? "").trim();
  return s === "" || /^(not specified|n\/?a|na|none|null|-+)$/i.test(s);
};

// slug  = lowercase + spaces -> "_"
// yesno = "Yes"/"No" -> "yes"/"no"
const FIELD_MAP: Record<string, FieldConfig> = {
  // ---------- Basic Info ----------
  variantCode: { type: "string", aliases: ["Variant Code"] },
  productName: {
    type: "string",
    aliases: ["Product Name", "Website Display Product Name"],
  },
  productCode: { type: "string", aliases: ["Product Code"] },
  skuCode: { type: "string", aliases: ["SKU Code", "SKU"] },
  launchYear: { type: "date", aliases: ["Launch Year", "Launch Date"] },
  country: { type: "string", aliases: ["Country"] },
  tractorStatus: { type: "slug", aliases: ["Tractor Status"] },
  driveType: { type: "slug", aliases: ["Drive Type"] },
  shortDescription: { type: "string", aliases: ["Short Description"] },
  highlight1: { type: "string", aliases: ["Highlight 1"] },
  highlight2: { type: "string", aliases: ["Highlight 2"] },
  highlight3: { type: "string", aliases: ["Highlight 3"] },
  highlight4: { type: "string", aliases: ["Highlight 4"] },
  highlight5: { type: "string", aliases: ["Highlight 5"] },
  redColor: { type: "bool", aliases: ["Red"] },
  blueColor: { type: "bool", aliases: ["Blue"] },
  greenColor: { type: "bool", aliases: ["Green"] },
  orangeColor: { type: "bool", aliases: ["Orange"] },
  blackColor: { type: "bool", aliases: ["Black"] },
  whiteColor: { type: "bool", aliases: ["White"] },
  customColor: { type: "bool", aliases: ["Custom Color"] },
  customColorName: { type: "string", aliases: ["Custom Color Name"] },
  customColorCode: { type: "string", aliases: ["Custom Color Code"] },
  availableStates: { type: "array", aliases: ["Available States"] },
  availableDistricts: { type: "array", aliases: ["Available Districts"] },
  availableDealers: { type: "array", aliases: ["Available Dealers"] },
  stockStatus: { type: "slug", aliases: ["Stock Status"] },
  seoTitle: { type: "string", aliases: ["SEO Title"] },
  seoUrl: { type: "string", aliases: ["SEO URL"] },
  metaDescription: { type: "string", aliases: ["Meta Description"] },
  keywords: { type: "string", aliases: ["Keywords"] },
  isUpcoming: { type: "bool", aliases: ["Upcoming", "Is Upcoming"] },

  // ---------- Engine ----------
  engineType: { type: "slug", aliases: ["Engine Type"] },
  fuelType: { type: "slug", aliases: ["Fuel Type"] },
  horsePower: { type: "int", aliases: ["Horse Power", "HP", "Engine HP"] },
  numberOfCylinders: {
    type: "string",
    aliases: ["Number of Cylinders", "Cylinders"],
  },
  cubicCapacity: { type: "int", aliases: ["Cubic Capacity", "CC"] },
  ratedRpm: { type: "int", aliases: ["Rated RPM"] },
  aspiratedType: { type: "slug", aliases: ["Aspirated Type"] },
  emissionNorms: { type: "slug", aliases: ["Emission Norms"] },
  coolingSystem: { type: "slug", aliases: ["Cooling System"] },
  airFilterType: { type: "slug", aliases: ["Air Filter Type", "Air Filter"] },
  maximumTorque: { type: "float", aliases: ["Maximum Torque", "Max Torque"] },
  torqueRpm: { type: "float", aliases: ["Torque RPM"] },
  torqueBackup: { type: "float", aliases: ["Torque Backup"] },
  engineCondition: { type: "slug", aliases: ["Engine Condition"] },

  // ---------- Transmission ----------
  clutchType: { type: "slug", aliases: ["Clutch Type", "Clutch"] },
  forwardGears: { type: "int", aliases: ["Forward Gears"] },
  reverseGears: { type: "int", aliases: ["Reverse Gears"] },
  gearType: { type: "slug", aliases: ["Gear Type"] },
  transmissionType: { type: "slug", aliases: ["Transmission Type"] },
  ptoHp: { type: "int", aliases: ["PTO HP"] },
  ptoRpm: { type: "int", aliases: ["PTO RPM"] },
  ptoType: { type: "slug", aliases: ["PTO Type"] },
  ptoPosition: { type: "slug", aliases: ["PTO Position"] },
  creeperGears: { type: "bool", aliases: ["Creeper Gears"] },
  shuttleShift: { type: "bool", aliases: ["Shuttle Shift"] },
  sideShiftGear: { type: "bool", aliases: ["Side Shift Gear"] },
  powerShuttle: { type: "bool", aliases: ["Power Shuttle"] },
  hiLoGears: { type: "bool", aliases: ["Hi Lo Gears", "Hi-Lo Gears"] },
  multiSpeedPto: { type: "bool", aliases: ["Multi Speed PTO"] },
  reversePto: { type: "bool", aliases: ["Reverse PTO"] },
  superReducer: { type: "bool", aliases: ["Super Reducer"] },

  // ---------- Hydraulic ----------
  liftingCapacity: { type: "int", aliases: ["Lifting Capacity"] },
  liftingCapacityAt610mm: {
    type: "int",
    aliases: ["Lifting Capacity At 610mm", "Lifting Capacity 610mm"],
  },
  hydraulicType: { type: "slug", aliases: ["Hydraulic Type"] },
  addc: { type: "bool", aliases: ["ADDC"] },
  positionControl: { type: "bool", aliases: ["Position Control"] },
  draftControl: { type: "bool", aliases: ["Draft Control"] },
  controlType: { type: "slug", aliases: ["Control Type"] },
  remoteValveType: { type: "slug", aliases: ["Remote Valve Type"] },
  numberOfRemoteValves: {
    type: "string",
    aliases: ["Number of Remote Valves", "Remote Valves"],
  },
  threePointLinkage: {
    type: "slug",
    aliases: ["Three Point Linkage", "3 Point Linkage"],
  },
  linkageCategory: { type: "slug", aliases: ["Linkage Category"] },
  topLink: { type: "slug", aliases: ["Top Link"] },
  draftSensitivity: { type: "slug", aliases: ["Draft Sensitivity"] },
  externalHydraulicCylinder: {
    type: "bool",
    aliases: ["External Hydraulic Cylinder"],
  },
  selfLevelling: { type: "bool", aliases: ["Self Levelling", "Self Leveling"] },
  quickHitch: { type: "bool", aliases: ["Quick Hitch"] },
  downPositionControl: { type: "bool", aliases: ["Down Position Control"] },
  loadSensing: { type: "bool", aliases: ["Load Sensing"] },
  flowControl: { type: "bool", aliases: ["Flow Control"] },
  returnToDepth: { type: "bool", aliases: ["Return To Depth"] },
  transportLock: { type: "bool", aliases: ["Transport Lock"] },

  // ---------- Pricing ----------
  exShowroomPrice: {
    type: "float",
    aliases: ["Ex-Showroom Price", "Ex Showroom Price"],
  },
  onRoadPrice: { type: "float", aliases: ["On-Road Price", "On Road Price"] },
  currency: { type: "upper", aliases: ["Currency"] },
  gst: { type: "float", aliases: ["GST (%)", "GST"] },
  tcsApplicable: { type: "yesno", aliases: ["TCS Applicable"] },
  tcsPercentage: { type: "float", aliases: ["TCS (%)", "TCS"] },
  financeAvailable: { type: "yesno", aliases: ["Finance Available"] },
  emiAvailable: { type: "yesno", aliases: ["EMI Available"] },
  downPayment: { type: "float", aliases: ["Down Payment"] },
  offerPrice: { type: "float", aliases: ["Offer Price"] },
  negotiable: { type: "yesno", aliases: ["Negotiable"] },
  exchangeOffer: { type: "yesno", aliases: ["Exchange Offer"] },

  // ---------- Location ----------
  state: { type: "string", aliases: ["State"] },
  district: { type: "string", aliases: ["District"] },
  taluka: { type: "string", aliases: ["Taluka"] },
  city: { type: "string", aliases: ["City"] },
  pincode: { type: "string", aliases: ["Pincode", "Pin Code"] },
  landmark: { type: "string", aliases: ["Landmark"] },
  fullAddress: { type: "string", aliases: ["Full Address", "Address"] },
  searchLocation: { type: "string", aliases: ["Search Location"] },
  latitude: { type: "float", aliases: ["Latitude", "Lat"] },
  longitude: { type: "float", aliases: ["Longitude", "Lng", "Long"] },
};

const NAME_COLUMNS: Record<string, string[]> = {
  category: ["category", "categoryname"],
  brand: ["brand", "brandname"],
  model: ["model", "modelname"],
  modelYear: ["modelyear"],
  variant: ["variant", "variantname"],
};
const NAME_HEADER_SET = new Set(Object.values(NAME_COLUMNS).flat());

const ID_COLUMNS: Record<string, string> = {
  categoryid: "categoryId",
  brandid: "brandId",
  modelid: "modelId",
  modelyearid: "modelYearId",
  variantid: "variantId",
};

const HEADER_LOOKUP: Record<string, string> = {};
Object.entries(FIELD_MAP).forEach(([field, cfg]) => {
  HEADER_LOOKUP[norm(field)] = field;
  (cfg.aliases || []).forEach((a) => {
    HEADER_LOOKUP[norm(a)] = field;
  });
});

const convertValue = (value: unknown, type: FieldType): any => {
  switch (type) {
    case "int": {
      const n = parseInt(String(value).replace(/,/g, ""), 10);
      if (Number.isNaN(n)) throw new Error(`"${value}" is not a valid number`);
      return n;
    }
    case "float": {
      const n = parseFloat(String(value).replace(/,/g, ""));
      if (Number.isNaN(n)) throw new Error(`"${value}" is not a valid number`);
      return n;
    }
    case "bool":
      return ["yes", "y", "true", "1"].includes(
        String(value).trim().toLowerCase(),
      );
    case "yesno": {
      const v = String(value).trim().toLowerCase();
      if (["yes", "y", "true", "1"].includes(v)) return "yes";
      if (["no", "n", "false", "0"].includes(v)) return "no";
      throw new Error(`"${value}" must be Yes or No`);
    }
    case "slug":
      return String(value)
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");
    case "upper":
      return String(value).trim().toUpperCase();
    case "date": {
      const raw = String(value).trim();
      let d: Date;
      if (typeof value === "number") {
        d =
          value >= 1900 && value <= 2100
            ? new Date(Date.UTC(value, 0, 1))
            : new Date(Math.round((value - 25569) * 86400 * 1000));
      } else if (/^\d{4}$/.test(raw)) {
        d = new Date(Date.UTC(Number(raw), 0, 1));
      } else {
        d = new Date(raw);
      }
      if (Number.isNaN(d.getTime()))
        throw new Error(`"${value}" is not a valid date`);
      return d.toISOString();
    }
    case "array":
      return String(value)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    default:
      return String(value).trim();
  }
};

const resolveByName = (
  pool: any[],
  field: string,
  value: string,
  label: string,
) => {
  const found = pool.find((x) => norm(x[field]) === norm(value));
  if (!found) {
    const available = pool
      .slice(0, 15)
      .map((x) => x[field])
      .join(", ");
    throw new Error(
      `${label} "${value}" not found. Available: ${available || "none"}${
        pool.length > 15 ? ", ..." : ""
      }`,
    );
  }
  return found;
};

// ============================================================
// IMPORT (Super Admin) — vendorAdminId / vendorAuth REMOVED
// ============================================================
export const importWebsiteVariants = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "Authentication required" });
    }

    const rows = req.body?.rows;
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No data found in the Excel file",
      });
    }
    if (rows.length > 1000) {
      return res.status(400).json({
        success: false,
        message: "You can import a maximum of 1000 rows at a time",
      });
    }

    const [categories, brands, models, modelYears, variants]: any[][] =
      await Promise.all([
        prisma.category.findMany(),
        prisma.brand.findMany(),
        prisma.model.findMany(),
        prisma.modelYear.findMany(),
        prisma.variant.findMany(),
      ]);

    const ignoredColumns = new Set<string>();
    const errors: { row: number; message: string }[] = [];
    let created = 0;

    const makeKey = (x: any) =>
      [norm(x.productName), norm(x.productCode)].join("|");

    // Super admin: global duplicate check
    const existing = await prisma.websiteVariant.findMany({
      where: { vendorAdminId: null },
      select: { productName: true, productCode: true },
    });
    const seenKeys = new Set(existing.map(makeKey));

    for (let i = 0; i < rows.length; i++) {
      const rowNo = i + 2;
      try {
        const data: Record<string, any> = {};
        const names: Record<string, string> = {};

        for (const [header, value] of Object.entries(rows[i] || {})) {
          const key = norm(header);

          if (NAME_HEADER_SET.has(key)) {
            if (!isEmpty(value)) {
              const slot = Object.keys(NAME_COLUMNS).find((k) =>
                NAME_COLUMNS[k].includes(key),
              );
              if (slot) names[slot] = String(value).trim();
            }
            continue;
          }

          if (ID_COLUMNS[key]) {
            if (!isEmpty(value))
              data[ID_COLUMNS[key]] = convertValue(value, "int");
            continue;
          }

          const field = HEADER_LOOKUP[key];
          if (!field) {
            ignoredColumns.add(header);
            continue;
          }
          if (isEmpty(value)) continue;
          data[field] = convertValue(value, FIELD_MAP[field].type);
        }

        // Required checks
        if (!data.productName) throw new Error("Product Name is required");
        if (!data.categoryId && !names.category)
          throw new Error("Category is required");
        if (!data.brandId && !names.brand) throw new Error("Brand is required");
        if (!data.modelId && !names.model) throw new Error("Model is required");
        if (!data.modelYearId && !names.modelYear)
          throw new Error("Model Year is required");
        if (!data.variantId && !names.variant)
          throw new Error("Variant is required");

        // Resolve names → IDs
        if (names.category && !data.categoryId) {
          data.categoryId = resolveByName(
            categories,
            "categoryName",
            names.category,
            "Category",
          ).id;
        }
        if (names.brand && !data.brandId) {
          const pool = brands.filter(
            (x) => !data.categoryId || x.categoryId === data.categoryId,
          );
          data.brandId = resolveByName(
            pool,
            "brandName",
            names.brand,
            "Brand",
          ).id;
        }
        if (names.model && !data.modelId) {
          const pool = models.filter(
            (x) => !data.brandId || x.brandId === data.brandId,
          );
          data.modelId = resolveByName(
            pool,
            "modelName",
            names.model,
            "Model",
          ).id;
        }
        if (names.modelYear && !data.modelYearId) {
          const pool = modelYears.filter(
            (x) => !data.modelId || x.modelId === data.modelId,
          );
          data.modelYearId = resolveByName(
            pool,
            "modelYear",
            names.modelYear,
            "Model Year",
          ).id;
        }
        if (names.variant && !data.variantId) {
          const pool = variants.filter(
            (x) => !data.modelYearId || x.modelYearId === data.modelYearId,
          );
          const v = resolveByName(
            pool,
            "variantName",
            names.variant,
            "Variant",
          );
          data.variantId = v.id;
          if (!data.variantCode && v.variantCode)
            data.variantCode = v.variantCode;
        }

        if (seenKeys.has(makeKey(data))) {
          throw new Error(
            `Product "${data.productName}"${
              data.productCode ? ` (${data.productCode})` : ""
            } already exists (duplicate)`,
          );
        }

        const LAST_STEP = 5;
        await prisma.websiteVariant.create({
          data: {
            ...data,
            vendorAdminId: null, // Super Admin → global
            createdById: user.id,
            createdBy: user.employeeName || user.name,
            createdType: "ADMIN",
            entryMode: "MANUAL",
            isCompleted: true,
            status: "ACTIVE",
            currentStep: LAST_STEP,
          } as any,
        });
        seenKeys.add(makeKey(data));
        created++;
      } catch (err: any) {
        errors.push({
          row: rowNo,
          message: err?.message || "Failed to save row",
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: `${created} products imported, ${errors.length} failed`,
      data: {
        created,
        failed: errors.length,
        errors,
        ignoredColumns: [...ignoredColumns],
      },
    });
  } catch (error) {
    console.error("SuperAdmin Import Website Variants:", error);
    return res.status(500).json({ success: false, message: "Import failed" });
  }
};

// Template dropdowns
export const getImportOptions = async (_req: Request, res: Response) => {
  try {
    const [categories, brands, models, modelYears, variants]: any[][] =
      await Promise.all([
        prisma.category.findMany(),
        prisma.brand.findMany(),
        prisma.model.findMany(),
        prisma.modelYear.findMany(),
        prisma.variant.findMany(),
      ]);

    const catById = new Map(categories.map((x) => [x.id, x.categoryName]));
    const brandById = new Map(brands.map((x) => [x.id, x.brandName]));
    const modelById = new Map(models.map((x) => [x.id, x.modelName]));
    const yearById = new Map(
      modelYears.map((x) => [x.id, String(x.modelYear)]),
    );

    const pairs = (
      list: any[],
      parentMap: Map<any, string>,
      parentKey: string,
      childKey: string,
    ) =>
      list
        .filter((x) => parentMap.has(x[parentKey]) && x[childKey] != null)
        .map((x) => [
          parentMap.get(x[parentKey]) as string,
          String(x[childKey]),
        ]);

    return res.status(200).json({
      success: true,
      data: {
        categories: categories.map((x) => x.categoryName),
        brands: pairs(brands, catById, "categoryId", "brandName"),
        models: pairs(models, brandById, "brandId", "modelName"),
        modelYears: pairs(modelYears, modelById, "modelId", "modelYear"),
        variants: pairs(variants, yearById, "modelYearId", "variantName"),
      },
    });
  } catch (error) {
    console.error("Import options:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to load options" });
  }
};
