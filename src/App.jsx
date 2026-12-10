import { useState, useEffect } from "react";
import { supabase } from "./lib/supabase";
import { isAdminUser } from "./lib/constants";
import Navbar from "./components/Navbar";
import BrandLogo from "./components/BrandLogo";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import AdvertiserPage from "./pages/AdvertiserPage";
import AdminPage from "./pages/AdminPage";

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authView, setAuthView] = useState("login");
  const [isRecovering, setIsRecovering] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [recoveryMsg, setRecoveryMsg] = useState("");
  const [adminTab, setAdminTab] = useState("screens");
  const [advertiserTab, setAdvertiserTab] = useState("creatives");
  const [counts, setCounts] = useState({ pendingCount: 0, screenCount: 0 });
  const [advertiserScreenCount, setAdvertiserScreenCount] = useState(0);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      if (event === "PASSWORD_RECOVERY") {
        setIsRecovering(true);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setRecoveryMsg("");
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setRecoveryMsg(error.message);
    } else {
      setNewPassword("");
      setIsRecovering(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-600 flex items-center justify-center text-sm font-medium">
        Loading MARCKON Portal...
      </div>
    );
  }

  if (isRecovering) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <header className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center">
            <BrandLogo />
          </div>
        </header>
        <div className="flex-1 flex items-center justify-center p-6">
          <form
            onSubmit={handleUpdatePassword}
            className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 shadow-sm space-y-4"
          >
            <h2 className="text-xl font-extrabold text-slate-900">
              Set New Password
            </h2>
            <p className="text-xs text-slate-500">
              Choose a new password (minimum 6 characters) for your MARCKON
              account.
            </p>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#4F46E5]"
            />
            {recoveryMsg && (
              <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 p-2.5 rounded-lg">
                {recoveryMsg}
              </p>
            )}
            <button
              type="submit"
              className="w-full bg-[#4F46E5] hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl text-sm cursor-pointer"
            >
              Save New Password & Continue
            </button>
          </form>
        </div>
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
        advertiserTab={advertiserTab}
        onSelectAdvertiserTab={setAdvertiserTab}
        pendingCount={counts.pendingCount}
        screenCount={counts.screenCount}
        advertiserScreenCount={advertiserScreenCount}
      />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {admin ? (
          <AdminPage
            key={adminTab}
            activeTab={adminTab}
            onCountsChange={setCounts}
          />
        ) : (
          <AdvertiserPage
            user={session.user}
            activeTab={advertiserTab}
            onAssignedScreensCount={setAdvertiserScreenCount}
          />
        )}
      </main>
    </div>
  );
}
