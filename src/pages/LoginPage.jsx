import { useState } from "react";
import { supabase } from "../lib/supabase";
import {
  ArrowRight,
  ArrowLeft,
  MonitorPlay,
  BarChart3,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";

export default function LoginPage() {
  const [mode, setMode] = useState("login"); // 'login' | 'forgot'
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setInfoMessage("");
    setLoading(true);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInError) {
      setError(signInError.message);
    }
    setLoading(false);
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError("");
    setInfoMessage("");
    setLoading(true);

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: `${window.location.origin}/`,
      },
    );

    if (resetError) {
      setError(resetError.message);
    } else {
      setInfoMessage(
        "Password reset link sent! Check your inbox to set a new password.",
      );
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      {/* Top Bar */}
      <header className="h-16 bg-white border-b border-slate-200/80 px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#4F46E5] text-white font-extrabold text-sm flex items-center justify-center shadow-2xs">
            M
          </div>
          <span className="font-extrabold text-slate-900 tracking-tight text-base">
            MARCKON
          </span>
        </div>

        <a
          href="https://marckon.com"
          className="text-xs font-medium text-slate-500 hover:text-slate-900 transition"
        >
          ← Back to marckon.com
        </a>
      </header>

      {/* Main Split Body */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Indigo Brand Column */}
        <div className="lg:col-span-5 bg-[#4338CA] text-white px-8 sm:px-12 py-12 lg:py-16 flex flex-col justify-between">
          <div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-widest px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-indigo-100">
              Contextual DOOH Network
            </span>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight mt-6">
              Welcome back to your campaign console.
            </h1>

            <p className="text-sm text-indigo-100/90 leading-relaxed mt-4 max-w-md">
              Monitor live Proof-of-Play telemetry, manage your Full HD standee
              creatives, and track real-world impressions across Jaipur venues.
            </p>
          </div>

          <div className="mt-10 pt-8 border-t border-white/15 space-y-4 text-xs sm:text-sm font-medium text-indigo-50">
            <div className="flex items-center gap-3">
              <MonitorPlay className="w-4 h-4 text-indigo-200 shrink-0" />
              <span>Vertical Full HD Digital Standees in Vetted Venues</span>
            </div>
            <div className="flex items-center gap-3">
              <BarChart3 className="w-4 h-4 text-indigo-200 shrink-0" />
              <span>Verified Real-Time Proof-of-Play Telemetry</span>
            </div>
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-4 h-4 text-indigo-200 shrink-0" />
              <span>Strict Host-Side Category Protection & Brand Safety</span>
            </div>
          </div>
        </div>

        {/* Right Login Form Column */}
        <div className="lg:col-span-7 flex items-center justify-center px-4 sm:px-8 py-12">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 sm:p-9 shadow-2xs">
            {mode === "login" ? (
              <form onSubmit={handleLogin} className="space-y-5">
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                    Sign in to MARCKON
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Enter the credentials provided by the Marckon team.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Work Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="brand@company.com"
                    className="w-full bg-[#EEF4FF] border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-[#4F46E5]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot");
                        setError("");
                        setInfoMessage("");
                      }}
                      className="text-xs font-semibold text-[#4F46E5] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full bg-[#EEF4FF] border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-[#4F46E5]"
                  />
                </div>

                {error && (
                  <div className="text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 rounded-xl p-3">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#4338CA] hover:bg-indigo-800 text-white font-semibold py-3 rounded-xl text-sm shadow-2xs transition cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Signing in..." : "Sign In to Portal"}
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="pt-2 text-center">
                  <p className="text-xs text-slate-500">
                    New brand looking to advertise?{" "}
                    <a
                      href="https://marckon.com/advertise"
                      target="_blank"
                      rel="noreferrer"
                      className="font-bold text-[#4F46E5] hover:underline"
                    >
                      Request a Media Plan →
                    </a>
                  </p>
                </div>
              </form>
            ) : (
              <form onSubmit={handleForgotPassword} className="space-y-5">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError("");
                    setInfoMessage("");
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
                </button>

                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                    Reset your password
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Enter your registered email to receive a password recovery
                    link.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Registered Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="brand@company.com"
                    className="w-full bg-[#EEF4FF] border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-[#4F46E5]"
                  />
                </div>

                {error && (
                  <div className="text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 rounded-xl p-3">
                    {error}
                  </div>
                )}

                {infoMessage && (
                  <div className="text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl p-3 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{infoMessage}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#4338CA] hover:bg-indigo-800 text-white font-semibold py-3 rounded-xl text-sm shadow-2xs transition cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Sending Link..." : "Send Recovery Link"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
