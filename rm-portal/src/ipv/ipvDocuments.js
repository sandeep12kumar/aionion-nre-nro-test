// The documents the client shows in the video IPV, in the order the RM asks
// for them -- same list as server/services/ipv/ipvDocuments.js.
export const IPV_DOCUMENTS = [
  { type: "passport_front", label: "Passport - front", instruction: "Hold the photo page of your passport up to the camera." },
  { type: "passport_back", label: "Passport - back", instruction: "Show the last page of your passport (the address page)." },
  { type: "pan_card", label: "PAN card", instruction: "Hold the front of your PAN card up to the camera." },
  { type: "foreign_id", label: "Foreign ID proof", instruction: "Show your foreign ID or address proof (e.g. OCI card or driving licence)." },
  { type: "signature", label: "Signature", instruction: "Sign on a white paper and hold it up to the camera." },
  { type: "session_frame", label: "Live session photo", instruction: "Look directly at the camera with your face clearly visible for the live session photo." },
];
