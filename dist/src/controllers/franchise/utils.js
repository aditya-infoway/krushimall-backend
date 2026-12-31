export const sendError = (res, status, message) => res.status(status).json({ success: false, message });
export const parseId = (value) => {
    const n = Number(value);
    return Number.isInteger(n) && n > 0 ? n : null;
};
export const getFranchiseId = (req) => {
    const id = req.franchise?.id;
    if (!id)
        throw new Error("Franchise not authenticated");
    return Number(id);
};
export const franchiseWhere = (req) => ({
    franchiseId: getFranchiseId(req),
});
export const franchiseData = (req) => ({
    franchiseId: getFranchiseId(req),
});
//# sourceMappingURL=utils.js.map