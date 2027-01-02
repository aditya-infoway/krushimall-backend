import prisma from "../lib/prisma.js";
// Franchise route par id, admin route par null
const getScope = (req) => req.franchiseScopeId ?? null;
const getUser = (req) => req.user ?? req.franchise ?? {};
// Franchise + role ke hisaab se lead access
const leadScope = (req, leadId) => {
    const user = getUser(req);
    const role = user?.role?.toUpperCase().replace(/\s+/g, "_");
    const where = { id: leadId, franchiseId: getScope(req) };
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
        const user = getUser(req);
        const lead = await prisma.implementLead.findFirst({
            where: leadScope(req, Number(leadId)),
            select: { id: true, branchId: true },
        });
        if (!lead) {
            return res.status(404).json({ success: false, message: "Lead not found" });
        }
        const count = await prisma.implementFollowUp.count({
            where: { leadId: lead.id },
        });
        const followup = await prisma.implementFollowUp.create({
            data: {
                leadId: lead.id,
                branchId: lead.branchId,
                expectedPurchaseDate: expectedPurchaseDate ? new Date(expectedPurchaseDate) : null,
                nextScheduledDate: nextScheduledDate ? new Date(nextScheduledDate) : null,
                callTime,
                callResponse,
                discussion,
                followupCount: count + 1,
                createdType: req.body.createdType || user.role || (getScope(req) ? "FRANCHISE" : null),
                createdBy: req.body.createdBy || user.employeeName || user.name || null,
            },
        });
        await prisma.implementLead.update({
            where: { id: lead.id },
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
        const lead = await prisma.implementLead.findFirst({
            where: leadScope(req, leadId),
            include: { customer: true, executive: true },
        });
        if (!lead) {
            return res.status(404).json({ success: false, message: "Lead not found" });
        }
        // Password hash response mein nahi jana chahiye
        if (lead.executive)
            delete lead.executive.password;
        const followups = await prisma.implementFollowUp.findMany({
            where: { leadId },
            orderBy: { createdAt: "desc" },
            ...(latestOnly ? { take: 1 } : {}),
        });
        return res.json({ success: true, data: followups, lead });
    }
    catch (error) {
        console.error("GET IMPLEMENT FOLLOWUP ERROR:", error);
        return res.status(500).json({ success: false, message: "Failed to fetch followups" });
    }
};
export const getImplementFollowUpsByLead = (req, res) => fetchFollowUps(req, res, false);
export const getLatestImplementFollowUpByLead = (req, res) => fetchFollowUps(req, res, true);
export const getImplementFollowUpBoard = async (req, res) => {
    try {
        // Franchise + role filter, lead id ke bina
        const { id, ...where } = leadScope(req, 0);
        const leads = await prisma.implementLead.findMany({
            where,
            include: {
                customer: { select: { accountName: true, mobile: true } },
                enquiryStatus: true,
                followUps: { orderBy: { createdAt: "desc" }, take: 1 },
            },
            orderBy: { followUpDate: "asc" },
        });
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        const end = new Date(start);
        end.setDate(end.getDate() + 1);
        const board = {
            Pending: [],
            Attend: [],
            Delay: [],
            Upcoming: [],
        };
        for (const { followUps, ...lead } of leads) {
            const latestFollowUp = followUps[0] ?? null;
            const item = { ...lead, latestFollowUp };
            const next = lead.followUpDate;
            if (latestFollowUp && latestFollowUp.createdAt >= start)
                board.Attend.push(item);
            else if (next && next < start)
                board.Delay.push(item);
            else if (next && next >= end)
                board.Upcoming.push(item);
            else
                board.Pending.push(item);
        }
        return res.json({ success: true, data: board });
    }
    catch (error) {
        console.error("IMPLEMENT FOLLOWUP BOARD ERROR:", error);
        return res.status(500).json({ success: false, message: "Failed to fetch board" });
    }
};
//# sourceMappingURL=implementFollowUpController.js.map