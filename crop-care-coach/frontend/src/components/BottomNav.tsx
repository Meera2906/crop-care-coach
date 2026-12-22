import { NavLink } from "react-router-dom";
import { useAuth } from "../lib/auth";
import {
  BrandMark,
  DiaryIcon,
  HomeIcon,
  MarketIcon,
  PhoneIcon,
  ScanIcon,
  SettingsIcon,
  ShieldAlertIcon,
  SproutIcon,
  WeatherIcon,
} from "./Icons";

const PRIMARY_LINKS = [
  { to: "/", label: "Home", icon: HomeIcon, end: true },
  { to: "/scan", label: "Scan Leaf", icon: ScanIcon },
  { to: "/diary", label: "Field Diary", icon: DiaryIcon },
  { to: "/calls", label: "Call History", icon: PhoneIcon },
];

const TOOL_LINKS = [
  { to: "/crops", label: "Crop Tracker", icon: SproutIcon },
  { to: "/market", label: "Mandi Prices", icon: MarketIcon },
  { to: "/weather", label: "Weather", icon: WeatherIcon },
];

const MOBILE_TABS = [
  { to: "/", label: "Home", icon: HomeIcon, end: true },
  { to: "/diary", label: "Diary", icon: DiaryIcon },
  { to: "/scan", label: "Scan", icon: ScanIcon, primary: true },
  { to: "/calls", label: "Calls", icon: PhoneIcon },
  { to: "/settings", label: "Account", icon: SettingsIcon },
];

export function AppSidebar() {
  const { user } = useAuth();

  return (
    <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-60 bg-white border-r border-sage-200 z-30 print:hidden">
      <div className="flex items-center gap-2.5 px-5 h-16 border-b border-sage-200">
        <BrandMark size={26} />
        <span className="font-display font-bold text-[15px] text-ink">Crop Care Coach</span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Main navigation">
        <div className="space-y-1">
          <p className="section-label px-3 mb-2">Advisory</p>
          {PRIMARY_LINKS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-leaf-50 text-leaf-700 font-semibold"
                    : "text-ink/70 hover:bg-sage-50 hover:text-ink"
                }`
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>

        <div className="space-y-1">
          <p className="section-label px-3 mb-2">Farm Tools</p>
          {TOOL_LINKS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-leaf-50 text-leaf-700 font-semibold"
                    : "text-ink/70 hover:bg-sage-50 hover:text-ink"
                }`
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
        {user?.role === "ADMIN" && (
          <div className="space-y-1">
            <p className="section-label px-3 mb-2">Operations</p>
            <NavLink
              to="/admin"
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink/70 hover:bg-sage-50 hover:text-ink transition-colors"
            >
              <ShieldAlertIcon size={18} />
              <span>Admin Console</span>
            </NavLink>
          </div>
        )}
      </nav>

      <div className="border-t border-sage-200 p-3">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2 transition-colors ${
              isActive ? "bg-leaf-50 text-leaf-700" : "text-ink/75 hover:bg-sage-50"
            }`
          }
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-leaf-600 font-display text-xs font-semibold text-white">
            {(user?.name ?? "F").slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{user?.name ?? "Farmer"}</p>
            <p className="truncate text-[11px] text-ink/50">Settings &amp; data</p>
          </div>
        </NavLink>
      </div>
    </aside>
  );
}

export function MobileTopBar() {
  return (
    <header className="lg:hidden sticky top-0 z-20 flex items-center justify-between px-4 h-14 bg-white/95 backdrop-blur border-b border-sage-200 print:hidden">
      <div className="flex items-center gap-2">
        <BrandMark size={22} />
        <span className="font-display font-bold text-sm text-ink">Crop Care Coach</span>
      </div>
      <NavLink
        to="/calls"
        aria-label="Call history"
        className="inline-flex items-center gap-1.5 rounded-lg border border-sage-200 px-2.5 py-1.5 text-xs font-medium text-ink/75 hover:bg-sage-50"
      >
        <PhoneIcon size={14} />
        <span>Calls</span>
      </NavLink>
    </header>
  );
}

export function BottomNav() {
  return (
    <nav
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-sage-200 print:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Bottom navigation"
    >
      <div className="mx-auto grid grid-cols-5 items-end max-w-md px-1">
        {MOBILE_TABS.map(({ to, label, icon: Icon, end, primary }) =>
          primary ? (
            <NavLink
              key={to}
              to={to}
              className="flex flex-col items-center justify-center pb-1.5 -mt-4"
              aria-label="Scan a leaf"
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-full shadow-md transition-colors ${
                      isActive
                        ? "bg-leaf-700 text-white ring-4 ring-leaf-100"
                        : "bg-leaf-600 text-white ring-4 ring-paper"
                    }`}
                  >
                    <Icon size={22} />
                  </span>
                  <span
                    className={`mt-1 font-display text-[10px] font-semibold ${
                      isActive ? "text-leaf-700" : "text-ink/60"
                    }`}
                  >
                    {label}
                  </span>
                </>
              )}
            </NavLink>
          ) : (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `tab-item ${isActive ? "tab-item-active" : "tab-item-inactive"}`
              }
            >
              <Icon size={20} />
              <span>{label}</span>
            </NavLink>
          )
        )}
      </div>
    </nav>
  );
}
