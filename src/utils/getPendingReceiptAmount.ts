interface PendingReceiptParams {
  leadId?: number | null;
  implementLeadId?: number | null;
  excludeCashReceiptId?: number;
  excludeBankReceiptId?: number;
}

export const getPendingReceiptAmount = async (
  db: any,
  {
    leadId,
    implementLeadId,
    excludeCashReceiptId,
    excludeBankReceiptId,
  }: PendingReceiptParams
): Promise<number | null> => {

  // Tractor Lead
  if (leadId) {
    const lead = await db.lead.findUnique({
      where: { id: Number(leadId) },
      include: {
        cashReceipts: {
          where: excludeCashReceiptId
            ? { id: { not: excludeCashReceiptId } }
            : undefined,
          select: { amount: true },
        },
        bankReceipts: {
          where: excludeBankReceiptId
            ? { id: { not: excludeBankReceiptId } }
            : undefined,
          select: { amount: true },
        },
        quotationHistories: {
          orderBy: { revisionNo: "desc" },
          take: 1,
          select: { grandTotal: true },
        },
        order: {
          select: { invoiceAmount: true },
        },
      },
    });

    if (!lead) return 0;

    const totalAmount = lead.order
      ? Number(lead.order.invoiceAmount || 0)
      : Number(
          lead.quotationHistories?.[0]?.grandTotal ??
          lead.quotationGrandTotal ??
          0
        );

    const receivedAmount =
      lead.cashReceipts.reduce(
        (sum: number, r: any) => sum + Number(r.amount || 0),
        0
      ) +
      lead.bankReceipts.reduce(
        (sum: number, r: any) => sum + Number(r.amount || 0),
        0
      );

    return Math.max(totalAmount - receivedAmount, 0);
  }

  // Implement Lead
  if (implementLeadId) {
    const lead = await db.implementLead.findUnique({
      where: { id: Number(implementLeadId) },
      select: {
        quotationGrandTotal: true,
      },
    });

    if (!lead) return 0;

    const [cashReceipts, bankReceipts] = await Promise.all([
      db.cashReceipt.findMany({
        where: {
          implementLeadId: Number(implementLeadId),
          ...(excludeCashReceiptId && {
            id: { not: excludeCashReceiptId },
          }),
        },
        select: { amount: true },
      }),

      db.bankReceipt.findMany({
        where: {
          implementLeadId: Number(implementLeadId),
          ...(excludeBankReceiptId && {
            id: { not: excludeBankReceiptId },
          }),
        },
        select: { amount: true },
      }),
    ]);

    const receivedAmount =
      cashReceipts.reduce(
        (sum: number, r: any) => sum + Number(r.amount || 0),
        0
      ) +
      bankReceipts.reduce(
        (sum: number, r: any) => sum + Number(r.amount || 0),
        0
      );

    return Math.max(
      Number(lead.quotationGrandTotal || 0) - receivedAmount,
      0
    );
  }

  return null;
};