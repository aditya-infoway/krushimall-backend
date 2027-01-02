import prisma from "../lib/prisma.js";
export const generateFranchiseTyreSalesBillNo = async (companyId, financialYearId, franchiseId, db = prisma) => {
    const prefixMaster = await db.profilePrefix.findFirst({
        where: { prefixFor: "TYRE_SALES", franchiseId },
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
    const fy = `${startYear.slice(-2)}-${endYear.slice(-2)}`;
    const sales = await db.tyreSale.findMany({
        where: {
            companyId,
            financialYearId,
            franchiseId,
            salesBillNo: { contains: `${fy}/` },
        },
        select: { salesBillNo: true },
    });
    const numberRegex = new RegExp(`(?:^|/)${fy}/(\\d+)$`);
    const maxNumber = sales.reduce((max, s) => {
        const match = String(s.salesBillNo).match(numberRegex);
        return match ? Math.max(max, Number(match[1])) : max;
    }, 0);
    const next = String(maxNumber + 1).padStart(3, "0");
    return prefix ? `${prefix}/${fy}/${next}` : `${fy}/${next}`;
};
//# sourceMappingURL=generateFranchiseTyreSalesBillNo.js.map