import prisma from "../lib/prisma.js";
// remove duplicate names (ignores capital/small letters), then sort
const unique = (names) => [
    ...new Map(names.map((n) => [n.trim().toLowerCase(), n.trim()])).values(),
].sort();
export const getEquipmentFilters = async (_req, res) => {
    try {
        // no vendorId condition = SuperAdmin + vendor admin both
        const [categories, brands] = await Promise.all([
            prisma.implementCategory.findMany({ where: { status: "ACTIVE" } }),
            prisma.implementBrand.findMany({ where: { status: "ACTIVE" } }),
        ]);
        return res.json({
            success: true,
            data: {
                categories: unique(categories.map((c) => c.categoryName)),
                brands: unique(brands.map((b) => b.brandName)),
                categoryMap: Object.fromEntries(categories.map((c) => [c.id, c.categoryName.trim()])),
            },
        });
    }
    catch (e) {
        console.error("getEquipmentFilters:", e);
        return res
            .status(500)
            .json({ success: false, message: "Failed to load filters" });
    }
};
//# sourceMappingURL=equipmentFilters.js.map