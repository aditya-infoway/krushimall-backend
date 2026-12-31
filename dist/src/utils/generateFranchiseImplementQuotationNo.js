import prisma from "../lib/prisma.js";
export const generateFranchiseImplementQuotationNo = async (franchiseId, companyId, financialYearId) => {
    // Prefix optional hai: franchise-specific prefix, nahi mila to bhi chalega
    const prefixMaster = await prisma.profilePrefix.findFirst({
        where: { prefixFor: "IMPLEMENT_QUOTATION", franchiseId },
    });
    const prefix = prefixMaster?.prefix?.trim() || "";
    const currentFY = await prisma.financialYear.findFirst({
        where: { id: financialYearId, companyId },
    });
    if (!currentFY) {
        throw new Error("Financial Year not found");
    }
    const [startYear, endYear] = String(currentFY.financialYear).split("-");
    if (!startYear || !endYear) {
        throw new Error(`Invalid financial year format: ${currentFY.financialYear}`);
    }
    const financialYear = `${startYear.slice(-2)}-${endYear.slice(-2)}`;
    // Is franchise ke saare implement quotations, prefix ho ya na ho
    const leads = await prisma.implementLead.findMany({
        where: {
            franchiseId,
            OR: [
                { quotationNo: { startsWith: `${financialYear}/` } },
                { quotationNo: { contains: `/${financialYear}/` } },
            ],
        },
        select: { quotationNo: true },
    });
    // "IQUO/26-27/007" ya "26-27/001" dono se last number nikalo
    const numberRegex = new RegExp(`(?:^|/)${financialYear}/(\\d+)$`);
    let maxNumber = 0;
    for (const l of leads) {
        const match = String(l.quotationNo).match(numberRegex);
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
};
//# sourceMappingURL=generateFranchiseImplementQuotationNo.js.map