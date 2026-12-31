import puppeteer from "puppeteer";
import prisma from "../../lib/prisma.js";
import { getFileUrl } from "../../utils/getFileUrl.js";
import { getFranchiseId, parseId, sendError } from "./utils.js";
const formatCurrency = (amount) => Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});
const numberToWords = (num) => {
    const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
    const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
    const conv = (n) => {
        if (n < 20)
            return ones[n];
        if (n < 100)
            return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
        return ones[Math.floor(n / 100)] + " Hundred" + (n % 100 ? " " + conv(n % 100) : "");
    };
    if (num === 0)
        return "Zero Only";
    const crore = Math.floor(num / 10000000);
    const lakh = Math.floor((num % 10000000) / 100000);
    const thousand = Math.floor((num % 100000) / 1000);
    const rest = num % 1000;
    let r = "";
    if (crore)
        r += conv(crore) + " Crore ";
    if (lakh)
        r += conv(lakh) + " Lakh ";
    if (thousand)
        r += conv(thousand) + " Thousand ";
    if (rest)
        r += conv(rest);
    return r.trim() + " Only";
};
export const generateFranchiseImplementQuotationPdf = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const leadId = parseId(req.params.id);
        if (!leadId)
            return sendError(res, 400, "Invalid lead ID");
        // Franchise-scoped lead lookup
        const lead = await prisma.implementLead.findFirst({
            where: { id: leadId, franchiseId },
            include: {
                customer: true,
                executive: true,
                implementCategory: true,
                implementBrand: true,
                implementModel: true,
                implementVariant: true,
                implementColour: true,
                enquiryTypeMaster: true,
                enquirySourceMaster: true,
            },
        });
        if (!lead) {
            return sendError(res, 404, "Implement lead not found");
        }
        // Company header from the lead's company (franchise's own company)
        const company = lead.companyId
            ? await prisma.company.findFirst({ where: { id: lead.companyId } })
            : null;
        const logoUrl = getFileUrl(company?.logo);
        // ─── Pricing: Ex-Showroom(+GST) + Insurance(+GST) + RTO (sirf select kiya ho tab) ───
        const v = lead.implementVariant;
        const exTaxable = Number(v?.exShowroomPrice) || 0;
        const exShowroomTotal = exTaxable + (exTaxable * (Number(v?.exShowroomTaxPercent) || 0)) / 100;
        const insTaxable = Number(v?.insurance) || 0;
        const insuranceTotal = insTaxable + (insTaxable * (Number(v?.insuranceTaxPercent) || 0)) / 100;
        const rtoSelected = v?.rtoTaxPercent !== null && v?.rtoTaxPercent !== undefined;
        const rtoTotal = rtoSelected ? Number(v?.rtoCharge) || 0 : 0;
        const total = exShowroomTotal + insuranceTotal + rtoTotal;
        const totalInWords = numberToWords(Math.round(total));
        const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Quotation / Programa Invoice</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: Arial, sans-serif; font-size: 9px; color: #000; line-height: 1.2; }
    .header-section { display: flex; align-items: stretch; border: 1px solid #000; margin-bottom: 5px; }
    .company-logo-box { width: 22%; display: flex; align-items: center; justify-content: center; padding: 8px; border-right: 1px solid #000; }
    .company-logo { max-width: 110px; max-height: 110px; object-fit: contain; }
    .company-info { flex: 1; padding: 6px 10px; }
    .company-name { font-size: 14px; font-weight: bold; color: #003399; }
    .company-label { font-weight: bold; color: #003399; }
    .company-details { font-size: 11px; line-height: 1.2; }
    .company-columns { display: flex; gap: 16px; margin-top: 2px; }
    .company-col { flex: 1; }
    .company-col-left { flex: 1.4; }
    .title { text-align: center; font-size: 16pt; font-weight: bold; margin: 10px 0 8px 0; letter-spacing: 1px; }
    .main-table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    .main-table td { border: 1px solid #000; padding: 4px 6px; font-size: 13px; }
    .blue-header { background: #003399; color: #fff; font-weight: bold; text-align: left; }
    .payment-table { width: 100%; border-collapse: collapse; margin: 8px 0 10px 0; }
    .payment-table td { border: 1px solid #000; padding: 6px 8px; font-size: 13px; }
    .payment-header { background: #003399; color: #fff; font-weight: bold; font-size: 15px; }
    .payment-label { width: 35%; font-weight: bold; background: #f8f8f8; }
    .amount-in-words { margin: 10px 0; padding: 10px 12px; border: 1px solid #cc0000; background: #fff5f5; font-size: 11pt; font-family: 'Times New Roman', serif; }
    .amount-in-words strong { color: #cc0000; }
    .quotation-terms { padding: 8px 12px !important; vertical-align: top; font-size: 10px; line-height: 1.4; font-weight: normal; }
    .quotation-terms ol, .quotation-terms ul { margin: 0; padding-left: 20px; }
    .quotation-terms li { margin: 2px 0; }
    .quotation-terms li p, .quotation-terms p { display: inline; margin: 0; }
    .signature-section { margin-top: 25px; display: grid; grid-template-columns: 1fr 1fr; gap: 30px; }
    .signature-box { text-align: center; }
    .signature-line { border-top: 1px solid #000; padding-top: 6px; margin-top: 35px; font-size: 10pt; color: #333; }
    @media print {
      body { padding: 20px 30px; }
      .company-name { color: #003399; }
      .amount-in-words { border-color: #cc0000; background: #fff5f5; }
    }
  </style>
</head>
<body>
  <div class="header-section">
    <div class="company-logo-box">
      ${logoUrl ? `<img src="${logoUrl}" class="company-logo" />` : ""}
    </div>
    <div class="company-info">
      <div class="company-name">${company?.companyName || ""}</div>
      <div class="company-columns">
        <div class="company-col company-col-left">
          <div class="company-details">
            <span class="company-label">Address:</span>
            ${company?.addressLine1 || ""}
            ${company?.city || ""}, ${company?.state || ""} - ${company?.pincode || ""}
          </div>
          <div class="company-details">
            <span class="company-label">Mobile:</span> ${company?.mobileNumber || ""}
          </div>
        </div>
        <div class="company-col">
          <div class="company-details">
            <span class="company-label">Email:</span> ${company?.email || ""}
          </div>
          <div class="company-details">
            <span class="company-label">GST:</span> ${company?.gstNumber || ""}
          </div>
        </div>
      </div>
    </div>
  </div>

  <div class="title">QUOTATION / PROGRAMA INVOICE</div>

  <table class="main-table">
    <tr><td colspan="4" class="blue-header">CUSTOMER DETAILS</td></tr>
    <tr>
      <td><b>Quotation No</b></td>
      <td>${Number(lead.quotationRevision) > 0
            ? `${lead.quotationNo}/R${lead.quotationRevision}`
            : lead.quotationNo || ""}</td>
      <td><b>Name</b></td>
      <td>${lead.customer?.accountName || "-"}</td>
    </tr>
    <tr>
      <td><b>Address</b></td>
      <td colspan="3">${lead.customer?.address1 || "-"}</td>
    </tr>
    <tr>
      <td><b>City</b></td>
      <td>${lead.customer?.city || "-"}</td>
      <td><b>Taluka</b></td>
      <td>${lead.customer?.taluka || "-"}</td>
    </tr>
    <tr>
      <td><b>District</b></td>
      <td>${lead.customer?.district || "-"}</td>
      <td><b>State</b></td>
      <td>${lead.customer?.state || "-"}</td>
    </tr>
    <tr>
      <td><b>Mobile</b></td>
      <td>${lead.customer?.mobile || "-"}</td>
      <td><b>Category</b></td>
      <td>${lead.implementCategory?.categoryName || "-"}</td>
    </tr>
    <tr>
      <td><b>Brand</b></td>
      <td>${lead.implementBrand?.brandName || "-"}</td>
      <td><b>Model</b></td>
      <td>${lead.implementModel?.modelName || "-"}</td>
    </tr>
    <tr>
      <td><b>Variant</b></td>
      <td>${lead.implementVariant?.variantName || "-"}</td>
      <td><b>Colour</b></td>
      <td>${lead.implementColour?.colourName || "-"}</td>
    </tr>
    <tr>
      <td><b>Sales Executive</b></td>
      <td>${lead.executive?.employeeName || "-"}</td>
      <td><b>Position</b></td>
      <td>${lead.executive?.role || "-"}</td>
    </tr>
  </table>

  <table class="main-table">
    <tr>
      <td class="blue-header">DESCRIPTION</td>
      <td class="blue-header" style="text-align:right;">AMOUNT</td>
    </tr>
    <tr>
      <td>EX-showroom price</td>
      <td align="right">${formatCurrency(exShowroomTotal)}</td>
    </tr>
    ${insuranceTotal > 0
            ? `<tr>
             <td>Insurance</td>
             <td align="right">${formatCurrency(insuranceTotal)}</td>
           </tr>`
            : ""}
    ${rtoSelected
            ? `<tr>
             <td>RTO Charge (${v.rtoTaxPercent}%)</td>
             <td align="right">${formatCurrency(rtoTotal)}</td>
           </tr>`
            : ""}
    <tr>
      <td><b>Total</b></td>
      <td align="right"><b>${formatCurrency(total)}</b></td>
    </tr>
  </table>

  <table class="payment-table">
    <tr><td colspan="2" class="payment-header">PAYMENT DETAILS</td></tr>
    <tr><td class="payment-label">Account Holder</td><td>${company?.bankHolderName || ""}</td></tr>
    <tr><td class="payment-label">Bank</td><td>${company?.bankName || ""}</td></tr>
    <tr><td class="payment-label">Account Number</td><td>${company?.accountNumber || ""}</td></tr>
    <tr><td class="payment-label">IFSC</td><td>${company?.ifscCode || ""}</td></tr>
  </table>

  <div class="amount-in-words">
    <strong>Payable Amount:</strong> ${totalInWords}
  </div>

  <table class="main-table">
    <tr>
      <td width="50%"><b>Enquiry Type:</b> ${lead.enquiryTypeMaster?.enquiryType || "-"}</td>
      <td width="50%"><b>Enquiry Source:</b> ${lead.enquirySourceMaster?.enquirySource || "-"}</td>
    </tr>
    <tr><td colspan="2"><b>Terms & Conditions:</b></td></tr>
    <tr>
      <td colspan="2" class="quotation-terms">
        ${company?.quotationTerms || "<p>No quotation terms and conditions added.</p>"}
      </td>
    </tr>
  </table>

  <div class="signature-section">
    <div class="signature-box"><div class="signature-line">Authorized Signature</div></div>
    <div class="signature-box"><div class="signature-line">Customer Signature</div></div>
  </div>
</body>
</html>`;
        const browser = await puppeteer.launch({
            headless: true,
            args: ["--no-sandbox", "--disable-setuid-sandbox"],
        });
        try {
            const page = await browser.newPage();
            await page.setContent(html, { waitUntil: "domcontentloaded" });
            await page.evaluate(async () => {
                await Promise.all(Array.from(document.images).map((img) => img.complete
                    ? Promise.resolve()
                    : new Promise((resolve) => {
                        img.addEventListener("load", resolve);
                        img.addEventListener("error", resolve);
                    })));
            });
            const pdf = await page.pdf({
                format: "A4",
                printBackground: true,
                margin: { top: "0", bottom: "0", left: "0", right: "0" },
            });
            res.setHeader("Content-Type", "application/pdf");
            res.setHeader("Content-Disposition", `inline; filename=implement-quotation-${leadId}-${Date.now()}.pdf`);
            res.setHeader("Content-Length", pdf.length);
            return res.end(pdf);
        }
        finally {
            await browser.close();
        }
    }
    catch (error) {
        console.error("FRANCHISE IMPLEMENT QUOTATION PDF ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to generate implement quotation PDF",
            error: error instanceof Error ? error.message : "Unknown error",
        });
    }
};
//# sourceMappingURL=implementQuotationPdf.js.map