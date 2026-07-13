import type { MandiPrice } from "../types";

const API_KEY = import.meta.env.VITE_DATAGOVIN_KEY ?? "";
// data.gov.in commodity prices resource
const RESOURCE_ID = "9ef84268-d588-465a-a308-a864a43d0070";
const BASE = "https://api.data.gov.in/resource";

export async function fetchMandiPrices(
  commodity?: string,
  state?: string,
  limit = 30
): Promise<MandiPrice[]> {
  if (!API_KEY) return getMockMandiPrices(commodity, state);

  const params = new URLSearchParams({
    "api-key": API_KEY,
    format: "json",
    limit: String(limit),
    ...(commodity ? { "filters[commodity]": commodity } : {}),
    ...(state ? { "filters[state]": state } : {}),
  });

  try {
    const res = await fetch(`${BASE}/${RESOURCE_ID}?${params}`);
    if (!res.ok) return getMockMandiPrices(commodity, state);
    const data = await res.json();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (data.records ?? []).map((r: any) => ({
      commodity: r.commodity ?? r.Commodity,
      variety: r.variety ?? r.Variety ?? "Common",
      market: r.market ?? r.Market,
      state: r.state ?? r.State,
      minPrice: parseFloat(r.min_price ?? r.Min_Price ?? "0"),
      maxPrice: parseFloat(r.max_price ?? r.Max_Price ?? "0"),
      modalPrice: parseFloat(r.modal_price ?? r.Modal_Price ?? "0"),
      unit: "₹/Quintal",
      date: r.arrival_date ?? r.Arrival_Date ?? new Date().toISOString().slice(0, 10),
      trend: "stable" as const,
    }));
  } catch {
    return getMockMandiPrices(commodity, state);
  }
}

export function getMockMandiPrices(
  filterCommodity?: string,
  filterState?: string
): MandiPrice[] {
  const today = new Date().toISOString().slice(0, 10);

  const base: MandiPrice[] = [
    { commodity: "Rice",       variety: "Common",     market: "Nizamabad",   state: "Telangana",    minPrice: 1850, maxPrice: 2100, modalPrice: 1980, unit: "₹/Quintal", date: today, trend: "up" },
    { commodity: "Wheat",      variety: "Sharbati",   market: "Indore",      state: "Madhya Pradesh",minPrice: 2150, maxPrice: 2400, modalPrice: 2280, unit: "₹/Quintal", date: today, trend: "stable" },
    { commodity: "Cotton",     variety: "Long Staple",market: "Akola",       state: "Maharashtra",  minPrice: 6200, maxPrice: 6900, modalPrice: 6550, unit: "₹/Quintal", date: today, trend: "up" },
    { commodity: "Tomato",     variety: "Local",      market: "Kolar",       state: "Karnataka",    minPrice: 800,  maxPrice: 1400, modalPrice: 1100, unit: "₹/Quintal", date: today, trend: "down" },
    { commodity: "Onion",      variety: "Red",        market: "Lasalgaon",   state: "Maharashtra",  minPrice: 1200, maxPrice: 2000, modalPrice: 1600, unit: "₹/Quintal", date: today, trend: "up" },
    { commodity: "Soybean",    variety: "Yellow",     market: "Latur",       state: "Maharashtra",  minPrice: 4100, maxPrice: 4500, modalPrice: 4300, unit: "₹/Quintal", date: today, trend: "stable" },
    { commodity: "Maize",      variety: "Hybrid",     market: "Davangere",   state: "Karnataka",    minPrice: 1550, maxPrice: 1800, modalPrice: 1670, unit: "₹/Quintal", date: today, trend: "up" },
    { commodity: "Potato",     variety: "Jyoti",      market: "Agra",        state: "Uttar Pradesh",minPrice: 900,  maxPrice: 1250, modalPrice: 1080, unit: "₹/Quintal", date: today, trend: "down" },
    { commodity: "Chilli",     variety: "Teja",       market: "Guntur",      state: "Andhra Pradesh",minPrice: 8500, maxPrice: 12000, modalPrice: 10200, unit: "₹/Quintal", date: today, trend: "up" },
    { commodity: "Groundnut",  variety: "Bold",       market: "Rajkot",      state: "Gujarat",      minPrice: 5100, maxPrice: 5800, modalPrice: 5500, unit: "₹/Quintal", date: today, trend: "stable" },
    { commodity: "Turmeric",   variety: "Finger",     market: "Erode",       state: "Tamil Nadu",   minPrice: 7200, maxPrice: 8500, modalPrice: 7900, unit: "₹/Quintal", date: today, trend: "up" },
    { commodity: "Sugarcane",  variety: "Co 86032",   market: "Kolhapur",    state: "Maharashtra",  minPrice: 290,  maxPrice: 310,  modalPrice: 300,  unit: "₹/Quintal", date: today, trend: "stable" },
  ];

  return base.filter((p) => {
    if (filterCommodity && !p.commodity.toLowerCase().includes(filterCommodity.toLowerCase())) return false;
    if (filterState && !p.state.toLowerCase().includes(filterState.toLowerCase())) return false;
    return true;
  });
}

export const COMMODITIES = [
  "Rice", "Wheat", "Cotton", "Tomato", "Onion", "Soybean",
  "Maize", "Potato", "Chilli", "Groundnut", "Turmeric", "Sugarcane",
];

export const STATES = [
  "Andhra Pradesh", "Gujarat", "Karnataka", "Kerala", "Madhya Pradesh",
  "Maharashtra", "Punjab", "Rajasthan", "Tamil Nadu", "Telangana",
  "Uttar Pradesh", "West Bengal",
];
