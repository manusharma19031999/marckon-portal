import {
  Monitor,
  Wifi,
  WifiOff,
  ShieldAlert,
  ChevronRight,
  MapPin,
} from "lucide-react";

export default function ScreenSummaryCard({ screen, filledSlots, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(screen.id)}
      className="w-full text-left bg-white border border-slate-200 hover:border-[#4F46E5] rounded-2xl p-5 shadow-2xs hover:shadow-md transition group cursor-pointer flex flex-col justify-between gap-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`p-2.5 rounded-xl border ${
              screen.is_online
                ? "bg-indigo-50 text-[#4F46E5] border-indigo-100"
                : "bg-slate-100 text-slate-400 border-slate-200"
            }`}
          >
            <Monitor className="w-5 h-5" />
          </div>
          <div>
            <span className="font-mono text-xs font-bold text-slate-500">
              {screen.screen_code}
            </span>
            <h3 className="font-bold text-base text-slate-900 group-hover:text-[#4F46E5] transition">
              {screen.venue_name}
            </h3>
          </div>
        </div>

        {screen.is_online ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full shrink-0">
            <Wifi className="w-3 h-3" /> Live
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-full shrink-0">
            <WifiOff className="w-3 h-3" /> Offline
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5 text-xs text-slate-500">
        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span>{screen.locality}</span>
        <span className="mx-1">•</span>
        <span>
          PIN:{" "}
          <strong className="font-mono text-slate-700">
            {screen.pairing_code}
          </strong>
        </span>
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-md uppercase">
            <ShieldAlert className="w-3 h-3" /> Block:{" "}
            {screen.blocked_host_category}
          </span>
          <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-md">
            {filledSlots} / 8 Slots
          </span>
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] group-hover:translate-x-0.5 transition">
          Manage Slots <ChevronRight className="w-4 h-4" />
        </span>
      </div>
    </button>
  );
}
