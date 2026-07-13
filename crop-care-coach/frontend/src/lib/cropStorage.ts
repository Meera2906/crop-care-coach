import type { CropRecord, CropActivity, CropDisease } from "../types";

const KEY = "ccc_crops";

export function getCrops(): CropRecord[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as CropRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveCrops(crops: CropRecord[]): void {
  localStorage.setItem(KEY, JSON.stringify(crops));
}

export function addCrop(
  data: Omit<CropRecord, "id" | "diseases" | "activities" | "createdAt">
): CropRecord {
  const crops = getCrops();
  const newCrop: CropRecord = {
    ...data,
    id: crypto.randomUUID(),
    diseases: [],
    activities: [],
    createdAt: new Date().toISOString(),
  };
  saveCrops([...crops, newCrop]);
  return newCrop;
}

export function updateCrop(id: string, patch: Partial<CropRecord>): void {
  const crops = getCrops().map((c) => (c.id === id ? { ...c, ...patch } : c));
  saveCrops(crops);
}

export function deleteCrop(id: string): void {
  saveCrops(getCrops().filter((c) => c.id !== id));
}

export function addActivity(cropId: string, activity: Omit<CropActivity, "id">): void {
  const crops = getCrops().map((c) => {
    if (c.id !== cropId) return c;
    return {
      ...c,
      activities: [
        ...c.activities,
        { ...activity, id: crypto.randomUUID() },
      ],
    };
  });
  saveCrops(crops);
}

export function addDisease(cropId: string, disease: Omit<CropDisease, "id">): void {
  const crops = getCrops().map((c) => {
    if (c.id !== cropId) return c;
    return {
      ...c,
      diseases: [
        ...c.diseases,
        { ...disease, id: crypto.randomUUID() },
      ],
    };
  });
  saveCrops(crops);
}

export function resolveDisease(cropId: string, diseaseId: string): void {
  const crops = getCrops().map((c) => {
    if (c.id !== cropId) return c;
    return {
      ...c,
      diseases: c.diseases.map((d) =>
        d.id === diseaseId ? { ...d, resolved: true } : d
      ),
    };
  });
  saveCrops(crops);
}

/** Days until harvest — negative if past */
export function daysUntilHarvest(crop: CropRecord): number {
  const harvest = new Date(crop.expectedHarvest);
  const today = new Date();
  return Math.round((harvest.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

/** Progress percentage 0-100 from sowing to harvest */
export function cropProgress(crop: CropRecord): number {
  const sowing = new Date(crop.sowingDate).getTime();
  const harvest = new Date(crop.expectedHarvest).getTime();
  const today = Date.now();
  if (today <= sowing) return 0;
  if (today >= harvest) return 100;
  return Math.round(((today - sowing) / (harvest - sowing)) * 100);
}

export const CROP_NAMES = [
  "Rice", "Wheat", "Cotton", "Tomato", "Onion", "Soybean",
  "Maize", "Potato", "Chilli", "Groundnut", "Turmeric", "Sugarcane",
  "Bajra", "Jowar", "Arhar (Tur)", "Moong", "Urad", "Mustard",
];

export const CROP_HARVEST_DAYS: Record<string, number> = {
  "Rice": 120, "Wheat": 120, "Cotton": 160, "Tomato": 80,
  "Onion": 100, "Soybean": 100, "Maize": 100, "Potato": 90,
  "Chilli": 150, "Groundnut": 110, "Turmeric": 240, "Sugarcane": 360,
  "Bajra": 85, "Jowar": 115, "Arhar (Tur)": 150, "Moong": 65,
  "Urad": 70, "Mustard": 110,
};

export const ACTIVITY_TYPES: CropActivity["type"][] = [
  "Watering", "Fertilizing", "Spraying", "Weeding", "Harvesting", "Other",
];
