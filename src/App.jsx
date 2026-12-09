import { useState, useEffect } from "react";
import { supabase } from "./lib/supabase";
import { isAdminUser } from "./lib/constants";
import Navbar from "./components/Navbar";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import AdvertiserPage from "./pages/AdvertiserPage";
import AdminPage from "./pages/AdminPage";

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authView, setAuthView] = useState("login");
  const [adminTab, setAdminTab] = useState("screens"); // 'approvals' | 'screens'
  const [counts, setCounts] = useState({ pendingCount: 0, screenCount: 0 });

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-600 flex items-center justify-center text-sm font-medium">
        Loading MARCKON Portal...
      </div>
    );
  }

  if (!session) {
    return authView === "signup" ? (
      <SignupPage onSwitchToLogin={() => setAuthView("login")} />
    ) : (
      <LoginPage onSwitchToSignup={() => setAuthView("signup")} />
    );
  }

  const admin = isAdminUser(session.user.email);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar
        userEmail={session.user.email}
        isAdmin={admin}
        adminTab={adminTab}
        onSelectAdminTab={setAdminTab}
        pendingCount={counts.pendingCount}
        screenCount={counts.screenCount}
      />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {admin ? (
          <AdminPage
            key={adminTab}
            activeTab={adminTab}
            onCountsChange={setCounts}
          />
        ) : (
          <AdvertiserPage user={session.user} />
        )}
      </main>
    </div>
  );
}
