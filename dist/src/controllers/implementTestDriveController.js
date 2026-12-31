import prisma from "../lib/prisma.js";
// DatePicker kabhi array ([Date]) deta hai, kabhi string
const toDate = (v) => new Date(Array.isArray(v) ? v[0] : v);
// Response me lead + implement masters (category, brand, model, variant, colour)
const testDriveInclude = {
    implementLead: true,
    implementCategory: true,
    implementBrand: true,
    implementModel: true,
    implementVariant: true,
    implementColour: true,
    branch: true,
};
// Role ke hisaab se visibility filter (tractor test drive jaisa)
const buildWhere = (user) => {
    const role = user?.role?.toUpperCase().replace(/\s+/g, "_");
    const where = {};
    if (role === "TEAM_LEAD") {
        // Team Lead: sirf apni team ke
        where.teamLeadId = Number(user.id);
    }
    else if (role === "SALES_EXECUTIVE") {
        // Sales Executive: sirf jo usne banaye
        where.createdById = Number(user.id);
    }
    else if (user?.branchId) {
        // Branch panel: sirf apni branch
        where.branchId = Number(user.branchId);
    }
    // Admin: koi filter nahi
    return where;
};
// ─── CREATE ─────────────────────────────────────────────
export const createImplementTestDrive = async (req, res) => {
    try {
        const { implementLeadId, implementCategoryId, implementBrandId, implementModelId, implementVariantId, implementColourId, testDriveDate, testDriveFromTime, testDriveToTime, duration, vehicleSpeedometerRunning, licenceNo, feedback, remarks, placeOfTestDrive, } = req.body;
        const user = req.user;
        const role = user?.role?.toUpperCase().replace(/\s+/g, "_");
        const name = user?.employeeName || user?.name || "Admin";
        if (!implementLeadId ||
            !implementCategoryId ||
            !implementBrandId ||
            !implementModelId ||
            !implementVariantId ||
            !implementColourId) {
            return res.status(400).json({
                success: false,
                message: "Lead, Category, Brand, Model, Variant and Colour are required",
            });
        }
        // Lead ki branch + teamLead (Admin/Branch ke liye fallback)
        const lead = await prisma.implementLead.findUnique({
            where: { id: Number(implementLeadId) },
            select: { branchId: true, teamLeadId: true },
        });
        if (!lead) {
            return res.status(404).json({
                success: false,
                message: "Implement lead not found",
            });
        }
        // Logged-in employee (Sales Executive -> uska Team Lead nikalne ke liye)
        let employee = null;
        if (user?.id) {
            employee = await prisma.employee.findUnique({
                where: { id: Number(user.id) },
                select: { id: true, teamLeadId: true },
            });
        }
        // Team Lead banaye -> khud ki id
        // Sales Executive banaye -> uska assigned teamLeadId
        // Admin / Branch banaye -> lead ka teamLeadId
        let finalTeamLeadId = null;
        if (role === "TEAM_LEAD") {
            finalTeamLeadId = employee?.id ?? Number(user.id);
        }
        else if (role === "SALES_EXECUTIVE") {
            finalTeamLeadId = employee?.teamLeadId
                ? Number(employee.teamLeadId)
                : (lead.teamLeadId ?? null);
        }
        else {
            finalTeamLeadId = lead.teamLeadId ?? null;
        }
        // Branch user -> apni branch, Admin -> lead ki branch
        const finalBranchId = user?.branchId
            ? Number(user.branchId)
            : lead.branchId;
        const testDrive = await prisma.implementTestDrive.create({
            data: {
                implementLeadId: Number(implementLeadId),
                implementCategoryId: Number(implementCategoryId),
                implementBrandId: Number(implementBrandId),
                implementModelId: Number(implementModelId),
                implementVariantId: Number(implementVariantId),
                implementColourId: Number(implementColourId),
                testDriveDate: toDate(testDriveDate),
                testDriveFromTime,
                testDriveToTime,
                duration,
                vehicleSpeedometerRunning,
                licenceNo,
                feedback,
                remarks,
                placeOfTestDrive,
                createdById: Number(user.id),
                createdBy: name,
                createdType: role,
                branchId: finalBranchId,
                teamLeadId: finalTeamLeadId,
            },
            include: testDriveInclude,
        });
        return res.status(201).json({
            success: true,
            message: "Implement Test Drive created successfully",
            data: testDrive,
        });
    }
    catch (error) {
        console.error("CREATE IMPLEMENT TEST DRIVE ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to create Implement Test Drive",
        });
    }
};
// ─── LIST ───────────────────────────────────────────────
export const getImplementTestDrives = async (req, res) => {
    try {
        const user = req.user;
        const testDrives = await prisma.implementTestDrive.findMany({
            where: buildWhere(user),
            include: testDriveInclude,
            orderBy: { createdAt: "desc" },
        });
        return res.json({ success: true, data: testDrives });
    }
    catch (error) {
        console.error("GET IMPLEMENT TEST DRIVES ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch Implement Test Drives",
        });
    }
};
// ─── GET BY ID ──────────────────────────────────────────
export const getImplementTestDriveById = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const user = req.user;
        const testDrive = await prisma.implementTestDrive.findFirst({
            where: { id, ...buildWhere(user) },
            include: testDriveInclude,
        });
        if (!testDrive) {
            return res.status(404).json({
                success: false,
                message: "Implement Test Drive not found",
            });
        }
        return res.json({ success: true, data: testDrive });
    }
    catch (error) {
        console.error("GET IMPLEMENT TEST DRIVE ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch Implement Test Drive",
        });
    }
};
// ─── UPDATE ─────────────────────────────────────────────
export const updateImplementTestDrive = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { implementLeadId, implementCategoryId, implementBrandId, implementModelId, implementVariantId, implementColourId, testDriveDate, testDriveFromTime, testDriveToTime, duration, vehicleSpeedometerRunning, licenceNo, feedback, remarks, placeOfTestDrive, } = req.body;
        const testDrive = await prisma.implementTestDrive.update({
            where: { id },
            data: {
                implementLeadId: Number(implementLeadId),
                implementCategoryId: Number(implementCategoryId),
                implementBrandId: Number(implementBrandId),
                implementModelId: Number(implementModelId),
                implementVariantId: Number(implementVariantId),
                implementColourId: Number(implementColourId),
                testDriveDate: toDate(testDriveDate),
                testDriveFromTime,
                testDriveToTime,
                duration,
                vehicleSpeedometerRunning,
                licenceNo,
                feedback,
                remarks,
                placeOfTestDrive,
            },
        });
        return res.json({
            success: true,
            message: "Updated Successfully",
            data: testDrive,
        });
    }
    catch (error) {
        console.error("UPDATE IMPLEMENT TEST DRIVE ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update",
        });
    }
};
// ─── DELETE ─────────────────────────────────────────────
export const deleteImplementTestDrive = async (req, res) => {
    try {
        const id = Number(req.params.id);
        await prisma.implementTestDrive.delete({ where: { id } });
        return res.json({
            success: true,
            message: "Deleted Successfully",
        });
    }
    catch (error) {
        console.error("DELETE IMPLEMENT TEST DRIVE ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete",
        });
    }
};
// ─── HISTORY (lead wise count) ──────────────────────────
export const getImplementTestDriveHistory = async (req, res) => {
    try {
        const user = req.user;
        const where = buildWhere(user);
        const history = await prisma.implementTestDrive.groupBy({
            by: ["implementLeadId"],
            where: Object.keys(where).length ? where : undefined,
            _count: { id: true },
            _max: { createdAt: true },
            orderBy: { _max: { createdAt: "desc" } },
        });
        const result = await Promise.all(history.map(async (item) => {
            const lead = await prisma.implementLead.findUnique({
                where: { id: item.implementLeadId },
                include: {
                    customer: {
                        select: { accountName: true, mobile: true },
                    },
                },
            });
            return {
                id: lead?.id,
                customerName: lead?.customer?.accountName,
                mobile: lead?.customer?.mobile,
                testDriveCount: item._count.id,
                updatedAt: item._max.createdAt,
            };
        }));
        return res.json({ success: true, data: result });
    }
    catch (error) {
        console.error("GET IMPLEMENT TEST DRIVE HISTORY ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch Implement Test Drive History",
        });
    }
};
// ─── HISTORY BY LEAD ────────────────────────────────────
export const getImplementTestDriveHistoryByLead = async (req, res) => {
    try {
        const implementLeadId = Number(req.params.id);
        const history = await prisma.implementTestDrive.findMany({
            where: { implementLeadId },
            include: {
                ...testDriveInclude,
                implementLead: { include: { customer: true } },
            },
            orderBy: { createdAt: "desc" },
        });
        return res.json({ success: true, data: history });
    }
    catch (error) {
        console.error("GET IMPLEMENT TEST DRIVE HISTORY BY LEAD ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch Implement Test Drive History Details",
        });
    }
};
//# sourceMappingURL=implementTestDriveController.js.map