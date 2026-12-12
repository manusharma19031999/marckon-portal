import { getStandeeStatus } from "../lib/constants";
import { Power, PowerOff, Wifi, WifiOff } from "lucide-react";

export default function StandeeStatusBadges({ screen, nowMs }) {
  const status = getStandeeStatus(screen, nowMs);

  if (status.state === "live") {
    return (
      <div className="inline-flex items-center gap-1.5 flex-wrap">
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
          <Power className="w-3 h-3" /> Power: ON
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
          <Wifi className="w-3 h-3" /> Wi-Fi: Live
        </span>
      </div>
    );
  }

  if (status.state === "wifi_disconnected") {
    return (
      <div className="inline-flex items-center gap-1.5 flex-wrap">
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
          <Power className="w-3 h-3" /> Power: ON (Playing Locally)
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">
          <WifiOff className="w-3 h-3" /> Wi-Fi: Disconnected
        </span>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 flex-wrap">
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-full">
        <PowerOff className="w-3 h-3" /> Power: OFF
      </span>
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 px-2 py-0.5 rounded-full">
        <WifiOff className="w-3 h-3" /> Wi-Fi: Offline
      </span>
    </div>
  );
}
