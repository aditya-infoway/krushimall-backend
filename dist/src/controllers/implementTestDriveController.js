import prisma from "../lib/prisma.js";
// DatePicker kabhi array ([Date]) deta hai, kabhi string
const toDate = (v) => new Date(Array.isArray(v) ? v[0] : v);
const testDriveInclude = {
    implementLead: true,
    implementCategory: true,
    implementBrand: true,
    implementModel: true,
    implementVariant: true,
    implementColour: true,
    branch: true,
};
// Franchise route par id, admin route par null
const getScope = (req) => req.franchiseScopeId ?? null;
const getUser = (req) => req.user ?? req.franchise ?? {};
const getRole = (user) => user?.role?.toUpperCase().replace(/\s+/g, "_");
const buildWhere = (req) => {
    const user = getUser(req);
    const role = getRole(user);
    const franchiseId = getScope(req);
    const where = { franchiseId };
    if (role === "TEAM_LEAD")
        where.teamLeadId = Number(user.id);
    else if (role === "SALES_EXECUTIVE")
        where.createdById = Number(user.id);
    else if (!franchiseId && user.branchId)
        where.branchId = Number(user.branchId);
    return where;
};
const findLead = (req, id) => prisma.implementLead.findFirst({
    where: { id: Number(id), franchiseId: getScope(req) },
    select: { id: true, branchId: true, teamLeadId: true },
});
const findOwn = (req) => prisma.implementTestDrive.findFirst({
    where: { id: Number(req.params.id), ...buildWhere(req) },
    include: testDriveInclude,
});
const fail = (res, error, message) => {
    console.error(message, error);
    return res.status(500).json({ success: false, message });
};
const notFound = (res, message = "Implement Test Drive not found") => res.status(404).json({ success: false, message });
// Body se common fields
const toData = (body) => ({
    implementLeadId: Number(body.implementLeadId),
    implementCategoryId: Number(body.implementCategoryId),
    implementBrandId: Number(body.implementBrandId),
    implementModelId: Number(body.implementModelId),
    implementVariantId: Number(body.implementVariantId),
    implementColourId: Number(body.implementColourId),
    testDriveDate: toDate(body.testDriveDate),
    testDriveFromTime: body.testDriveFromTime,
    testDriveToTime: body.testDriveToTime,
    duration: body.duration,
    vehicleSpeedometerRunning: body.vehicleSpeedometerRunning,
    licenceNo: body.licenceNo,
    feedback: body.feedback,
    remarks: body.remarks,
    placeOfTestDrive: body.placeOfTestDrive,
});
export const createImplementTestDrive = async (req, res) => {
    try {
        const user = getUser(req);
        const role = getRole(user);
        const franchiseId = getScope(req);
        const body = req.body;
        if (!body.implementLeadId ||
            !body.implementCategoryId ||
            !body.implementBrandId ||
            !body.implementModelId ||
            !body.implementVariantId ||
            !body.implementColourId) {
            return res.status(400).json({
                success: false,
                message: "Lead, Category, Brand, Model, Variant and Colour are required",
            });
        }
        const lead = await findLead(req, body.implementLeadId);
        if (!lead)
            return notFound(res, "Implement lead not found");
        let teamLeadId = lead.teamLeadId ?? null;
        if (role === "TEAM_LEAD") {
            teamLeadId = Number(user.id);
        }
        else if (role === "SALES_EXECUTIVE") {
            const args = {
                where: { id: Number(user.id) },
                select: { teamLeadId: true },
            };
            const employee = franchiseId
                ? await prisma.franchiseEmployee.findUnique(args)
                : await prisma.employee.findUnique(args);
            teamLeadId = employee?.teamLeadId ? Number(employee.teamLeadId) : teamLeadId;
        }
        const data = await prisma.implementTestDrive.create({
            data: {
                ...toData(body),
                franchiseId,
                createdById: user.id ? Number(user.id) : null,
                createdBy: user.employeeName || user.name || (franchiseId ? "Franchise" : "Admin"),
                createdType: role ?? (franchiseId ? "FRANCHISE" : "ADMIN"),
                branchId: !franchiseId && user.branchId ? Number(user.branchId) : lead.branchId,
                teamLeadId,
            },
            include: testDriveInclude,
        });
        return res.status(201).json({
            success: true,
            message: "Implement Test Drive created successfully",
            data,
        });
    }
    catch (error) {
        return fail(res, error, "Failed to create Implement Test Drive");
    }
};
export const getImplementTestDrives = async (req, res) => {
    try {
        const data = await prisma.implementTestDrive.findMany({
            where: buildWhere(req),
            include: testDriveInclude,
            orderBy: { createdAt: "desc" },
        });
        return res.json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to fetch Implement Test Drives");
    }
};
export const getImplementTestDriveById = async (req, res) => {
    try {
        const data = await findOwn(req);
        if (!data)
            return notFound(res);
        return res.json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to fetch Implement Test Drive");
    }
};
export const updateImplementTestDrive = async (req, res) => {
    try {
        const record = await findOwn(req);
        if (!record)
            return notFound(res);
        const lead = await findLead(req, req.body.implementLeadId);
        if (!lead)
            return notFound(res, "Implement lead not found");
        const data = await prisma.implementTestDrive.update({
            where: { id: record.id },
            data: toData(req.body),
        });
        return res.json({ success: true, message: "Updated Successfully", data });
    }
    catch (error) {
        return fail(res, error, "Failed to update");
    }
};
export const deleteImplementTestDrive = async (req, res) => {
    try {
        const record = await findOwn(req);
        if (!record)
            return notFound(res);
        await prisma.implementTestDrive.delete({ where: { id: record.id } });
        return res.json({ success: true, message: "Deleted Successfully" });
    }
    catch (error) {
        return fail(res, error, "Failed to delete");
    }
};
export const getImplementTestDriveHistory = async (req, res) => {
    try {
        const history = await prisma.implementTestDrive.groupBy({
            by: ["implementLeadId"],
            where: buildWhere(req),
            _count: { id: true },
            _max: { createdAt: true },
            orderBy: { _max: { createdAt: "desc" } },
        });
        const data = await Promise.all(history.map(async (item) => {
            const lead = await prisma.implementLead.findUnique({
                where: { id: item.implementLeadId },
                include: { customer: { select: { accountName: true, mobile: true } } },
            });
            return {
                id: lead?.id,
                customerName: lead?.customer?.accountName,
                mobile: lead?.customer?.mobile,
                testDriveCount: item._count.id,
                updatedAt: item._max.createdAt,
            };
        }));
        return res.json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to fetch Implement Test Drive History");
    }
};
export const getImplementTestDriveHistoryByLead = async (req, res) => {
    try {
        const data = await prisma.implementTestDrive.findMany({
            where: {
                implementLeadId: Number(req.params.id),
                franchiseId: getScope(req),
            },
            include: {
                ...testDriveInclude,
                implementLead: { include: { customer: true } },
            },
            orderBy: { createdAt: "desc" },
        });
        return res.json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to fetch Implement Test Drive History Details");
    }
};
//# sourceMappingURL=implementTestDriveController.js.map