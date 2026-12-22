import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./lib/auth";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AdminRoute } from "./components/AdminRoute";
import { AppSidebar, BottomNav, MobileTopBar } from "./components/BottomNav";
import { SosButton } from "./components/SosButton";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { AdminLoginPage } from "./pages/AdminLoginPage";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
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
  const isAuthPage =
    location.pathname.startsWith("/login") ||
    location.pathname.startsWith("/register") ||
    location.pathname.startsWith("/admin");
  const showShell = Boolean(user && !isAuthPage);

  return (
    <div className="min-h-screen bg-paper print:min-h-0 print:bg-transparent">
      {showShell && <AppSidebar />}
      {showShell && <MobileTopBar />}

      <main className={showShell ? "lg:pl-60" : ""}>
        <Routes>
          {/* Auth */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Admin console */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminRoute><AdminDashboardPage /></AdminRoute>} />

          {/* Main routes */}
          <Route path="/" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/scan" element={<ProtectedRoute><DiseaseDetectorPage /></ProtectedRoute>} />
          <Route path="/diary" element={<ProtectedRoute><DiaryListPage /></ProtectedRoute>} />
          <Route path="/diary/new" element={<ProtectedRoute><DiaryEntryFormPage /></ProtectedRoute>} />
          <Route path="/diary/:id" element={<ProtectedRoute><DiaryEntryDetailPage /></ProtectedRoute>} />
          <Route path="/calls" element={<ProtectedRoute><CallHistoryPage /></ProtectedRoute>} />

          {/* Farm tools & account */}
          <Route path="/crops" element={<ProtectedRoute><CropTrackerPage /></ProtectedRoute>} />
          <Route path="/market" element={<ProtectedRoute><MarketPage /></ProtectedRoute>} />
          <Route path="/weather" element={<ProtectedRoute><WeatherPage /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {showShell && <BottomNav />}
      {showShell && <SosButton />}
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
