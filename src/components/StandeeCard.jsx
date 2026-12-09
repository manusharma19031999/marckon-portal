import {
  Monitor,
  Wifi,
  WifiOff,
  ShieldAlert,
  Play,
  Trash2,
} from "lucide-react";

export default function StandeeCard({
  screen,
  screenSlots,
  approvedCreatives,
  onAssignSlot,
  onClearSlot,
}) {
  const filledCount = screenSlots.length;
  const eligibleCreatives = approvedCreatives.filter(
    (c) => c.creative_category !== screen.blocked_host_category,
  );

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3.5">
          <div
            className={`p-3 rounded-xl border ${
              screen.is_online
                ? "bg-indigo-50 text-indigo-600 border-indigo-100"
                : "bg-slate-100 text-slate-400 border-slate-200"
            }`}
          >
            <Monitor className="w-6 h-6" />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-bold text-base text-slate-900">
                {screen.venue_name}
              </h3>
              <span className="font-mono text-xs font-semibold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                {screen.screen_code}
              </span>
              {screen.is_online ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  <Wifi className="w-3 h-3" /> Live
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-full">
                  <WifiOff className="w-3 h-3" /> Offline
                </span>
              )}
            </div>

            <p className="text-xs text-slate-500 mt-1">
              {screen.locality} • APK Pairing Code:{" "}
              <strong className="font-mono text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                {screen.pairing_code}
              </strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 px-3 py-1.5 rounded-lg">
            <ShieldAlert className="w-3.5 h-3.5" />
            Host Block:{" "}
            <strong className="uppercase">
              {screen.blocked_host_category}
            </strong>
          </span>
          <span className="text-xs font-bold text-slate-700 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg">
            {filledCount} / 8 Slots
          </span>
        </div>
      </div>

      {/* 8-Slot Visual Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((slotNum) => {
          const assigned = screenSlots.find((s) => s.slot_number === slotNum);
          const isPlayingNow =
            screen.is_online && screen.active_slot_number === slotNum;

          return (
            <div
              key={slotNum}
              className={`rounded-xl border p-2.5 flex flex-col justify-between min-h-[215px] transition ${
                isPlayingNow
                  ? "border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-600/20"
                  : assigned
                    ? "border-slate-200 bg-slate-50/70"
                    : "border-dashed border-slate-300 bg-white"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-mono font-bold text-slate-500">
                  SLOT #{slotNum}
                </span>
                {isPlayingNow && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 animate-pulse">
                    <Play className="w-2.5 h-2.5 fill-indigo-600" /> LIVE
                  </span>
                )}
              </div>

              {assigned && assigned.creatives ? (
                <div className="space-y-2">
                  <div className="aspect-[9/16] w-full rounded-lg overflow-hidden bg-slate-900 border border-slate-200">
                    {assigned.creatives.media_type === "video" ? (
                      <video
                        src={assigned.creatives.media_url}
                        className="w-full h-full object-cover"
                        muted
                        loop
                        autoPlay
                        playsInline
                      />
                    ) : (
                      <img
                        src={assigned.creatives.media_url}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-slate-900 truncate">
                      {assigned.creatives.brand_name}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">
                      {assigned.creatives.title}
                    </p>
                  </div>
                  <button
                    onClick={() => onClearSlot(assigned.id)}
                    className="w-full inline-flex items-center justify-center gap-1 text-[10px] font-semibold text-rose-600 hover:bg-rose-50 py-1 rounded-md transition cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                </div>
              ) : (
                <div className="flex-1 flex flex-col justify-center items-center text-center">
                  <p className="text-[11px] font-medium text-slate-400 mb-2">
                    Open Slot
                  </p>
                  <select
                    defaultValue=""
                    onChange={(e) =>
                      onAssignSlot(screen, slotNum, e.target.value)
                    }
                    className="w-full bg-white border border-slate-300 hover:border-indigo-400 rounded-lg px-1.5 py-1.5 text-[11px] font-medium text-slate-700 focus:outline-none focus:border-indigo-600 cursor-pointer"
                  >
                    <option value="" disabled>
                      + Assign Ad
                    </option>
                    {eligibleCreatives.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.brand_name} — {c.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
