import type { CareRecipient, CaregiverProfile } from "@/lib/types";
import { ahMuayCareProfile } from "@/lib/ah-muay-care-profile";

export const mockCaregiver: CaregiverProfile = {
  id: "caregiver-default",
  name: "",
  circleId: "circle-tan",
  language: "en",
};

export const mockPatients: CareRecipient[] = [
  {
    id: "recipient-ah-muay",
    name: "Ah Muay",
    age: 78,
    context: "Mild dementia, recent fall, rehab follow-up",
    address: "Toa Payoh, Singapore",
    careCircleId: "circle-tan",
    relationship: "Mother",
    country: "Singapore",
    phone: "+65 8123 4567",
    careProfile: ahMuayCareProfile
  },
  {
    id: "recipient-grandma",
    name: "Grandma",
    age: 78,
    context: "Hypertension, lives alone with weekly helper",
    address: "Bedok, Singapore",
    careCircleId: "circle-tan",
    relationship: "Grandmother",
    country: "Singapore",
  },
];
