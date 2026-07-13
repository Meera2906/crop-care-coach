export interface User {
  id: string;
  name: string;
  phone: string;
  role: "FARMER" | "EXPERT" | "ADMIN";
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Diagnosis {
  id: string;
  label: string;
  crop: string;
  condition: string;
  confidence: number;
  lowConfidence: boolean;
  advisoryKey: string;
  createdAt: string;
}

export interface DiagnosisResult {
  diagnosis: Diagnosis;
  routeToExpert: boolean;
}

export interface DiaryEntry {
  id: string;
  cropName: string;
  note: string;
  imageUrl?: string | null;
  diagnosisId?: string | null;
  diagnosis?: Diagnosis | null;
  createdAt: string;
}

export type CallType = "AUTOMATED_ADVISORY" | "LIVE_EXPERT";
export type CallStatus = "QUEUED" | "IN_PROGRESS" | "COMPLETED" | "FAILED";

export interface CallLog {
  id: string;
  type: CallType;
  status: CallStatus;
  language: string;
  simulated: boolean;
  transcript?: string | null;
  diagnosis?: Diagnosis | null;
  createdAt: string;
}
