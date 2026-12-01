import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import OnboardingShell from "../components/layout/OnboardingShell";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import StepFooter from "../components/layout/StepFooter";
import LivenessCapture from "../components/ui/LivenessCapture";
import { CheckCircleIcon } from "../components/ui/icons";
import { getBasePath, getProgress, setProgress } from "../services/applicationState";
import { DEMO, livePhotoImage } from "../demo/demoData";
import { nextStepPath } from "../steps/stepsConfig";
import { LiveNote } from "./ui";

// Live photo with the liveness check and the GPS location (the same camera
// component as live). TEST MODE: the photo stays in this browser -- nothing
// is uploaded. Testers without a camera can use the sample photo.
export default function LivePhotoStep() {
  const navigate = useNavigate();
  const [photo, setPhoto] = useState(() => getProgress().photo || null); // { url?, latitude, longitude, accuracy, sample }
  const [preview, setPreview] = useState(null);
  const [showCamera, setShowCamera] = useState(false);

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const handleCapture = (file, meta) => {
    setShowCamera(false);
    const url = URL.createObjectURL(file);
    setPreview(url);
    const value = { latitude: meta.location.latitude, longitude: meta.location.longitude, accuracy: meta.location.accuracy ?? null, sample: false };
    setPhoto(value);
    setProgress({ photo: value });
  };

  const useSample = () => {
    const value = { latitude: DEMO.testLocation.latitude, longitude: DEMO.testLocation.longitude, accuracy: DEMO.testLocation.accuracy, sample: true };
    setPreview(null);
    setPhoto(value);
    setProgress({ photo: value });
  };

  const image = preview || (photo?.sample ? livePhotoImage : null);

  return (
    <OnboardingShell currentStepId="photo">
      <Card className="p-8">
        <p className="text-xs font-semibold tracking-wide text-pink-500">FACE VERIFICATION</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">Live photo capture</h2>
        <p className="mt-1 text-sm text-slate-500">
          Look at the camera for a 2-second clip — only you should be in the frame. The clearest frame is used as your photo.
          Your location is recorded at capture time, so allow location and camera access when prompted.
        </p>

        <form onSubmit={(e) => { e.preventDefault(); navigate(nextStepPath("photo")); }} className="mt-8 space-y-5">
          <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center">
            {photo ? (
              <>
                {image ? (
                  <img src={image} alt="Your live photo" className="h-40 rounded-xl border border-slate-200 object-cover" />
                ) : (
                  <CheckCircleIcon className="h-14 w-14 text-emerald-500" />
                )}
                <p className="text-sm font-semibold text-slate-800">{photo.sample ? "Sample photo used (test mode)" : "Live photo captured"}</p>
                <div className="space-y-1 text-sm text-slate-600">
                  <p className="font-semibold">Capture location (GPS){photo.sample ? " — test location" : ""}</p>
                  <p>Latitude: {Number(photo.latitude).toFixed(6)}</p>
                  <p>Longitude: {Number(photo.longitude).toFixed(6)}</p>
                  {photo.accuracy != null && <p>Accuracy: {Math.round(Number(photo.accuracy))} m</p>}
                  <a className="text-brand-blue underline" href={`https://www.google.com/maps?q=${photo.latitude},${photo.longitude}`} target="_blank" rel="noreferrer">View location on map</a>
                </div>
                <Button type="button" variant="outline" onClick={() => setShowCamera(true)}>Retake photo</Button>
              </>
            ) : (
              <>
                <p className="text-sm text-slate-500">No photo captured yet</p>
                <Button type="button" onClick={() => setShowCamera(true)}>Start liveness check</Button>
                <button type="button" className="text-xs font-semibold text-slate-500 hover:text-slate-700" onClick={useSample}>
                  No camera? Use the sample photo (test mode)
                </button>
              </>
            )}
          </div>
          <LiveNote>the photo, its liveness check and the GPS location are uploaded and printed on page 4 of the application form.</LiveNote>
          <StepFooter onBack={() => navigate(`${getBasePath()}/review`)} submitLabel="Continue" disabled={!photo} />
        </form>
      </Card>

      {showCamera && <LivenessCapture title="Capture live photo" onCapture={handleCapture} onClose={() => setShowCamera(false)} />}
    </OnboardingShell>
  );
}
