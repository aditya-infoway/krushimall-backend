// src/middleware/excelUpload.ts
import multer from "multer";
const excelMimeTypes = [
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // .xlsx
    "application/vnd.ms-excel", // .xls
    "text/csv",
    "application/csv",
];
export const excelUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
    fileFilter: (_req, file, cb) => {
        const ok = excelMimeTypes.includes(file.mimetype) ||
            /\.(xlsx|xls|csv)$/i.test(file.originalname);
        if (ok)
            cb(null, true);
        else
            cb(new Error("Only Excel files (.xlsx, .xls, .csv) are allowed"));
    },
});
//# sourceMappingURL=excelUpload.js.map