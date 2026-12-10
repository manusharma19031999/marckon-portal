import { useState, useEffect, useMemo } from "react";
import { isScreenLive, SLOT_DURATION_SEC } from "../lib/constants";
import { X, Wifi, WifiOff, MapPin, MonitorPlay, Radio } from "lucide-react";

export default function LiveStandeeMirrorModal({
  screen,
  slots,
  currentUserId,
  onClose,
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [manualIndex, setManualIndex] = useState(null);

  // Tick every 1 second so live status & timer stay exact
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Build ordered list of active filled slots on this standee
  const activePlaylist = useMemo(() => {
    return (slots || [])
      .filter((s) => s.creatives && s.creatives.approval_status === "approved")
      .sort((a, b) => a.slot_number - b.slot_number);
  }, [slots]);

  const live = isScreenLive(screen, nowMs);

  // Clear any manual slot click every 15s so the mirror stays locked to the live loop
  useEffect(() => {
    if (!activePlaylist.length) return;
    const interval = setInterval(() => {
      setManualIndex(null);
    }, SLOT_DURATION_SEC * 1000);
    return () => clearInterval(interval);
  }, [activePlaylist.length]);

  const baseIndex = useMemo(() => {
    if (!activePlaylist.length || !screen?.active_slot_number) return 0;
    const found = activePlaylist.findIndex(
      (s) => s.slot_number === screen.active_slot_number,
    );
    return found === -1 ? 0 : found;
  }, [activePlaylist, screen?.active_slot_number]);

  const elapsedSlots =
    screen?.slot_started_at && live
      ? Math.max(
          0,
          Math.floor(
            (nowMs - new Date(screen.slot_started_at).getTime()) /
              (SLOT_DURATION_SEC * 1000),
          ),
        )
      : 0;

  const activeIndex =
    manualIndex !== null
      ? manualIndex % Math.max(1, activePlaylist.length)
      : (baseIndex + elapsedSlots) % Math.max(1, activePlaylist.length);

  const currentSlot = activePlaylist[activeIndex] || null;
  const currentCreative = currentSlot?.creatives || null;
  const isOwnCreative = currentCreative?.advertiser_id === currentUserId;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl flex flex-col md:flex-row">
        {/* Left: Realistic 9:16 Portrait Standee Live Mirror */}
        <div className="md:w-1/2 bg-slate-900 p-6 flex flex-col items-center justify-center">
          <div className="w-[240px] sm:w-[260px] aspect-[9/16] bg-black rounded-[24px] border-[6px] border-slate-800 shadow-2xl overflow-hidden relative flex items-center justify-center">
            {!live ? (
              <div className="text-center px-5 space-y-2">
                <WifiOff className="w-8 h-8 text-slate-500 mx-auto" />
                <p className="text-xs font-bold text-slate-300">
                  Standee Currently Offline
                </p>
                <p className="text-[11px] text-slate-500">
                  Live mirror will resume automatically as soon as the venue
                  standee powers back on.
                </p>
              </div>
            ) : currentCreative ? (
              <>
                {currentCreative.media_type === "video" ? (
                  <video
                    key={currentCreative.id}
                    src={currentCreative.media_url}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img
                    key={currentCreative.id}
                    src={currentCreative.media_url}
                    alt={currentCreative.title}
                    className="w-full h-full object-cover"
                  />
                )}

                {/* Top Overlay Pill inside Standee Frame */}
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500 text-white shadow">
                    <Radio className="w-2.5 h-2.5 animate-pulse" />
                    LIVE SLOT #{currentSlot.slot_number}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-black/65 text-white">
                    {isOwnCreative ? "Your Brand" : "Co-Advertiser"}
                  </span>
                </div>
              </>
            ) : (
              <div className="text-center px-5">
                <MonitorPlay className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                <p className="text-xs text-slate-400">
                  Standee Online • No active slots assigned
                </p>
              </div>
            )}
          </div>

          <div className="mt-3 text-[11px] text-slate-400 font-medium">
            Live Portrait Display • {SLOT_DURATION_SEC}s Continuous Loop
          </div>
        </div>

        {/* Right: Live Loop Breakdown & Venue Info */}
        <div className="md:w-1/2 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {screen.venue_name}
                  </h3>
                  {live ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                      <Wifi className="w-3 h-3" /> Live Now
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 px-2 py-0.5 rounded-full">
                      <WifiOff className="w-3 h-3" /> Offline
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {screen.city_area} • ID:{" "}
                  <span className="font-mono font-semibold">
                    {screen.screen_code}
                  </span>
                </p>
              </div>

              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Active Loop Sequence ({activePlaylist.length} Filled Slot
                  {activePlaylist.length === 1 ? "" : "s"})
                </span>
                <span className="text-[11px] text-slate-400">
                  {activePlaylist.length * SLOT_DURATION_SEC}s full cycle
                </span>
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {activePlaylist.map((slot, idx) => {
                  const cr = slot.creatives;
                  const mine = cr.advertiser_id === currentUserId;
                  const playingNow =
                    live && currentSlot?.slot_number === slot.slot_number;

                  return (
                    <div
                      key={slot.slot_number}
                      onClick={() => setManualIndex(idx)}
                      className={`p-2.5 rounded-xl border text-xs flex items-center justify-between cursor-pointer transition ${
                        playingNow
                          ? "bg-indigo-50 border-[#4F46E5] ring-1 ring-[#4F46E5]/20"
                          : "bg-slate-50 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-700">
                            Slot #{slot.slot_number}
                          </span>
                          {mine ? (
                            <span className="px-1.5 py-0.2 rounded bg-indigo-100 text-[#4F46E5] font-bold text-[10px]">
                              Your Ad
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.2 rounded bg-slate-200 text-slate-600 font-semibold text-[10px]">
                              {cr.brand_name}
                            </span>
                          )}
                        </div>
                        <p className="text-slate-600 truncate mt-0.5">
                          {mine
                            ? cr.title
                            : `${cr.brand_category.toUpperCase()} Spot (${SLOT_DURATION_SEC}s)`}
                        </p>
                      </div>

                      {playingNow && (
                        <span className="shrink-0 text-[10px] font-bold text-[#4F46E5] bg-white px-2 py-0.5 rounded-full border border-indigo-200">
                          ▶ Playing
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[11px] text-slate-400">
              Empty slots are automatically skipped on hardware.
            </span>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              Close Mirror
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
