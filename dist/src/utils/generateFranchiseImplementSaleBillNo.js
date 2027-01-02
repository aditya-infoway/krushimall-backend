import prisma from "../lib/prisma.js";
export const generateFranchiseImplementSaleBillNo = async (companyId, financialYearId, franchiseId, tx) => {
    const db = tx ?? prisma;
    const prefixMaster = await db.profilePrefix.findFirst({
        where: { prefixFor: "IMPLEMENT_SALES", franchiseId },
    });
    const prefix = prefixMaster?.prefix?.trim() || "";
    const currentFY = await db.financialYear.findUnique({
        where: { id: financialYearId },
    });
    if (!currentFY)
        throw new Error("Financial Year not found");
    const [startYear, endYear] = String(currentFY.financialYear).split("-");
    if (!startYear || !endYear) {
        throw new Error(`Invalid financial year format: ${currentFY.financialYear}`);
    }
    const financialYear = `${startYear.slice(-2)}-${endYear.slice(-2)}`;
    const sales = await db.implementSale.findMany({
        where: {
            companyId,
            financialYearId,
            franchiseId,
            OR: [
                { salesBillNo: { startsWith: `${financialYear}/` } },
                { salesBillNo: { contains: `/${financialYear}/` } },
            ],
        },
        select: { salesBillNo: true },
    });
    const numberRegex = new RegExp(`(?:^|/)${financialYear}/(\\d+)$`);
    let maxNumber = 0;
    for (const s of sales) {
        const match = String(s.salesBillNo).match(numberRegex);
        if (match)
            maxNumber = Math.max(maxNumber, Number(match[1]));
    }
    const nextNumber = String(maxNumber + 1).padStart(3, "0");
    return prefix
        ? `${prefix}/${financialYear}/${nextNumber}`
        : `${financialYear}/${nextNumber}`;
};
//# sourceMappingURL=generateFranchiseImplementSaleBillNo.js.map