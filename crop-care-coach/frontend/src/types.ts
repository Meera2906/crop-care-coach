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

/** Extended disease analysis with severity/stage/treatment */
export interface DiseaseAnalysis {
  disease: string;
  crop: string;
  severity: "Low" | "Medium" | "High";
  stage: "Early" | "Mid" | "Advanced" | "None" | "Unknown";
  confidence: number;
  treatment: string;
  chemicalDetails?: string;
  organicAlternatives?: string;
  environmentalFactors?: string;
  immediateActions?: string;
  prevention: string;
  followUp: string;
  diagnosisId?: string;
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

// ─── Crop Tracker ────────────────────────────────────────────────────────────

export interface CropActivity {
  id: string;
  date: string;   // ISO date string
  type: "Watering" | "Fertilizing" | "Spraying" | "Weeding" | "Harvesting" | "Other";
  note: string;
}

export interface CropDisease {
  id: string;
  date: string;
  name: string;
  severity: "Low" | "Medium" | "High";
  resolved: boolean;
}

export interface CropRecord {
  id: string;
  cropName: string;
  fieldSize?: string;   // e.g. "2 acres"
  sowingDate: string;   // ISO date
  expectedHarvest: string; // ISO date
  diseases: CropDisease[];
  activities: CropActivity[];
  createdAt: string;
}

// ─── Weather ──────────────────────────────────────────────────────────────────

export interface WeatherDay {
  date: string;
  condition: string;
  icon: string;
  tempHigh: number;
  tempLow: number;
  humidity: number;
  rainChance: number;
}

export interface WeatherData {
  city: string;
  temp: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  condition: string;
  icon: string;
  uvIndex: number;
  forecast: WeatherDay[];
}

// ─── Market / Mandi Prices ────────────────────────────────────────────────────

export interface MandiPrice {
  commodity: string;
  variety: string;
  market: string;
  state: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  unit: string;
  date: string;
  trend: "up" | "down" | "stable";
}
