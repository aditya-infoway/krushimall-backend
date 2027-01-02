import prisma from "../lib/prisma.js";
export const generateFranchiseIrrigationSaleBillNo = async (companyId, financialYearId, franchiseId, tx) => {
    const db = tx ?? prisma;
    const prefixMaster = await db.profilePrefix.findFirst({
        where: { prefixFor: "IRRIGATION_SALES", franchiseId },
    });
    const prefix = prefixMaster?.prefix?.trim() || "";
    const currentFY = await db.financialYear.findUnique({
        where: { id: financialYearId },
    });
    if (!currentFY)
        throw new Error("Financial Year not found");
    const [startYear, endYear] = String(currentFY.financialYear).split("-");
    if (!startYear || !endYear)
        throw new Error(`Invalid financial year: ${currentFY.financialYear}`);
    const fy = `${startYear.slice(-2)}-${endYear.slice(-2)}`;
    const sales = await db.irrigationSale.findMany({
        where: { companyId, financialYearId, franchiseId },
        select: { salesBillNo: true },
    });
    const numberRegex = new RegExp(`(?:^|/)${fy}/(\\d+)$`);
    let max = 0;
    for (const s of sales) {
        const match = s.salesBillNo.match(numberRegex);
        if (match)
            max = Math.max(max, Number(match[1]));
    }
    const next = String(max + 1).padStart(3, "0");
    return prefix ? `${prefix}/${fy}/${next}` : `${fy}/${next}`;
};
//# sourceMappingURL=generateFranchiseIrrigationSaleBillNo.js.map