import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { AuthProvider } from "@/context/AuthContext";
import { ClipRevealProvider } from "@/components/transition/ClipRevealRouter";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HomePage } from "@/pages/HomePage";
import { AuthPage } from "@/pages/AuthPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { WardrobePage } from "@/pages/WardrobePage";

function HomeShell() {
  return (
    <div className="flex min-h-svh flex-col text-foreground">
      <Navbar />
      <div className="flex-1">
        <HomePage />
      </div>
      <Footer />
    </div>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          <ClipRevealProvider>
            {(displayLocation) => (
              <Routes location={displayLocation}>
                <Route path="/" element={<HomeShell />} />
                <Route path="/login" element={<AuthPage initialMode="login" />} />
                <Route path="/signup" element={<AuthPage initialMode="signup" />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/wardrobe" element={<WardrobePage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            )}
          </ClipRevealProvider>
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}

export default App;
