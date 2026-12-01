import { useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import RequireLogin from "./components/layout/RequireLogin";
import TestModeBanner from "./components/layout/TestModeBanner";
import { applyRegimeTheme, isLoggedIn } from "./services/applicationState";
import LoginPage from "./test-flow/LoginPage";
import IpvStep from "./test-flow/IpvStep";
import AccountTypeStep from "./test-flow/AccountTypeStep";
import AadhaarStep from "./test-flow/AadhaarStep";
import IdentityStep from "./test-flow/IdentityStep";
import BankProofsStep from "./test-flow/BankProofsStep";
import AddressProofsStep from "./test-flow/AddressProofsStep";
import PersonalNomineeStep from "./test-flow/PersonalNomineeStep";
import SchemeLinkStep from "./test-flow/SchemeLinkStep";

function RequireRmLogin({ children }) {
  return isLoggedIn() ? children : <Navigate to="/" replace />;
}

// rm-portal, TEST MODE: the Relationship Manager's half of the NRI onboarding
// with a fixed sample application (src/demo/demoData.js) -- same steps and
// screens as live, values read-only, third-party checks simulated, nothing
// saved. The video IPV is a real two-way call.
//   RM Login -> Video IPV -> Account type (NRE / NRO) -> Aadhaar check ->
//   Identity -> Bank & proofs -> Address proofs -> Personal & Nominee ->
//   Scheme (+ client signature) -> Send link to client.
// The client link opens client-portal (Review, Email OTP, Payment, Live
// photo, E-sign, Submit).
export default function App() {
  useEffect(() => {
    applyRegimeTheme();
  }, []);

  return (
    <>
      <TestModeBanner />
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/ipv" element={<RequireRmLogin><IpvStep /></RequireRmLogin>} />
        <Route path="/account-type" element={<RequireLogin><AccountTypeStep /></RequireLogin>} />
        <Route path="/:regime/aadhaar" element={<RequireLogin><AadhaarStep /></RequireLogin>} />
        <Route path="/:regime/identity" element={<RequireLogin requireAadhaar><IdentityStep /></RequireLogin>} />
        <Route path="/:regime/bank" element={<RequireLogin requireAadhaar><BankProofsStep /></RequireLogin>} />
        <Route path="/:regime/address" element={<RequireLogin requireAadhaar><AddressProofsStep /></RequireLogin>} />
        <Route path="/:regime/profile" element={<RequireLogin requireAadhaar><PersonalNomineeStep /></RequireLogin>} />
        <Route path="/:regime/scheme" element={<RequireLogin requireAadhaar><SchemeLinkStep /></RequireLogin>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
