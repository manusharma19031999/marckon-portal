import { useState, useEffect, useMemo } from "react";
import { getStandeeStatus, SLOT_DURATION_SEC } from "../lib/constants";
import StandeeStatusBadges from "./StandeeStatusBadges";
import { X, WifiOff, PowerOff, MapPin, MonitorPlay, Radio } from "lucide-react";

export default function LiveStandeeMirrorModal({
  screen,
  slots,
  currentUserId,
  onClose,
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [manualIndex, setManualIndex] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const activePlaylist = useMemo(() => {
    return (slots || [])
      .filter((s) => s.creatives && s.creatives.approval_status === "approved")
      .sort((a, b) => a.slot_number - b.slot_number);
  }, [slots]);

  const status = getStandeeStatus(screen, nowMs);
  const slotDurSec = screen?.active_slot_duration_sec || SLOT_DURATION_SEC;

  useEffect(() => {
    if (!activePlaylist.length) return;
    const interval = setInterval(() => {
      setManualIndex(null);
    }, slotDurSec * 1000);
    return () => clearInterval(interval);
  }, [activePlaylist.length, slotDurSec]);

  const baseIndex = useMemo(() => {
    if (!activePlaylist.length || !screen?.active_slot_number) return 0;
    const found = activePlaylist.findIndex(
      (s) => s.slot_number === screen.active_slot_number,
    );
    return found === -1 ? 0 : found;
  }, [activePlaylist, screen?.active_slot_number]);

  const elapsedSlots =
    screen?.slot_started_at && status.isWifiLive
      ? Math.max(
          0,
          Math.floor(
            (nowMs - new Date(screen.slot_started_at).getTime()) /
              (slotDurSec * 1000),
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
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs overflow-y-auto flex items-start md:items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="my-auto bg-white border border-slate-200 rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl flex flex-col md:flex-row"
      >
        {/* Left / Top: Large Realistic 9:16 Portrait Standee Live Mirror */}
        <div className="md:w-1/2 bg-slate-900 p-6 flex flex-col items-center justify-center">
          <div className="w-[220px] sm:w-[255px] aspect-[9/16] bg-black rounded-[24px] border-[6px] border-slate-800 shadow-2xl overflow-hidden relative flex items-center justify-center">
            {status.state === "wifi_disconnected" ? (
              <div className="text-center px-5 space-y-2.5">
                <WifiOff className="w-8 h-8 text-amber-400 mx-auto" />
                <p className="text-xs font-bold text-amber-300">
                  Power ON • Playing Ads Locally
                </p>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Your campaign continues running from local storage. Live
                  preview is paused due to venue Wi-Fi disconnect; Proof-of-Play
                  logs will sync automatically.
                </p>
              </div>
            ) : !status.isWifiLive ? (
              <div className="text-center px-5 space-y-2">
                <PowerOff className="w-8 h-8 text-rose-400 mx-auto" />
                <p className="text-xs font-bold text-slate-200">
                  Display Powered Off
                </p>
                <p className="text-[11px] text-slate-400">
                  Live preview will resume automatically once the venue display
                  is back online.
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
            Full HD Portrait Display • Up to {SLOT_DURATION_SEC}s / Slot
          </div>
        </div>

        {/* Right / Bottom: Live Loop Breakdown & Venue Info */}
        <div className="md:w-1/2 p-5 sm:p-6 flex flex-col justify-between min-w-0">
          <div className="min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-lg font-extrabold text-slate-900">
                  {screen.venue_name}
                </h3>
                <div className="mt-1.5">
                  <StandeeStatusBadges screen={screen} nowMs={nowMs} />
                </div>
                <p className="text-xs text-slate-500 mt-2 flex items-center gap-1 flex-wrap">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{screen.city_area}</span>
                  <span>•</span>
                  <span>
                    ID:{" "}
                    <span className="font-mono font-semibold">
                      {screen.screen_code}
                    </span>
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Active Loop Sequence ({activePlaylist.length} Active Slot
                  {activePlaylist.length === 1 ? "" : "s"})
                </span>
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {activePlaylist.map((slot, idx) => {
                  const cr = slot.creatives;
                  const mine = cr.advertiser_id === currentUserId;
                  const playingNow =
                    status.isWifiLive &&
                    currentSlot?.slot_number === slot.slot_number;

                  return (
                    <div
                      key={slot.slot_number}
                      onClick={() => setManualIndex(idx)}
                      className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 cursor-pointer transition ${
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
                            <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-[#4F46E5] font-bold text-[10px]">
                              Your Ad
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 font-semibold text-[10px]">
                              {cr.brand_name}
                            </span>
                          )}
                        </div>
                        <p className="text-slate-600 truncate mt-0.5">
                          {mine
                            ? cr.title
                            : `${cr.brand_category.toUpperCase()} Category`}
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

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
            {/* <span className="text-[11px] text-slate-400">
              Empty slots & completed less 15s videos advance automatically.
            </span> */}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              Close Mirror
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
