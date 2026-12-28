import prisma from "../lib/prisma.js";

export const generateBillNo = async (
  prefixFor: string,
  modelName: keyof typeof prisma,
  companyId: number,
  financialYearId: number,
) => {
  const prefixMaster = await prisma.profilePrefix.findFirst({
    where: { prefixFor: prefixFor.toUpperCase() },
  });

  const prefix = prefixMaster?.prefix?.trim() || "";

  const currentFY = await prisma.financialYear.findUnique({
    where: { id: financialYearId },
  });

  if (!currentFY) {
    throw new Error("Financial Year not found");
  }

  const [startYear, endYear] = String(currentFY.financialYear).split("-");

  if (!startYear || !endYear) {
    throw new Error(
      `Invalid financial year format: ${currentFY.financialYear}`,
    );
  }

  const financialYear = `${startYear.slice(-2)}-${endYear.slice(-2)}`;

  return await prisma.$transaction(async (tx) => {
    const txModel: any = (tx as any)[modelName];

    // Is company + FY ke saare bills, prefix ho ya na ho
    const records = await txModel.findMany({
      where: {
        companyId,
        financialYearId,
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
        if (n > maxNumber) maxNumber = n;
      }
    }

    const nextNumber = String(maxNumber + 1).padStart(3, "0");

    return prefix
      ? `${prefix}/${financialYear}/${nextNumber}`
      : `${financialYear}/${nextNumber}`;
  });
};