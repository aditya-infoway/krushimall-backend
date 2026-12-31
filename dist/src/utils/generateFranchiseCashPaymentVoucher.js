import prisma from "../lib/prisma.js";
export const generateFranchiseCashPaymentVoucher = async (companyId, financialYearId, franchiseId) => {
    const prefixMaster = await prisma.profilePrefix.findFirst({
        where: { prefixFor: "CASH_PAYMENT", franchiseId },
    });
    const prefix = prefixMaster?.prefix?.trim() || "";
    const currentFY = await prisma.financialYear.findUnique({
        where: { id: financialYearId },
    });
    if (!currentFY)
        throw new Error("Financial Year not found");
    const [startYear, endYear] = String(currentFY.financialYear).split("-");
    if (!startYear || !endYear)
        throw new Error(`Invalid financial year format: ${currentFY.financialYear}`);
    const financialYear = `${startYear.slice(-2)}-${endYear.slice(-2)}`;
    return await prisma.$transaction(async (tx) => {
        const vouchers = await tx.cashPayment.findMany({
            where: {
                companyId,
                financialYearId,
                franchiseId,
                OR: [
                    { voucherNo: { startsWith: `${financialYear}/` } },
                    { voucherNo: { contains: `/${financialYear}/` } },
                ],
            },
            select: { voucherNo: true },
        });
        const numberRegex = new RegExp(`(?:^|/)${financialYear}/(\\d+)$`);
        let maxNumber = 0;
        for (const v of vouchers) {
            const match = String(v.voucherNo).match(numberRegex);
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
//# sourceMappingURL=generateFranchiseCashPaymentVoucher.js.map