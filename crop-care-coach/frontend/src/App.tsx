import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./lib/auth";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { BottomNav } from "./components/BottomNav";
import { SosButton } from "./components/SosButton";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DiseaseDetectorPage } from "./pages/DiseaseDetectorPage";
import { CropTrackerPage } from "./pages/CropTrackerPage";
import { MarketPage } from "./pages/MarketPage";
import { WeatherPage } from "./pages/WeatherPage";
import { SettingsPage } from "./pages/SettingsPage";
import { DiaryListPage } from "./pages/DiaryListPage";
import { DiaryEntryFormPage } from "./pages/DiaryEntryFormPage";
import { DiaryEntryDetailPage } from "./pages/DiaryEntryDetailPage";
import { CallHistoryPage } from "./pages/CallHistoryPage";

function AppShell() {
  const { user } = useAuth();
  const location = useLocation();
  const isAuth =
    !location.pathname.startsWith("/login") &&
    !location.pathname.startsWith("/register");
  const showNav = user && isAuth;

  return (
    <div className="min-h-screen bg-paper print:min-h-0 print:bg-transparent">
      <Routes>
        {/* Auth */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Main tabs */}
        <Route path="/" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/scan" element={<ProtectedRoute><DiseaseDetectorPage /></ProtectedRoute>} />
        <Route path="/crops" element={<ProtectedRoute><CropTrackerPage /></ProtectedRoute>} />
        <Route path="/market" element={<ProtectedRoute><MarketPage /></ProtectedRoute>} />
        <Route path="/weather" element={<ProtectedRoute><WeatherPage /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

        {/* Legacy / secondary routes */}
        <Route path="/diary" element={<ProtectedRoute><DiaryListPage /></ProtectedRoute>} />
        <Route path="/diary/new" element={<ProtectedRoute><DiaryEntryFormPage /></ProtectedRoute>} />
        <Route path="/diary/:id" element={<ProtectedRoute><DiaryEntryDetailPage /></ProtectedRoute>} />
        <Route path="/calls" element={<ProtectedRoute><CallHistoryPage /></ProtectedRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {showNav && <BottomNav />}
      {showNav && <SosButton />}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}

export default App;
