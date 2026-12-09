import { supabase } from "../lib/supabase";
import BrandLogo from "./BrandLogo";
import { ExternalLink, LogOut } from "lucide-react";

export default function Navbar({
  userEmail,
  isAdmin,
  adminTab,
  onSelectAdminTab,
  pendingCount = 0,
  screenCount = 0,
}) {
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <BrandLogo href={null} badgeText={isAdmin ? "Admin" : "Advertiser"} />

          {isAdmin && (
            <nav className="flex items-center gap-6 h-16">
              <button
                type="button"
                onClick={() => onSelectAdminTab("approvals")}
                className={`relative h-full inline-flex items-center gap-2 text-sm font-semibold transition cursor-pointer ${
                  adminTab === "approvals"
                    ? "text-[#4F46E5]"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Approvals
                {pendingCount > 0 && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    {pendingCount}
                  </span>
                )}
                {adminTab === "approvals" && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#4F46E5] rounded-full" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onSelectAdminTab("screens")}
                className={`relative h-full inline-flex items-center gap-2 text-sm font-semibold transition cursor-pointer ${
                  adminTab === "screens"
                    ? "text-[#4F46E5]"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Our Screens
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {screenCount}
                </span>
                {adminTab === "screens" && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#4F46E5] rounded-full" />
                )}
              </button>
            </nav>
          )}
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <a
            href="https://visualizer.marckon.com"
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[#4F46E5] hover:bg-indigo-50 border border-indigo-200 px-3.5 py-2 rounded-lg transition"
          >
            3D / AR Visualizer <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <span className="text-xs font-medium text-slate-500 hidden lg:inline">
            {userEmail}
          </span>

          <button
            onClick={() => supabase.auth.signOut()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 text-slate-500" /> Sign Out
          </button>
        </div>
      </div>
    </header>
  );
}
