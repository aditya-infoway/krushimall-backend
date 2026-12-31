// src/controllers/web/review.ts
import prisma from "../../lib/prisma.js";
const ALLOWED_TYPES = ["TRACTOR", "PRODUCT", "EQUIPMENT"];
const parseProductType = (value) => {
    const t = String(value).toUpperCase();
    return ALLOWED_TYPES.includes(t)
        ? t
        : null;
};
// ---------- GET /api/reviews/:productType/:productId?page=1&limit=10 ----------
// PUBLIC — guest bhi reviews dekh sakta hai
export const getReviews = async (req, res) => {
    try {
        const productType = parseProductType(req.params.productType);
        const productId = Number(req.params.productId);
        if (!productType || !Number.isInteger(productId) || productId <= 0) {
            return res
                .status(400)
                .json({ success: false, message: "Invalid product type or id" });
        }
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
        // TEMP: return all reviews regardless of productType/productId
        const where = {}; // later restore: { productType, productId }
        const [reviews, agg, grouped] = await Promise.all([
            prisma.webReview.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * limit,
                take: limit,
                select: {
                    id: true,
                    userName: true,
                    rating: true,
                    comment: true,
                    createdAt: true,
                },
            }),
            prisma.webReview.aggregate({
                where,
                _avg: { rating: true },
                _count: { _all: true },
            }),
            prisma.webReview.groupBy({
                by: ["rating"],
                where,
                _count: { _all: true },
            }),
        ]);
        const totalReviews = agg._count._all;
        const distribution = {
            1: 0,
            2: 0,
            3: 0,
            4: 0,
            5: 0,
        };
        grouped.forEach((g) => {
            distribution[g.rating] = g._count._all;
        });
        return res.status(200).json({
            success: true,
            reviews,
            summary: {
                averageRating: Number((agg._avg.rating ?? 0).toFixed(1)),
                totalReviews,
                distribution,
            },
            pagination: {
                page,
                limit,
                totalPages: Math.max(1, Math.ceil(totalReviews / limit)),
            },
        });
    }
    catch (error) {
        console.error("getReviews error:", error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to fetch reviews" });
    }
};
// ---------- POST /api/reviews ----------
// body: { productType: "TRACTOR" | "PRODUCT" | "EQUIPMENT", productId, rating, comment }
// AUTH required (verifyWebToken).
export const createReview = async (req, res) => {
    try {
        const userId = req.user.id;
        const { rating, comment, userName } = req.body;
        const productType = parseProductType(req.body.productType);
        const productId = Number(req.body.productId);
        const ratingNum = Number(rating);
        const trimmedComment = String(comment ?? "").trim();
        if (!productType || !Number.isInteger(productId) || productId <= 0) {
            return res
                .status(400)
                .json({ success: false, message: "Invalid product type or id" });
        }
        if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
            return res
                .status(400)
                .json({ success: false, message: "Rating must be between 1 and 5" });
        }
        if (trimmedComment.length < 10) {
            return res.status(400).json({
                success: false,
                message: "Review must be at least 10 characters",
            });
        }
        if (trimmedComment.length > 1000) {
            return res.status(400).json({
                success: false,
                message: "Review must be at most 1000 characters",
            });
        }
        // Validate entity existence by type
        // if (productType === "PRODUCT") {
        //   const product = await prisma.product.findUnique({
        //     where: { id: productId },
        //     select: { id: true },
        //   });
        //   if (!product) {
        //     return res
        //       .status(404)
        //       .json({ success: false, message: "Product not found" });
        //   }
        // }
        // if (productType === "TRACTOR") {
        //   // ⚠️ Adjust `websiteVariant` / `tractor` to match your schema table used by /tractor/:id
        //   const tractor = await (prisma as any).websiteVariant.findUnique({
        //     where: { id: productId },
        //     select: { id: true },
        //   });
        //   if (!tractor) {
        //     return res
        //       .status(404)
        //       .json({ success: false, message: "Tractor not found" });
        //   }
        // }
        // if (productType === "EQUIPMENT") {
        //   // ⚠️ Adjust `equipment` to your actual Prisma model name
        //   const equipment = await (prisma as any).equipment.findUnique({
        //     where: { id: productId },
        //     select: { id: true },
        //   });
        //   if (!equipment) {
        //     return res
        //       .status(404)
        //       .json({ success: false, message: "Equipment not found" });
        //   }
        // }
        const user = await prisma.webUser.findUnique({
            where: { id: userId },
            select: { name: true },
        });
        const review = await prisma.webReview.create({
            data: {
                webUserId: userId,
                productType,
                productId,
                rating: ratingNum,
                comment: trimmedComment,
                userName: String(userName ?? "")
                    .trim()
                    .slice(0, 60) ||
                    user?.name?.trim() ||
                    "Anonymous User",
            },
            select: {
                id: true,
                userName: true,
                rating: true,
                comment: true,
                createdAt: true,
            },
        });
        return res.status(201).json({
            success: true,
            message: "Thank you! Your review has been submitted.",
            review,
        });
    }
    catch (error) {
        console.error("createReview error:", error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to submit review" });
    }
};
// ---------- DELETE /api/reviews/:id ----------
export const deleteMyReview = async (req, res) => {
    try {
        const userId = req.user.id;
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) {
            return res
                .status(400)
                .json({ success: false, message: "Invalid review id" });
        }
        const review = await prisma.webReview.findFirst({
            where: { id, webUserId: userId },
            select: { id: true },
        });
        if (!review) {
            return res
                .status(404)
                .json({ success: false, message: "Review not found" });
        }
        await prisma.webReview.delete({ where: { id: review.id } });
        return res.status(200).json({ success: true, message: "Review deleted" });
    }
    catch (error) {
        console.error("deleteMyReview error:", error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to delete review" });
    }
};
// ---------- GET /api/vendoradmin/reviews?page=1&limit=50&productType=&rating= ----------
export const getAllReviews = async (req, res) => {
    try {
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
        const productType = parseProductType(req.query.productType);
        const rating = Number(req.query.rating);
        const where = {};
        if (productType)
            where.productType = productType;
        if (Number.isInteger(rating) && rating >= 1 && rating <= 5) {
            where.rating = rating;
        }
        const [reviews, total] = await Promise.all([
            prisma.webReview.findMany({
                where,
                orderBy: { id: "desc" },
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.webReview.count({ where }),
        ]);
        const productIds = reviews
            .filter((r) => r.productType === "PRODUCT")
            .map((r) => r.productId);
        const tractorIds = reviews
            .filter((r) => r.productType === "TRACTOR")
            .map((r) => r.productId);
        const equipmentIds = reviews
            .filter((r) => r.productType === "EQUIPMENT")
            .map((r) => r.productId);
        const [products, tractors, equipments] = await Promise.all([
            productIds.length
                ? prisma.product.findMany({
                    where: { id: { in: productIds } },
                })
                : [],
            // ⚠️ adjust to your actual tractor model
            [], // TEMP: tractor lookup disabled
            [], // TEMP: equipment lookup disabled
        ]);
        const nameOf = (p) => p?.productName ?? p?.name ?? p?.title ?? null;
        const productMap = new Map(products.map((p) => [p.id, nameOf(p)]));
        const tractorMap = new Map(tractors.map((t) => [t.id, nameOf(t)]));
        const equipmentMap = new Map(equipments.map((e) => [e.id, nameOf(e)]));
        const data = reviews.map((r) => ({
            ...r,
            productName: (r.productType === "TRACTOR"
                ? tractorMap.get(r.productId)
                : r.productType === "EQUIPMENT"
                    ? equipmentMap.get(r.productId)
                    : productMap.get(r.productId)) || `#${r.productId}`,
        }));
        return res.status(200).json({
            success: true,
            reviews: data,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.max(1, Math.ceil(total / limit)),
            },
        });
    }
    catch (error) {
        console.error("getAllReviews error:", error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to fetch reviews" });
    }
};
//# sourceMappingURL=review.js.map