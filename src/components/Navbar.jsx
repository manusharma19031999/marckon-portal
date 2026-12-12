import { supabase } from "../lib/supabase";
import BrandLogo from "./BrandLogo";
import {
  LogOut,
  Monitor,
  Clock,
  CheckCircle2,
  Layers,
  ExternalLink,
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
  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      {/* Row 1: Top Header (Logo + Role Badge on Left | Desktop Nav in Center | Sign Out on Right) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand Logo & Role Pill */}
        <div className="flex items-center gap-2.5 shrink-0">
          <BrandLogo />
          <span
            className={`hidden sm:inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
              isAdmin
                ? "bg-indigo-50 text-[#4F46E5] border border-indigo-200"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {isAdmin ? "Admin Console" : "Advertiser Portal"}
          </span>
        </div>

        {/* Center Navigation Tabs (Desktop md+ only for both Admin & Advertiser) */}
        {isAdmin ? (
          <nav className="hidden md:flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => onSelectAdminTab("screens")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                adminTab === "screens"
                  ? "bg-white text-[#4F46E5] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              Our Screens
              <span className="text-[10px] bg-indigo-100 text-[#4F46E5] px-1.5 py-0.2 rounded-full">
                {screenCount}
              </span>
            </button>

            <button
              onClick={() => onSelectAdminTab("pending")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                adminTab === "pending"
                  ? "bg-white text-[#4F46E5] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              Approvals
              {pendingCount > 0 && (
                <span className="text-[10px] bg-amber-500 text-white px-1.5 py-0.2 rounded-full font-bold">
                  {pendingCount}
                </span>
              )}
            </button>

            <button
              onClick={() => onSelectAdminTab("approved")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                adminTab === "approved"
                  ? "bg-white text-[#4F46E5] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Approved Library
            </button>

            <button
              onClick={() => onSelectAdminTab("advertisers")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                adminTab === "advertisers"
                  ? "bg-white text-[#4F46E5] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Advertisers
            </button>
          </nav>
        ) : (
          <nav className="hidden md:flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => onSelectAdvertiserTab("creatives")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                advertiserTab === "creatives"
                  ? "bg-white text-[#4F46E5] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              My Creatives
            </button>

            <button
              onClick={() => onSelectAdvertiserTab("screens")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                advertiserTab === "screens"
                  ? "bg-white text-[#4F46E5] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              My Screens
              <span className="text-[10px] bg-indigo-100 text-[#4F46E5] px-1.5 py-0.2 rounded-full">
                {advertiserScreenCount}
              </span>
            </button>
          </nav>
        )}

        {/* Right User Info & Sign Out */}
        <div className="flex items-center gap-3 shrink-0">
          {!isAdmin && (
            <a
              href="https://visualizer.marckon.com"
              target="_blank"
              rel="noreferrer"
              className="hidden lg:inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#4F46E5] transition"
            >
              3D/AR Preview <ExternalLink className="w-3 h-3" />
            </a>
          )}
          <span className="hidden md:inline-block text-xs text-slate-500 max-w-[180px] truncate">
            {userEmail}
          </span>
          <button
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-rose-600 bg-white border border-slate-200 hover:border-rose-200 px-3 py-1.5 rounded-lg transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Row 2 (Mobile Only < md): Admin 2x2 Tab Grid OR Advertiser 2-Column Tab Bar */}
      {isAdmin ? (
        <div className="md:hidden border-t border-slate-100 bg-slate-50/90 px-4 py-2">
          <nav className="grid grid-cols-2 gap-1.5 bg-slate-200/70 p-1 rounded-xl">
            <button
              onClick={() => onSelectAdminTab("screens")}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                adminTab === "screens"
                  ? "bg-white text-[#4F46E5] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Monitor className="w-3.5 h-3.5 shrink-0" />
              <span>Our Screens</span>
              <span className="text-[10px] bg-indigo-100 text-[#4F46E5] px-1.5 py-0.2 rounded-full">
                {screenCount}
              </span>
            </button>

            <button
              onClick={() => onSelectAdminTab("pending")}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                adminTab === "pending"
                  ? "bg-white text-[#4F46E5] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>Approvals</span>
              {pendingCount > 0 && (
                <span className="text-[10px] bg-amber-500 text-white px-1.5 py-0.2 rounded-full font-bold">
                  {pendingCount}
                </span>
              )}
            </button>

            <button
              onClick={() => onSelectAdminTab("approved")}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                adminTab === "approved"
                  ? "bg-white text-[#4F46E5] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>Approved Library</span>
            </button>

            <button
              onClick={() => onSelectAdminTab("advertisers")}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                adminTab === "advertisers"
                  ? "bg-white text-[#4F46E5] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>Advertisers</span>
            </button>
          </nav>
        </div>
      ) : (
        <div className="md:hidden border-t border-slate-100 bg-slate-50/90 px-4 py-2">
          <nav className="grid grid-cols-2 gap-1.5 bg-slate-200/70 p-1 rounded-xl">
            <button
              onClick={() => onSelectAdvertiserTab("creatives")}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition cursor-pointer ${
                advertiserTab === "creatives"
                  ? "bg-white text-[#4F46E5] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              My Creatives
            </button>

            <button
              onClick={() => onSelectAdvertiserTab("screens")}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition cursor-pointer ${
                advertiserTab === "screens"
                  ? "bg-white text-[#4F46E5] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              My Screens
              <span className="text-[10px] bg-indigo-100 text-[#4F46E5] px-1.5 py-0.2 rounded-full">
                {advertiserScreenCount}
              </span>
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
