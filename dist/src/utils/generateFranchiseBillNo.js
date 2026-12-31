import prisma from "../lib/prisma.js";
/**
 * Franchise-scoped bill number generator.
 * Format: `<FY>/<3-digit sequence>` (e.g. 25-26/001).
 * Prefix support will be added later without changing callers.
 *
 * Sequence is isolated per (franchiseId, companyId, financialYearId).
 */
export const generateFranchiseBillNo = async (prefixFor, modelName, companyId, financialYearId, franchiseId) => {
    const currentFY = await prisma.financialYear.findUnique({
        where: { id: financialYearId },
    });
    if (!currentFY)
        throw new Error("Financial Year not found");
    const [startYear, endYear] = String(currentFY.financialYear).split("-");
    if (!startYear || !endYear) {
        throw new Error(`Invalid financial year format: ${currentFY.financialYear}`);
    }
    const financialYear = `${startYear.slice(-2)}-${endYear.slice(-2)}`;
    const prefixMaster = await prisma.profilePrefix.findFirst({
        where: { prefixFor: prefixFor.toUpperCase(), franchiseId },
    });
    const prefix = prefixMaster?.prefix?.trim() || "";
    return await prisma.$transaction(async (tx) => {
        const txModel = tx[modelName];
        const records = await txModel.findMany({
            where: {
                companyId,
                financialYearId,
                franchiseId, // 👈 isolated per franchise
                OR: [
                    { billNo: { startsWith: `${financialYear}/` } },
                    { billNo: { contains: `/${financialYear}/` } },
                ],
            },
            select: { billNo: true },
        });
        const numberRegex = new RegExp(`(?:^|/)${financialYear}/(\\d+)$`);
        let maxNumber = 0;
        for (const r of records) {
            const match = String(r.billNo).match(numberRegex);
            if (match) {
                const n = Number(match[1]);
                if (n > maxNumber)
                    maxNumber = n;
            }
        }
        const nextNumber = String(maxNumber + 1).padStart(3, "0");
        return prefix
            ? `${prefix}/${financialYear}/${nextNumber}`
            : `${financialYear}/${nextNumber}`;
    });
};
//# sourceMappingURL=generateFranchiseBillNo.js.map