import DEMO from "@demo/demoApplication.json";
import livePhotoImage from "@demo/assets/live-photo.jpg";
import api from "../services/api";

// TEST MODE: the fixed sample application every step shows (read-only). The
// same file fills the PDFs on the test Lambda, so screens and PDFs agree.
export { DEMO, livePhotoImage };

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

// The account opening PDF, filled by the test Lambda from the sample application.
export async function downloadApplicationPdf({ accountType, hasAadhaar }) {
  try {
    const { data } = await api.get("/demo/application-pdf", {
      params: { accountType, aadhaar: hasAadhaar ? "yes" : "no" },
      responseType: "blob",
    });
    saveBlob(data, `TEST_${accountType}_${DEMO.identity.pan}.pdf`);
  } catch (err) {
    if (!api.defaults.baseURL) throw new Error("The test API address (VITE_API_BASE_URL) isn't set for this build.");
    throw new Error(err.response ? "The application PDF couldn't be generated." : "Couldn't reach the test API. Check your connection and try again.");
  }
}
