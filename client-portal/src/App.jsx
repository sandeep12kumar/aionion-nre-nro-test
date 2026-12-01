import { useEffect } from "react";
import { Route, Routes } from "react-router-dom";
import RequireLogin from "./components/layout/RequireLogin";
import TestModeBanner from "./components/layout/TestModeBanner";
import { applyRegimeTheme } from "./services/applicationState";
import ContinuePage from "./test-flow/ContinuePage";
import IpvLinkPage from "./test-flow/IpvLinkPage";
import ReviewStep from "./test-flow/ReviewStep";
import EmailVerificationStep from "./test-flow/EmailVerificationStep";
import PaymentStep from "./test-flow/PaymentStep";
import PaymentCompleteStep from "./steps/06-scheme-payment/PaymentCompleteStep";
import LivePhotoStep from "./test-flow/LivePhotoStep";
import EsignStep from "./test-flow/EsignStep";
import SubmitStep from "./test-flow/SubmitStep";

// client-portal, TEST MODE: the client's half of the NRI onboarding with the
// fixed sample application -- same steps and screens as live, values
// read-only, OTP / payment / e-sign simulated, nothing saved or sent.
//   /ipv/:token       the video IPV (a real two-way call with the RM portal)
//   /continue/:token  the client link from the RM portal's last step
//   Review -> One factor verification (email OTP) -> Payment -> Live photo ->
//   E-sign (Aadhaar holders) -> Submit
export default function App() {
  useEffect(() => {
    applyRegimeTheme();
  }, []);

  return (
    <>
      <TestModeBanner />
      <Routes>
        <Route path="/" element={<ContinuePage />} />
        <Route path="/continue/:token" element={<ContinuePage />} />
        <Route path="/ipv/:token" element={<IpvLinkPage />} />
        <Route path="/:regime/review" element={<RequireLogin><ReviewStep /></RequireLogin>} />
        <Route path="/:regime/verify-email" element={<RequireLogin><EmailVerificationStep /></RequireLogin>} />
        <Route path="/:regime/payment" element={<RequireLogin><PaymentStep /></RequireLogin>} />
        <Route path="/:regime/payment-complete" element={<RequireLogin><PaymentCompleteStep /></RequireLogin>} />
        <Route path="/:regime/photo" element={<RequireLogin><LivePhotoStep /></RequireLogin>} />
        <Route path="/:regime/esign" element={<RequireLogin><EsignStep /></RequireLogin>} />
        <Route path="/:regime/submit" element={<RequireLogin><SubmitStep /></RequireLogin>} />
        <Route path="*" element={<ContinuePage />} />
      </Routes>
    </>
  );
}
