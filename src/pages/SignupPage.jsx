import { useState } from "react";
import { supabase } from "../lib/supabase";
import BrandLogo from "../components/BrandLogo";
import { CheckCircle2, Sparkles, ArrowRight } from "lucide-react";

export default function SignupPage({ onSwitchToLogin }) {
  const [brandName, setBrandName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { brand_name: brandName },
      },
    });

    if (error) setError(error.message);
    setBusy(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Consistent Top Navbar */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <BrandLogo />
          <a
            href="https://visualizer.marckon.com"
            target="_blank"
            rel="noreferrer"
            className="text-xs font-semibold text-[#4F46E5] hover:underline"
          >
            Preview Standee in 3D / AR ↗
          </a>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Left Advertiser Onboarding Pitch */}
        <div className="lg:w-5/12 bg-slate-900 text-white p-8 sm:p-12 flex flex-col justify-between">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-indigo-300 bg-indigo-500/15 border border-indigo-400/25 px-3 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5" /> Launch in Jaipur
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight">
              Put your brand inside high-footfall venues.
            </h1>
            <p className="text-slate-300 text-sm leading-relaxed max-w-md">
              Create your free MARCKON advertiser workspace to upload 9:16
              creatives, preview them in 3D/AR, and launch targeted campaigns
              without billboard overhead.
            </p>
          </div>

          <div className="mt-12 space-y-3.5 border-t border-slate-800 pt-8 text-sm text-slate-300">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
              <span>
                <strong>Step 1:</strong> Create your advertiser account in 30
                seconds
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
              <span>
                <strong>Step 2:</strong> Upload Full HD image or MP4 video
                creatives
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
              <span>
                <strong>Step 3:</strong> Go live across vetted gyms, cafés &
                clinics after review
              </span>
            </div>
          </div>
        </div>

        {/* Right Sign Up Form */}
        <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
            <h2 className="text-2xl font-extrabold text-slate-900">
              Create Advertiser Account
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Set up your brand workspace on{" "}
              <span className="font-medium text-slate-700">
                app.marckon.com
              </span>
              .
            </p>

            <form onSubmit={handleSignup} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Company / Brand Name
                </label>
                <input
                  type="text"
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="e.g., Jaipur Roasters Co."
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-600/15"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Business Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="marketing@yourbrand.com"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-600/15"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Create Password (min. 6 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Choose a strong password"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-600/15"
                />
              </div>

              {error && (
                <div className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#4F46E5] hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl text-sm shadow-sm transition cursor-pointer disabled:opacity-50"
              >
                {busy ? "Creating Workspace..." : "Create Advertiser Account"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-500">
              Already registered?{" "}
              <button
                type="button"
                onClick={onSwitchToLogin}
                className="font-bold text-[#4F46E5] hover:underline cursor-pointer"
              >
                Sign In
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
