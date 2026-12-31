import prisma from "../lib/prisma.js";
/**
 * Franchise-scoped Irrigation Purchase bill number generator.
 * Format: `<prefix>/<FY>/<3-digit sequence>` or `<FY>/<3-digit>` if no prefix.
 * Sequence isolated per (franchiseId, companyId, financialYearId).
 */
export const generateFranchiseIrrigationBillNo = async (companyId, financialYearId, franchiseId) => {
    const prefixMaster = await prisma.profilePrefix.findFirst({
        where: { prefixFor: "IRRIGATION_PURCHASE", franchiseId },
    });
    const prefix = prefixMaster?.prefix?.trim() || "";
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
    return await prisma.$transaction(async (tx) => {
        const bills = await tx.irrigationPurchase.findMany({
            where: {
                companyId,
                financialYearId,
                franchiseId,
                OR: [
                    { billNo: { startsWith: `${financialYear}/` } },
                    { billNo: { contains: `/${financialYear}/` } },
                ],
            },
            select: { billNo: true },
        });
        const numberRegex = new RegExp(`(?:^|/)${financialYear}/(\\d+)$`);
        let maxNumber = 0;
        for (const b of bills) {
            const match = String(b.billNo).match(numberRegex);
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
//# sourceMappingURL=generateFranchiseIrrigationBillNo.js.map