import prisma from "../lib/prisma.js";
export const createCategory = async (req, res) => {
    try {
        // Get categoryName from either field
        const categoryName = req.body.categoryName || req.body.name;
        const existingCategory = await prisma.category.findFirst({
            where: {
                vendorId: null, // 🔒 Superadmin scope
                categoryName: categoryName,
            },
        });
        if (existingCategory) {
            return res.status(400).json({
                success: false,
                message: "Category already exists",
            });
        }
        const category = await prisma.category.create({
            data: {
                vendorId: null,
                categoryName: categoryName,
                status: req.body.status || "ACTIVE",
                image: req.file?.filename || null,
            },
        });
        return res.status(201).json({
            success: true,
            data: category,
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to create category",
        });
    }
};
export const getCategories = async (req, res) => {
    try {
        const categories = await prisma.category.findMany({
            where: { vendorId: null },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({
            success: true,
            data: categories,
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch categories",
        });
    }
};
export const getCategoryById = async (req, res) => {
    try {
        const category = await prisma.category.findFirst({
            where: { id: Number(req.params.id), vendorId: null },
        });
        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }
        return res.status(200).json({
            success: true,
            data: category,
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch category",
        });
    }
};
export const updateCategory = async (req, res) => {
    try {
        const id = Number(req.params.id);
        // 🔒 Superadmin can only update own (vendorId = null) category
        const existing = await prisma.category.findFirst({
            where: { id, vendorId: null },
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }
        const categoryName = req.body.categoryName || req.body.name;
        const updateData = {
            categoryName,
            status: req.body.status,
        };
        if (req.file)
            updateData.image = req.file.filename;
        const category = await prisma.category.update({
            where: { id },
            data: updateData,
        });
        return res.status(200).json({ success: true, data: category });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to update category",
        });
    }
};
export const deleteCategory = async (req, res) => {
    try {
        const id = Number(req.params.id);
        // 🔒 Only allow deleting Superadmin's own rows
        const existing = await prisma.category.findFirst({
            where: { id, vendorId: null },
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }
        await prisma.category.delete({ where: { id } });
        return res.status(200).json({
            success: true,
            message: "Category deleted successfully",
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete category",
        });
    }
};
// NEW: Only active categories (for dropdown in Brand form)
export const getActiveCategories = async (req, res) => {
    try {
        const categories = await prisma.category.findMany({
            where: { vendorId: null, status: "ACTIVE" },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({
            success: true,
            data: categories,
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch active categories",
        });
    }
};
// Website: SuperAdmin + vendor admin categories, no duplicate names
export const getPublicCategories = async (req, res) => {
    try {
        const categories = await prisma.category.findMany({
            where: { status: "ACTIVE" },
            orderBy: { id: "desc" },
        });
        // SuperAdmin (vendorId = null) first, so its copy wins when a name repeats
        categories.sort((a, b) => Number(a.vendorId !== null) - Number(b.vendorId !== null));
        const seen = new Set();
        const unique = categories.filter((c) => {
            const key = c.categoryName.trim().toLowerCase();
            if (seen.has(key))
                return false;
            seen.add(key);
            return true;
        });
        return res.status(200).json({ success: true, data: unique });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch categories",
        });
    }
};
//# sourceMappingURL=category.js.map