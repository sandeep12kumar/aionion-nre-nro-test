import DEMO from "@demo/demoApplication.json";
import signatureImage from "@demo/assets/signature.png";
import api from "../services/api";

// TEST MODE: the fixed sample application every step shows (read-only). The
// same file fills the PDFs on the test Lambda, so screens and PDFs agree.
export { DEMO, signatureImage };

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// "2026-08-18" -> "18/08/2026"
export const formatDate = (iso) => {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso || "";
};

export const maskAccount = (value) => {
  const s = String(value || "");
  return s.length > 4 ? `${"X".repeat(Math.min(s.length - 4, 8))}${s.slice(-4)}` : s;
};

// The client portal (where the client joins the video IPV and later
// completes the application). Includes its /nri base path.
export function clientPortalUrl() {
  const configured = import.meta.env.VITE_CLIENT_PORTAL_URL;
  const fallback = import.meta.env.DEV ? "http://localhost:5174/nri" : `${window.location.origin}/nri`;
  return String(configured || fallback).replace(/\/+$/, "");
}

// The client link at the end of the RM's flow: the account type and the
// Aadhaar answer travel in the link (there's no database to look them up).
export const clientLinkToken = (accountType, hasAadhaar) => `${accountType.toLowerCase()}-${hasAadhaar ? "aadhaar" : "no-aadhaar"}`;

export function saveBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// Only save real PDFs: if the API address is wrong, the website itself answers with its
// index.html page, which would otherwise be saved as a broken ".pdf".
const NOT_PDF = "The test API sent back a web page instead of a PDF. Reload this page (Ctrl+Shift+R) and try again. If it keeps happening, check VITE_API_BASE_URL in Amplify and redeploy.";
async function savePdf(blob, fileName) {
  if ((await blob.slice(0, 5).text()) !== "%PDF-") {
    const err = new Error(NOT_PDF);
    err.notPdf = true;
    throw err;
  }
  saveBlob(blob, fileName);
}

async function pdfError(err, fallback) {
  if (err.notPdf) return err.message;
  if (!api.defaults.baseURL) return "The test API address (VITE_API_BASE_URL) isn't set for this build.";
  if (err.response?.data instanceof Blob) {
    try {
      return JSON.parse(await err.response.data.text()).message || fallback;
    } catch {
      return fallback;
    }
  }
  return err.response ? fallback : "Couldn't reach the test API. Check your connection and try again.";
}

// The account opening PDF, filled by the test Lambda from the sample application.
export async function downloadApplicationPdf({ accountType, hasAadhaar }) {
  try {
    const { data } = await api.get("/demo/application-pdf", {
      params: { accountType, aadhaar: hasAadhaar ? "yes" : "no" },
      responseType: "blob",
    });
    await savePdf(data, `TEST_${accountType}_${DEMO.identity.pan}.pdf`);
  } catch (err) {
    throw new Error(await pdfError(err, "The application PDF couldn't be generated."));
  }
}

// The video IPV report, built by the test Lambda from the frames saved in the call.
export async function downloadIpvReport(payload) {
  try {
    const { data } = await api.post("/demo/ipv-report", payload, { responseType: "blob" });
    await savePdf(data, `IPV_TEST_${DEMO.identity.pan}.pdf`);
  } catch (err) {
    throw new Error(await pdfError(err, "The IPV report couldn't be generated."));
  }
}
