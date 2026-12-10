import { supabase } from "../lib/supabase";
import BrandLogo from "./BrandLogo";
import {
  LogOut,
  Monitor,
  Clock,
  CheckCircle2,
  ExternalLink,
  Layers,
  Users,
} from "lucide-react";

export default function Navbar({
  userEmail,
  isAdmin,
  adminTab,
  onSelectAdminTab,
  advertiserTab,
  onSelectAdvertiserTab,
  pendingCount = 0,
  screenCount = 0,
  advertiserScreenCount = 0,
}) {
  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Left Brand Identity */}
        <div className="flex items-center gap-4">
          <BrandLogo />
          <span className="hidden md:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-[#4F46E5] border border-indigo-100">
            {isAdmin ? "Admin Console" : "Advertiser Portal"}
          </span>
        </div>

        {/* Center Navigation Tabs */}
        {isAdmin ? (
          <nav className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80 overflow-x-auto">
            <button
              onClick={() => onSelectAdminTab("screens")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                adminTab === "screens"
                  ? "bg-white text-[#4F46E5] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              Our Screens
              <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[11px] bg-slate-200/80 text-slate-700">
                {screenCount}
              </span>
            </button>

            <button
              onClick={() => onSelectAdminTab("pending")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                adminTab === "pending"
                  ? "bg-white text-[#4F46E5] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              Approvals
              {pendingCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[11px] bg-amber-100 text-amber-800 font-bold">
                  {pendingCount}
                </span>
              )}
            </button>

            <button
              onClick={() => onSelectAdminTab("approved")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                adminTab === "approved"
                  ? "bg-white text-[#4F46E5] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Approved Library
            </button>

            <button
              onClick={() => onSelectAdminTab("advertisers")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                adminTab === "advertisers"
                  ? "bg-white text-[#4F46E5] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Advertisers
            </button>
          </nav>
        ) : (
          <nav className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80">
            <button
              onClick={() => onSelectAdvertiserTab("creatives")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                advertiserTab === "creatives"
                  ? "bg-white text-[#4F46E5] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              My Creatives
            </button>

            <button
              onClick={() => onSelectAdvertiserTab("screens")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                advertiserTab === "screens"
                  ? "bg-white text-[#4F46E5] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              My Screens
              <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[11px] bg-indigo-100 text-[#4F46E5] font-bold">
                {advertiserScreenCount}
              </span>
            </button>
          </nav>
        )}

        {/* Right Utility Links & Sign Out */}
        <div className="flex items-center gap-3">
          {!isAdmin && (
            <a
              href="https://visualizer.marckon.com"
              target="_blank"
              rel="noreferrer"
              className="hidden lg:inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#4F46E5] px-2.5 py-1.5 rounded-lg hover:bg-slate-50 transition"
            >
              3D/AR Preview
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          <span className="hidden xl:inline text-xs text-slate-500 max-w-[160px] truncate">
            {userEmail}
          </span>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 text-slate-500" />
            Sign Out
          </button>
        </div>
      </div>
    </header>
  );
}
