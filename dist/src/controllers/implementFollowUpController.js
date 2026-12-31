import prisma from "../lib/prisma.js";
// Role ke hisaab se lead access filter
const leadScope = (user, leadId) => {
    const role = user?.role?.toUpperCase().replace(/\s+/g, "_");
    const where = { id: leadId };
    if (role === "BRANCH")
        where.branchId = Number(user.branchId);
    else if (role === "SALES_EXECUTIVE")
        where.executiveId = Number(user.id);
    else if (role === "TEAM_LEAD")
        where.teamLeadId = Number(user.id);
    return where;
};
export const createImplementFollowUp = async (req, res) => {
    try {
        const { leadId, expectedPurchaseDate, nextScheduledDate, callTime, callResponse, discussion, } = req.body;
        if (!leadId) {
            return res.status(400).json({ success: false, message: "leadId is required" });
        }
        const user = req.user;
        const lead = await prisma.implementLead.findUnique({
            where: { id: Number(leadId) },
            select: { branchId: true },
        });
        if (!lead) {
            return res.status(404).json({ success: false, message: "Lead not found" });
        }
        const count = await prisma.implementFollowUp.count({
            where: { leadId: Number(leadId) },
        });
        const followup = await prisma.implementFollowUp.create({
            data: {
                leadId: Number(leadId),
                branchId: lead.branchId,
                expectedPurchaseDate: expectedPurchaseDate ? new Date(expectedPurchaseDate) : null,
                nextScheduledDate: nextScheduledDate ? new Date(nextScheduledDate) : null,
                callTime,
                callResponse,
                discussion,
                followupCount: count + 1,
                createdType: req.body.createdType || user?.role || null,
                createdBy: req.body.createdBy || user?.employeeName || user?.name || null,
            },
        });
        await prisma.implementLead.update({
            where: { id: Number(leadId) },
            data: {
                followUpStatus: callResponse,
                ...(nextScheduledDate ? { followUpDate: new Date(nextScheduledDate) } : {}),
            },
        });
        return res.status(201).json({ success: true, data: followup });
    }
    catch (error) {
        console.error("CREATE IMPLEMENT FOLLOWUP ERROR:", error);
        return res.status(500).json({ success: false, message: "Failed to create followup" });
    }
};
const fetchFollowUps = async (req, res, latestOnly) => {
    try {
        const leadId = Number(req.params.leadId);
        const user = req.user;
        const lead = await prisma.implementLead.findFirst({
            where: leadScope(user, leadId),
            include: { customer: true, executive: true },
        });
        if (!lead) {
            return res.status(404).json({ success: false, message: "Lead not found" });
        }
        const followups = await prisma.implementFollowUp.findMany({
            where: { leadId },
            orderBy: { createdAt: "desc" },
            ...(latestOnly ? { take: 1 } : {}),
        });
        return res.json({ success: true, data: followups, lead });
    }
    catch (error) {
        console.error("GET IMPLEMENT FOLLOWUP ERROR:", error);
        return res.status(500).json({ success: false });
    }
};
export const getImplementFollowUpsByLead = (req, res) => fetchFollowUps(req, res, false);
export const getLatestImplementFollowUpByLead = (req, res) => fetchFollowUps(req, res, true);
//# sourceMappingURL=implementFollowUpController.js.map