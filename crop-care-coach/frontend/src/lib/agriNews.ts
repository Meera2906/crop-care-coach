export interface AgriArticle {
  id: string;
  section: "weather" | "market" | "both";
  category: string;
  title: string;
  summary: string;
  body: string[];
  image: string;
  date: string;
  readTime: string;
  source: string;
}

/**
 * Sample editorial articles for the demo news feed.
 * Uses local assets under /public/news/ so cards always load fast and offline-safe.
 */
export const AGRI_ARTICLES: AgriArticle[] = [
  {
    id: "weather-monsoon-1",
    section: "weather",
    category: "Weather Advisory",
    title: "How to time foliar sprays around approaching rain windows",
    summary:
      "Humidity spikes above 80% accelerate fungal spread while rain washes away protective applications within hours.",
    body: [
      "When district forecasts show rain probability above 60% in the next 12 hours, holding off on foliar applications saves both input cost and wash-off loss.",
      "Early mornings with calm winds (under 15 km/h) and dry leaf surfaces give the best window for field work. Check drainage channels before heavy showers to prevent waterlogging around tomato and potato roots.",
      "If humid, cloudy conditions persist for more than 48 hours, inspect the undersides of lower leaves regularly and request an expert review if spots appear.",
    ],
    image: "/news/monsoon-advisory.jpg",
    date: "22 Dec 2026",
    readTime: "3 min read",
    source: "Crop Care Editorial (Sample)",
  },
  {
    id: "weather-leaf-2",
    section: "both",
    category: "Crop Health",
    title: "Five-minute morning leaf check for early blight and spot risk",
    summary:
      "Simple visual checks along lower canopies catch stress earlier when dew and temperature swings trigger disease.",
    body: [
      "Cool nights followed by warm afternoons create heavy morning dew — the exact environment where fungal spores germinate on potato, tomato, and bell pepper leaves.",
      "Walk two rows in each plot twice a week. Look for dark concentric rings, yellow halos, or curling upper shoots. Photograph both sides of an affected leaf in natural daylight.",
      "When unsure about a symptom, avoid guessing pesticide dosages. Use the Scan tool and request an agriculture expert call to verify before spraying.",
    ],
    image: "/news/leaf-care.jpg",
    date: "21 Dec 2026",
    readTime: "2 min read",
    source: "Agronomy Desk (Sample)",
  },
  {
    id: "market-tomato-1",
    section: "market",
    category: "Mandi Pulse",
    title: "Tomato and onion arrivals shape weekly modal prices across southern hubs",
    summary:
      "Understanding min, modal, and max mandi quotes helps farmers decide whether to sell immediately or stagger loads.",
    body: [
      "Modal price reflects the rate at which the majority of produce traded on a given day — making it far more useful than chasing the highest quoted peak price.",
      "Fresh arrivals in major hubs such as Kolar and Lasalgaon often move sharply after unseasonal rain. Compare nearby mandis before committing transport costs.",
      "Grading produce by size and removing damaged fruit before loading consistently moves lots toward the upper half of the daily price band.",
    ],
    image: "/news/mandi-market.jpg",
    date: "22 Dec 2026",
    readTime: "3 min read",
    source: "Market Watch (Sample)",
  },
  {
    id: "market-storage-2",
    section: "market",
    category: "Post-Harvest",
    title: "Reducing post-harvest loss before taking potato lots to mandi",
    summary:
      "Short curing and ventilated grading keep moisture down and protect lot quality during peak winter trading.",
    body: [
      "Packing wet or bruised tubers directly after harvest accelerates rot in transit and pushes buyers toward the lower end of the min-max price range.",
      "Spread harvested potatoes in a shaded, well-ventilated space to dry surface moisture before bagging. Separate cracked tubers for immediate local sale.",
      "Combine clean grading with daily mandi comparison so you have stronger pricing leverage at the auction yard.",
    ],
    image: "/news/monsoon-advisory.jpg",
    date: "20 Dec 2026",
    readTime: "2 min read",
    source: "Post-Harvest Guide (Sample)",
  },
];

export function getArticlesFor(section: "weather" | "market"): AgriArticle[] {
  return AGRI_ARTICLES.filter((a) => a.section === section || a.section === "both");
}
