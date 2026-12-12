import { useState, useEffect, useCallback } from "react";
import { supabase } from "../lib/supabase";
import { BRAND_CATEGORIES, SLOT_DURATION_SEC } from "../lib/constants";
import { generateCreativeReportPdf } from "../utils/generateReportPdf";
import LiveStandeeMirrorModal from "../components/LiveStandeeMirrorModal";
import StandeeStatusBadges from "../components/StandeeStatusBadges";
import {
  Upload,
  CheckCircle2,
  Clock,
  XCircle,
  PauseCircle,
  Trash2,
  FileText,
  Monitor,
  MapPin,
  Play,
  BarChart3,
} from "lucide-react";

export default function AdvertiserPage({
  user,
  activeTab = "creatives",
  onAssignedScreensCount,
}) {
  const brandName = user.user_metadata?.brand_name || user.email.split("@")[0];

  const [title, setTitle] = useState("");
  const [brandCategory, setBrandCategory] = useState("supplement");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const [creatives, setCreatives] = useState([]);
  const [logs, setLogs] = useState([]);
  const [myScreens, setMyScreens] = useState([]);
  const [screenSlotsMap, setScreenSlotsMap] = useState({});
  const [selectedMirrorScreen, setSelectedMirrorScreen] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 3000);
    return () => clearInterval(timer);
  }, []);

  const loadAdvertiserData = useCallback(async () => {
    const { data: myCreatives } = await supabase
      .from("creatives")
      .select("*")
      .eq("advertiser_id", user.id)
      .order("created_at", { ascending: false });

    const creativeList = myCreatives || [];
    setCreatives(creativeList);

    const creativeIds = creativeList.map((c) => c.id);
    if (creativeIds.length > 0) {
      const [{ data: popLogs }, { data: mySlotLinks }, { data: allScreens }] =
        await Promise.all([
          supabase
            .from("proof_of_play_logs")
            .select(
              "id, creative_id, screen_id, slot_number, duration_sec, played_at",
            )
            .in("creative_id", creativeIds)
            .order("played_at", { ascending: false })
            .limit(5000),
          supabase
            .from("screen_slots")
            .select("screen_id")
            .in("creative_id", creativeIds),
          supabase.from("screens").select("*").order("venue_name"),
        ]);

      const screenLookup = Object.fromEntries(
        (allScreens || []).map((s) => [s.id, s]),
      );
      const enrichedLogs = (popLogs || []).map((log) => ({
        ...log,
        screens: screenLookup[log.screen_id] || null,
      }));
      setLogs(enrichedLogs);

      const uniqueScreenIds = [
        ...new Set((mySlotLinks || []).map((r) => r.screen_id)),
      ];
      onAssignedScreensCount?.(uniqueScreenIds.length);

      if (uniqueScreenIds.length > 0) {
        const assignedScreenRows = (allScreens || []).filter((s) =>
          uniqueScreenIds.includes(s.id),
        );
        setMyScreens(assignedScreenRows);

        const { data: allSlotsForScreens } = await supabase
          .from("screen_slots")
          .select(
            "screen_id, slot_number, creative_id, creatives(id, title, brand_name, brand_category, media_url, media_type, approval_status, advertiser_id, duration_sec)",
          )
          .in("screen_id", uniqueScreenIds)
          .order("slot_number");

        const grouped = {};
        for (const row of allSlotsForScreens || []) {
          if (!grouped[row.screen_id]) grouped[row.screen_id] = [];
          grouped[row.screen_id].push(row);
        }
        setScreenSlotsMap(grouped);
      } else {
        setMyScreens([]);
        setScreenSlotsMap({});
      }
    } else {
      setLogs([]);
      setMyScreens([]);
      setScreenSlotsMap({});
      onAssignedScreensCount?.(0);
    }
  }, [user.id, onAssignedScreensCount]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadAdvertiserData();
    });

    const channel = supabase
      .channel("advertiser-live-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "screens" },
        () => {
          loadAdvertiserData();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "screen_slots" },
        () => {
          loadAdvertiserData();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "creatives" },
        () => {
          loadAdvertiserData();
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "proof_of_play_logs" },
        () => {
          loadAdvertiserData();
        },
      )
      .subscribe();

    const poll = setInterval(loadAdvertiserData, 15000);
    return () => {
      supabase.removeChannel(channel);
      clearInterval(poll);
    };
  }, [loadAdvertiserData]);

  const detectMediaDurationSec = (mediaFile, isVideo) =>
    new Promise((resolve) => {
      if (!isVideo) {
        resolve(SLOT_DURATION_SEC);
        return;
      }
      const videoEl = document.createElement("video");
      videoEl.preload = "metadata";
      const objectUrl = URL.createObjectURL(mediaFile);
      videoEl.onloadedmetadata = () => {
        URL.revokeObjectURL(objectUrl);
        const sec = Math.round(videoEl.duration || SLOT_DURATION_SEC);
        resolve(Math.min(SLOT_DURATION_SEC, Math.max(1, sec)));
      };
      videoEl.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(SLOT_DURATION_SEC);
      };
      videoEl.src = objectUrl;
    });

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setFeedback({
        type: "error",
        text: "Please select a 9:16 image or MP4 video file first.",
      });
      return;
    }
    if (file.size > 45 * 1024 * 1024) {
      setFeedback({
        type: "error",
        text: "File exceeds 45 MB limit. Compress MP4 to 1080×1920 H.264.",
      });
      return;
    }

    setUploading(true);
    setFeedback({ type: "", text: "" });

    const isVideo = file.type.startsWith("video/");
    const actualDurationSec = await detectMediaDurationSec(file, isVideo);
    const ext = file.name.split(".").pop() || (isVideo ? "mp4" : "jpg");
    const filePath = `${user.id}/${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("creatives")
      .upload(filePath, file, { cacheControl: "3600", upsert: false });

    if (uploadError) {
      setFeedback({ type: "error", text: uploadError.message });
      setUploading(false);
      return;
    }

    const { data: publicData } = supabase.storage
      .from("creatives")
      .getPublicUrl(filePath);

    const { error: insertError } = await supabase.from("creatives").insert({
      advertiser_id: user.id,
      advertiser_email: user.email,
      brand_name: brandName,
      brand_category: brandCategory,
      creative_category: brandCategory,
      title: title.trim(),
      media_url: publicData.publicUrl,
      media_type: isVideo ? "video" : "image",
      duration_sec: actualDurationSec,
      approval_status: "pending",
      status_request: "none",
    });

    if (insertError) {
      setFeedback({ type: "error", text: insertError.message });
    } else {
      setTitle("");
      setFile(null);
      setFeedback({
        type: "success",
        text: "Creative uploaded! It is now in the MARCKON Admin review queue.",
      });
      loadAdvertiserData();
    }
    setUploading(false);
  };

  const handleRequestAction = async (creativeId, requestType) => {
    const label =
      requestType === "deactivate_requested"
        ? "request making this creative inactive (paused from all screens)"
        : "request permanent deletion of this creative";

    if (
      !window.confirm(
        `Are you sure you want to ${label}? Admin approval is required.`,
      )
    )
      return;

    const { error } = await supabase
      .from("creatives")
      .update({ status_request: requestType })
      .eq("id", creativeId);

    if (error) {
      alert(error.message);
    } else {
      loadAdvertiserData();
    }
  };

  const handleCancelRequest = async (creativeId) => {
    await supabase
      .from("creatives")
      .update({ status_request: "none" })
      .eq("id", creativeId);
    loadAdvertiserData();
  };

  const handleDownloadReport = (creative) => {
    const creativeLogs = logs.filter((l) => l.creative_id === creative.id);
    generateCreativeReportPdf({
      creative,
      logs: creativeLogs,
      brandEmail: user.email,
    });
  };

  const creativeDurationMap = Object.fromEntries(
    creatives.map((c) => [
      c.id,
      Math.min(
        SLOT_DURATION_SEC,
        Math.max(1, Number(c.duration_sec) || SLOT_DURATION_SEC),
      ),
    ]),
  );
  const totalPlays = logs.length;
  const totalMinutes = (
    logs.reduce(
      (acc, l) =>
        acc + (creativeDurationMap[l.creative_id] || SLOT_DURATION_SEC),
      0,
    ) / 60
  ).toFixed(1);

  const renderStatusBadge = (creative) => {
    if (creative.status_request === "delete_requested") {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-full">
          <Trash2 className="w-3 h-3" /> Deletion Requested
        </span>
      );
    }
    if (creative.status_request === "deactivate_requested") {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">
          <PauseCircle className="w-3 h-3" /> Deactivation Requested
        </span>
      );
    }
    if (creative.approval_status === "approved") {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
          <CheckCircle2 className="w-3 h-3" /> Approved
        </span>
      );
    }
    if (creative.approval_status === "inactive") {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-300 px-2 py-0.5 rounded-full">
          <PauseCircle className="w-3 h-3" /> Inactive
        </span>
      );
    }
    if (creative.approval_status === "rejected") {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-full">
          <XCircle className="w-3 h-3" /> Rejected
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">
        <Clock className="w-3 h-3" /> Pending Review
      </span>
    );
  };

  /* ==================== TAB 2: MY SCREENS (LIVE MIRROR) ==================== */
  if (activeTab === "screens") {
    const activeScreenForModal = selectedMirrorScreen
      ? myScreens.find((s) => s.id === selectedMirrorScreen.id) ||
        selectedMirrorScreen
      : null;

    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
              Live Venue Network
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
              My Assigned Screens ({myScreens.length})
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Click any venue card below to inspect live power/Wi-Fi telemetry
              and watch the screen loop.
            </p>
          </div>
        </div>

        {myScreens.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center">
            <Monitor className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">
              No screens assigned yet
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Once you upload your creative and MARCKON Admin assigns it to your
              booked venue standees, each screen will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {myScreens.map((screen) => {
              const slots = screenSlotsMap[screen.id] || [];
              const filledSlots = slots.filter(
                (s) => s.creatives?.approval_status === "approved",
              );
              const myOwnedSlots = filledSlots.filter(
                (s) => s.creatives?.advertiser_id === user.id,
              );

              return (
                <div
                  key={screen.id}
                  onClick={() => setSelectedMirrorScreen(screen)}
                  className="bg-white border border-slate-200 hover:border-[#4F46E5] rounded-2xl p-5 shadow-2xs hover:shadow-md transition cursor-pointer flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-10 h-10 rounded-xl bg-indigo-50 text-[#4F46E5] flex items-center justify-center shrink-0">
                        <Monitor className="w-5 h-5" />
                      </div>
                      <StandeeStatusBadges screen={screen} nowMs={nowMs} />
                    </div>

                    <h3 className="font-bold text-slate-900 text-base mt-4 group-hover:text-[#4F46E5] transition">
                      {screen.venue_name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {screen.city_area} •{" "}
                      <span className="font-mono">{screen.screen_code}</span>
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {myOwnedSlots.map((s) => (
                        <span
                          key={s.slot_number}
                          className="text-[11px] font-bold bg-indigo-50 text-[#4F46E5] border border-indigo-100 px-2 py-0.5 rounded-md"
                        >
                          Your Slot #{s.slot_number}
                        </span>
                      ))}
                      <span className="text-[11px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                        {filledSlots.length} Active Loop Ads
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#4F46E5]">
                    <span className="inline-flex items-center gap-1.5">
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Watch Live Standee Feed
                    </span>
                    <span>→</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeScreenForModal && (
          <LiveStandeeMirrorModal
            screen={activeScreenForModal}
            slots={screenSlotsMap[activeScreenForModal.id] || []}
            currentUserId={user.id}
            onClose={() => setSelectedMirrorScreen(null)}
          />
        )}
      </div>
    );
  }

  /* ==================== TAB 1: MY CREATIVES & UPLOAD ==================== */
  return (
    <div className="space-y-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
            Advertiser Workspace
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
            {brandName}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Upload creatives, manage active status, and download verified
            Proof-of-Play PDF reports.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-4 py-3">
            <div className="text-[11px] font-semibold text-slate-500">
              Creatives
            </div>
            <div className="text-xl font-extrabold text-slate-900 mt-0.5 ">
              {creatives.length}
            </div>
          </div>
          <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl px-4 py-3">
            <div className="text-[11px] font-semibold text-[#4F46E5]">
              Verified Plays
            </div>
            <div className="text-xl font-extrabold text-[#4F46E5] mt-0.5">
              {totalPlays}
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-4 py-3">
            <div className="text-[11px] font-semibold text-slate-500">
              Airtime (Mins)
            </div>
            <div className="text-xl font-extrabold text-slate-900 mt-0.5">
              {totalMinutes}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleUpload}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-4"
        >
          <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
            <Upload className="w-4 h-4 text-[#4F46E5]" />
            Upload 9:16 (Full HD) Creative
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Campaign / Creative Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Whey Isolate Gym Offer"
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#4F46E5]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Brand Category (for perfect campaign placements)
            </label>
            <select
              value={brandCategory}
              onChange={(e) => setBrandCategory(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#4F46E5]"
            >
              {BRAND_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Creative File (1080×1920 Portrait Image or MP4 Video • Up to{" "}
              {SLOT_DURATION_SEC}s)
            </label>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,video/mp4"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-[#4F46E5] file:font-semibold hover:file:bg-indigo-100 border border-slate-300 rounded-xl p-1.5 cursor-pointer"
            />
          </div>

          {feedback.text && (
            <div
              className={`text-xs font-medium p-3 rounded-xl border ${
                feedback.type === "error"
                  ? "bg-rose-50 text-rose-700 border-rose-200"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200"
              }`}
            >
              {feedback.text}
            </div>
          )}

          <button
            type="submit"
            disabled={uploading}
            className="w-full bg-[#4F46E5] hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl text-sm shadow-2xs transition cursor-pointer disabled:opacity-50"
          >
            {uploading ? "Uploading Creative..." : "Submit for Admin Approval"}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs">
          <h2 className="font-bold text-slate-900 text-base mb-4">
            My Uploaded Creatives ({creatives.length})
          </h2>

          {creatives.length === 0 ? (
            <div className="border border-dashed border-slate-200 rounded-xl p-10 text-center text-sm text-slate-400">
              No creatives uploaded yet. Submit your first 9:16 image or video
              on the left.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {creatives.map((c) => {
                const creativePlays = logs.filter(
                  (l) => l.creative_id === c.id,
                ).length;
                const hasPendingRequest =
                  c.status_request && c.status_request !== "none";

                return (
                  <div
                    key={c.id}
                    className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/50 flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[9/16] max-h-60 w-full bg-slate-900 flex items-center justify-center overflow-hidden">
                        {c.media_type === "video" ? (
                          <video
                            src={c.media_url}
                            controls
                            muted
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <img
                            src={c.media_url}
                            alt={c.title}
                            className="w-full h-full object-contain"
                          />
                        )}
                      </div>

                      <div className="p-3.5 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-bold text-sm text-slate-900 truncate">
                            {c.title}
                          </div>
                          {renderStatusBadge(c)}
                        </div>

                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span className="capitalize">
                            {c.brand_category} •{" "}
                            {c.duration_sec || SLOT_DURATION_SEC}s
                          </span>
                          <span className="font-semibold text-[#4F46E5] inline-flex items-center gap-1">
                            <BarChart3 className="w-3 h-3" /> {creativePlays}{" "}
                            plays
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-200/80 space-y-2">
                      {hasPendingRequest ? (
                        <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 text-[11px] text-amber-800">
                          <span>Awaiting Admin approval</span>
                          <button
                            type="button"
                            onClick={() => handleCancelRequest(c.id)}
                            className="font-bold underline cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex gap-1.5">
                          {c.approval_status === "approved" && (
                            <button
                              type="button"
                              onClick={() =>
                                handleRequestAction(
                                  c.id,
                                  "deactivate_requested",
                                )
                              }
                              className="flex-1 inline-flex items-center justify-center gap-1 bg-white hover:bg-amber-50 text-amber-700 border border-slate-200 hover:border-amber-200 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                            >
                              <PauseCircle className="w-3 h-3" />
                              Request Inactive
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              handleRequestAction(c.id, "delete_requested")
                            }
                            className="flex-1 inline-flex items-center justify-center gap-1 bg-white hover:bg-rose-50 text-rose-600 border border-slate-200 hover:border-rose-200 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Request Delete
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDownloadReport(c)}
                        className="w-full inline-flex items-center justify-center gap-1.5 bg-[#4F46E5] hover:bg-indigo-700 text-white py-2 rounded-lg text-xs font-semibold shadow-2xs transition cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Get Report (PDF)
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
