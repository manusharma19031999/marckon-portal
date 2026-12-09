import { useState } from "react";
import { supabase } from "../lib/supabase";
import BrandLogo from "../components/BrandLogo";
import { ArrowRight, ShieldCheck, BarChart3, MonitorPlay } from "lucide-react";

export default function LoginPage({ onSwitchToSignup }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) setError(error.message);
    setBusy(false);
  };

  const handleForgotPassword = async () => {
    setError("");
    setInfo("");
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError(
        'Enter your work email above first, then click "Forgot password?".',
      );
      return;
    }

    setBusy(true);

    const { data: exists, error: rpcError } = await supabase.rpc(
      "check_email_exists",
      {
        lookup_email: cleanEmail,
      },
    );

    if (rpcError) {
      setError(rpcError.message);
      setBusy(false);
      return;
    }

    if (!exists) {
      setError("No account found with this email.");
      setBusy(false);
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${window.location.origin}/`,
    });

    if (error) {
      setError(error.message);
    } else {
      setInfo(
        `Password reset link sent to ${cleanEmail}. Check your inbox (and spam folder).`,
      );
    }
    setBusy(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Consistent Top Navbar */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <BrandLogo />
          <a
            href="https://marckon.com"
            className="text-xs font-semibold text-slate-600 hover:text-[#4F46E5]"
          >
            ← Back to marckon.com
          </a>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Left Brand Panel */}
        <div className="lg:w-5/12 bg-[#4F46E5] text-white p-8 sm:p-12 flex flex-col justify-between">
          <div className="space-y-4">
            <span className="inline-block text-xs font-semibold uppercase tracking-widest bg-white/15 border border-white/25 px-3 py-1 rounded-full">
              Contextual DOOH Network
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight">
              Welcome back to your campaign console.
            </h1>
            <p className="text-indigo-100 text-sm leading-relaxed max-w-md">
              Monitor live Proof-of-Play telemetry, manage your 9:16 standee
              creatives, and track real-world impressions across Jaipur venues.
            </p>
          </div>

          <div className="mt-12 space-y-4 border-t border-white/20 pt-8 text-sm">
            <div className="flex items-center gap-3">
              <MonitorPlay className="w-5 h-5 text-indigo-200 shrink-0" />
              <span>
                43″ Vertical 1080×1920 Digital Standees in Vetted Venues
              </span>
            </div>
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-indigo-200 shrink-0" />
              <span>Strict Host-Side Category Protection & Brand Safety</span>
            </div>
            <div className="flex items-center gap-3">
              <BarChart3 className="w-5 h-5 text-indigo-200 shrink-0" />
              <span>Verified Real-Time Proof-of-Play Telemetry</span>
            </div>
          </div>
        </div>

        {/* Right Login Form */}
        <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
            <h2 className="text-2xl font-extrabold text-slate-900">
              Sign in to MARCKON
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Enter your advertiser or administrator credentials.
            </p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Work Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@brand.com"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-600/15"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={busy}
                    className="text-xs font-semibold text-[#4F46E5] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-600/15"
                />
              </div>

              {error && (
                <div className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
                  {error}
                </div>
              )}

              {info && (
                <div className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                  {info}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#4F46E5] hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl text-sm shadow-sm transition cursor-pointer disabled:opacity-50"
              >
                {busy ? "Please wait..." : "Sign In to Portal"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-500">
              New brand on MARCKON?{" "}
              <button
                type="button"
                onClick={onSwitchToSignup}
                className="font-bold text-[#4F46E5] hover:underline cursor-pointer"
              >
                Create Advertiser Account
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
