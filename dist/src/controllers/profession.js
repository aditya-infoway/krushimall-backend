import prisma from "../lib/prisma.js";
// Franchise route par id set hoti hai, admin route par null
const getScope = (req) => req.franchiseScopeId ?? null;
const fail = (res, error, message) => {
    console.log(error);
    return res.status(500).json({ success: false, message });
};
const notFound = (res) => res.status(404).json({ success: false, message: "Profession not found" });
const findOwn = (req) => prisma.profession.findFirst({
    where: { id: Number(req.params.id), franchiseId: getScope(req) },
});
export const createProfession = async (req, res) => {
    try {
        const data = await prisma.profession.create({
            data: {
                profession: req.body.profession,
                status: req.body.status || "ACTIVE",
                franchiseId: getScope(req),
            },
        });
        return res.status(201).json({ success: true, data, message: "Profession created successfully" });
    }
    catch (error) {
        return fail(res, error, "Failed to create profession");
    }
};
export const getProfessions = async (req, res) => {
    try {
        const data = await prisma.profession.findMany({
            where: { franchiseId: getScope(req) },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to fetch professions");
    }
};
export const getProfessionById = async (req, res) => {
    try {
        const data = await findOwn(req);
        if (!data)
            return notFound(res);
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to fetch profession");
    }
};
export const updateProfession = async (req, res) => {
    try {
        const record = await findOwn(req);
        if (!record)
            return notFound(res);
        const data = await prisma.profession.update({
            where: { id: record.id },
            data: { profession: req.body.profession, status: req.body.status },
        });
        return res.status(200).json({ success: true, data, message: "Profession updated successfully" });
    }
    catch (error) {
        return fail(res, error, "Failed to update profession");
    }
};
export const deleteProfession = async (req, res) => {
    try {
        const record = await findOwn(req);
        if (!record)
            return notFound(res);
        await prisma.profession.delete({ where: { id: record.id } });
        return res.status(200).json({ success: true, message: "Profession deleted successfully" });
    }
    catch (error) {
        return fail(res, error, "Failed to delete profession");
    }
};
export const toggleProfessionStatus = async (req, res) => {
    try {
        const record = await findOwn(req);
        if (!record)
            return notFound(res);
        const data = await prisma.profession.update({
            where: { id: record.id },
            data: { status: record.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" },
        });
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to update status");
    }
};
//# sourceMappingURL=profession.js.map