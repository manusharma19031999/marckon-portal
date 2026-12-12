import { useState, useEffect, useCallback, useMemo } from "react";
import { supabase } from "../lib/supabase";
import {
  VENUE_CATEGORIES,
  TOTAL_SLOTS,
  isScreenLive,
  extractStoragePath,
} from "../lib/constants";
import StandeeStatusBadges from "../components/StandeeStatusBadges";
import {
  Monitor,
  Plus,
  ShieldAlert,
  Check,
  X,
  ArrowLeft,
  Trash2,
  PauseCircle,
  Search,
  Users,
  Mail,
  UserPlus,
  RefreshCw,
  Copy,
  CheckCircle2,
} from "lucide-react";

export default function AdminPage({ activeTab, onCountsChange }) {
  const [screens, setScreens] = useState([]);
  const [slots, setSlots] = useState([]);
  const [creatives, setCreatives] = useState([]);
  const [advertisers, setAdvertisers] = useState([]);
  const [playCountsByCreative, setPlayCountsByCreative] = useState({});
  const [selectedScreenId, setSelectedScreenId] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [showAddScreen, setShowAddScreen] = useState(false);
  const [screenCode, setScreenCode] = useState("");
  const [venueName, setVenueName] = useState("");
  const [cityArea, setCityArea] = useState("");
  const [venueCategory, setVenueCategory] = useState("gym");

  // Advertiser provisioning & search states
  const [advertiserSearch, setAdvertiserSearch] = useState("");
  const [showCreateAdvertiser, setShowCreateAdvertiser] = useState(false);
  const [newBrandName, setNewBrandName] = useState("");
  const [newAdvEmail, setNewAdvEmail] = useState("");
  const [newAdvPassword, setNewAdvPassword] = useState("");
  const [creatingAdv, setCreatingAdv] = useState(false);
  const [advFormError, setAdvFormError] = useState("");
  const [createdCredentials, setCreatedCredentials] = useState(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 3000);
    return () => clearInterval(timer);
  }, []);

  const loadAll = useCallback(async () => {
    const [
      { data: screenRows },
      { data: slotRows },
      { data: creativeRows },
      { data: profileRows },
      { data: logRows },
    ] = await Promise.all([
      supabase
        .from("screens")
        .select("*")
        .order("created_at", { ascending: true }),
      supabase.from("screen_slots").select("*, creatives(*)"),
      supabase
        .from("creatives")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("advertiser_profiles")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("proof_of_play_logs").select("creative_id").limit(10000),
    ]);

    const sList = screenRows || [];
    const cList = creativeRows || [];
    setScreens(sList);
    setSlots(slotRows || []);
    setCreatives(cList);
    setAdvertisers(profileRows || []);

    const countMap = {};
    for (const row of logRows || []) {
      countMap[row.creative_id] = (countMap[row.creative_id] || 0) + 1;
    }
    setPlayCountsByCreative(countMap);

    const pendingTotal = cList.filter(
      (c) =>
        c.approval_status === "pending" ||
        (c.status_request && c.status_request !== "none"),
    ).length;

    onCountsChange?.({
      pendingCount: pendingTotal,
      screenCount: sList.length,
    });
  }, [onCountsChange]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadAll();
    });

    const channel = supabase
      .channel("admin-realtime-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "screens" },
        () => loadAll(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "screen_slots" },
        () => loadAll(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "creatives" },
        () => loadAll(),
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "proof_of_play_logs" },
        () => loadAll(),
      )
      .subscribe();

    const timer = setInterval(loadAll, 15000);
    return () => {
      supabase.removeChannel(channel);
      clearInterval(timer);
    };
  }, [loadAll]);

  const generateTempPassword = () => {
    const chars =
      "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#!";
    let pass = "Mrk@";
    for (let i = 0; i < 8; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewAdvPassword(pass);
  };

  const handleCreateAdvertiser = async (e) => {
    e.preventDefault();
    setAdvFormError("");
    setCreatedCredentials(null);
    setCopiedCreds(false);
    setCreatingAdv(true);

    const cleanBrand = newBrandName.trim();
    const cleanEmail = newAdvEmail.trim().toLowerCase();
    const cleanPass = newAdvPassword.trim();

    const { error } = await supabase.rpc("admin_create_advertiser", {
      p_email: cleanEmail,
      p_password: cleanPass,
      p_brand_name: cleanBrand,
    });

    if (error) {
      setAdvFormError(error.message);
      setCreatingAdv(false);
      return;
    }

    setCreatedCredentials({
      brandName: cleanBrand,
      email: cleanEmail,
      password: cleanPass,
      portalUrl: window.location.origin,
    });
    setNewBrandName("");
    setNewAdvEmail("");
    setNewAdvPassword("");
    setCreatingAdv(false);
    loadAll();
  };

  const handleCopyCredentials = async () => {
    if (!createdCredentials) return;
    const text = `Welcome to MARCKON DOOH Network!\n\nBrand: ${createdCredentials.brandName}\nPortal Login: ${createdCredentials.portalUrl}\nEmail: ${createdCredentials.email}\nTemporary Password: ${createdCredentials.password}\n\nPlease sign in to upload your 9:16 creatives and track live Proof-of-Play reports.`;
    await navigator.clipboard.writeText(text);
    setCopiedCreds(true);
    setTimeout(() => setCopiedCreds(false), 3000);
  };

  const permanentlyDeleteCreative = async (creative) => {
    await supabase.from("screen_slots").delete().eq("creative_id", creative.id);
    const storagePath = extractStoragePath(creative.media_url);
    if (storagePath) {
      await supabase.storage.from("creatives").remove([storagePath]);
    }
    await supabase.from("creatives").delete().eq("id", creative.id);
  };

  const handleModerate = async (creative, action) => {
    if (action === "approve_upload") {
      await supabase
        .from("creatives")
        .update({ approval_status: "approved", status_request: "none" })
        .eq("id", creative.id);
    } else if (action === "reject_upload") {
      await supabase
        .from("creatives")
        .update({ approval_status: "rejected", status_request: "none" })
        .eq("id", creative.id);
    } else if (action === "approve_deactivate") {
      await supabase
        .from("screen_slots")
        .delete()
        .eq("creative_id", creative.id);
      await supabase
        .from("creatives")
        .update({ approval_status: "inactive", status_request: "none" })
        .eq("id", creative.id);
    } else if (action === "approve_delete") {
      await permanentlyDeleteCreative(creative);
    } else if (action === "dismiss_request") {
      await supabase
        .from("creatives")
        .update({ status_request: "none" })
        .eq("id", creative.id);
    }
    loadAll();
  };

  const handleRemoveApprovedCreative = async (creative) => {
    if (
      !window.confirm(
        `Remove "${creative.title}" by ${creative.brand_name}? It will be unassigned from all standees and deleted permanently.`,
      )
    ) {
      return;
    }
    await permanentlyDeleteCreative(creative);
    loadAll();
  };

  const handleAddScreen = async (e) => {
    e.preventDefault();
    const pairingCode = Math.floor(100000 + Math.random() * 900000).toString();
    const { error } = await supabase.from("screens").insert({
      screen_code: screenCode.trim().toUpperCase(),
      venue_name: venueName.trim(),
      city_area: cityArea.trim(),
      venue_category: venueCategory,
      pairing_code: pairingCode,
    });
    if (error) {
      alert(error.message);
      return;
    }
    setScreenCode("");
    setVenueName("");
    setCityArea("");
    setShowAddScreen(false);
    loadAll();
  };

  const handleAssignSlot = async (screenId, slotNumber, creativeId) => {
    if (!creativeId) {
      await supabase
        .from("screen_slots")
        .delete()
        .eq("screen_id", screenId)
        .eq("slot_number", slotNumber);
    } else {
      await supabase.from("screen_slots").upsert(
        {
          screen_id: screenId,
          slot_number: slotNumber,
          creative_id: creativeId,
        },
        { onConflict: "screen_id,slot_number" },
      );
    }
    loadAll();
  };

  const selectedScreen =
    activeTab === "screens"
      ? screens.find((s) => s.id === selectedScreenId)
      : null;

  const filteredAdvertisers = useMemo(() => {
    const q = advertiserSearch.trim().toLowerCase();
    if (!q) return advertisers;
    return advertisers.filter((adv) => {
      const advCreatives = creatives.filter((c) => c.advertiser_id === adv.id);
      const advCreativeIds = new Set(advCreatives.map((c) => c.id));
      const advScreenNames = slots
        .filter((sl) => advCreativeIds.has(sl.creative_id))
        .map(
          (sl) =>
            screens.find((sc) => sc.id === sl.screen_id)?.venue_name || "",
        )
        .join(" ")
        .toLowerCase();

      return (
        (adv.brand_name || "").toLowerCase().includes(q) ||
        (adv.email || "").toLowerCase().includes(q) ||
        advScreenNames.includes(q)
      );
    });
  }, [advertisers, advertiserSearch, creatives, slots, screens]);

  /* ==================== TAB 4: ADVERTISERS DIRECTORY & PROVISIONING ==================== */
  if (activeTab === "advertisers") {
    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Onboarded Advertisers ({advertisers.length})
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Create login credentials for vetted advertisers and monitor their
              active standee campaigns.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={advertiserSearch}
                onChange={(e) => setAdvertiserSearch(e.target.value)}
                placeholder="Search brand, email, or venue..."
                className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#4F46E5] shadow-2xs"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setShowCreateAdvertiser(!showCreateAdvertiser);
                setAdvFormError("");
                if (!showCreateAdvertiser && !newAdvPassword) {
                  generateTempPassword();
                }
              }}
              className="inline-flex items-center justify-center gap-1.5 bg-[#4F46E5] hover:bg-indigo-700 text-white font-semibold px-4 py-2.5 rounded-xl text-xs shadow-2xs transition cursor-pointer shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              Create Advertiser Account
            </button>
          </div>
        </div>

        {/* Admin-Only Advertiser Provisioning Card */}
        {showCreateAdvertiser && (
          <div className="bg-white border border-indigo-200 rounded-2xl p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Create New Advertiser Account
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Public signups are disabled. Create an account here and share
                  the credentials with the client.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateAdvertiser(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleCreateAdvertiser}
              className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
            >
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Brand / Company Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., MuscleBlaze Jaipur"
                  value={newBrandName}
                  onChange={(e) => setNewBrandName(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#4F46E5]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Advertiser Login Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="marketing@brand.com"
                  value={newAdvEmail}
                  onChange={(e) => setNewAdvEmail(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#4F46E5]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Temporary Password
                  </label>
                  <button
                    type="button"
                    onClick={generateTempPassword}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#4F46E5] hover:underline cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" /> Generate
                  </button>
                </div>
                <input
                  type="text"
                  required
                  minLength={6}
                  placeholder="Min 6 characters"
                  value={newAdvPassword}
                  onChange={(e) => setNewAdvPassword(e.target.value)}
                  className="w-full font-mono border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#4F46E5]"
                />
              </div>

              <button
                type="submit"
                disabled={creatingAdv}
                className="bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 px-4 rounded-xl text-xs cursor-pointer disabled:opacity-50"
              >
                {creatingAdv ? "Creating Account..." : "Create Account"}
              </button>
            </form>

            {advFormError && (
              <div className="text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 rounded-xl p-3">
                {advFormError}
              </div>
            )}

            {createdCredentials && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Advertiser Account Created for{" "}
                    {createdCredentials.brandName}
                  </div>
                  <div className="text-xs text-emerald-800 font-mono">
                    Email: <strong>{createdCredentials.email}</strong> •
                    Password: <strong>{createdCredentials.password}</strong>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCopyCredentials}
                  className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer shrink-0 self-start sm:self-auto"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedCreds ? "Copied!" : "Copy Credentials"}
                </button>
              </div>
            )}
          </div>
        )}

        {filteredAdvertisers.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-sm text-slate-400">
            {advertiserSearch
              ? `No advertisers match "${advertiserSearch}".`
              : 'No advertisers onboarded yet. Click "Create Advertiser Account" above to add your first brand.'}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4">Brand / Client</th>
                    <th className="py-3.5 px-4">Joined</th>
                    <th className="py-3.5 px-4">Creatives</th>
                    <th className="py-3.5 px-4">Active Screens</th>
                    <th className="py-3.5 px-4">Total Plays</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredAdvertisers.map((adv) => {
                    const advCreatives = creatives.filter(
                      (c) => c.advertiser_id === adv.id,
                    );
                    const advCreativeIds = new Set(
                      advCreatives.map((c) => c.id),
                    );
                    const assignedScreenIds = [
                      ...new Set(
                        slots
                          .filter((sl) => advCreativeIds.has(sl.creative_id))
                          .map((sl) => sl.screen_id),
                      ),
                    ];
                    const assignedVenues = assignedScreenIds
                      .map(
                        (id) => screens.find((sc) => sc.id === id)?.venue_name,
                      )
                      .filter(Boolean);

                    const totalClientPlays = advCreatives.reduce(
                      (sum, c) => sum + (playCountsByCreative[c.id] || 0),
                      0,
                    );

                    return (
                      <tr key={adv.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900 flex items-center gap-2">
                            <Users className="w-4 h-4 text-[#4F46E5] shrink-0" />
                            {adv.brand_name}
                          </div>
                          <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <Mail className="w-3 h-3" /> {adv.email}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">
                          {new Date(adv.created_at).toLocaleDateString(
                            "en-IN",
                            {
                              dateStyle: "medium",
                            },
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <span className="font-bold text-slate-800">
                            {advCreatives.length}
                          </span>{" "}
                          <span className="text-slate-400">
                            (
                            {
                              advCreatives.filter(
                                (c) => c.approval_status === "approved",
                              ).length
                            }{" "}
                            live)
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          {assignedVenues.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {assignedVenues.map((v) => (
                                <span
                                  key={v}
                                  className="px-2 py-0.5 rounded-md bg-indigo-50 text-[#4F46E5] font-semibold text-[11px]"
                                >
                                  {v}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-400">
                              None assigned
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-extrabold text-[#4F46E5]">
                          {totalClientPlays.toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ==================== TAB 2: PENDING APPROVALS & LIFECYCLE REQUESTS ==================== */
  if (activeTab === "pending") {
    const actionQueue = creatives.filter(
      (c) =>
        c.approval_status === "pending" ||
        (c.status_request && c.status_request !== "none"),
    );

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Moderation & Client Requests ({actionQueue.length})
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review new creative uploads as well as advertiser requests to make
            creatives inactive or delete them.
          </p>
        </div>

        {actionQueue.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-sm text-slate-400">
            All caught up! Zero pending uploads or client requests.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {actionQueue.map((c) => {
              const isDeactivateReq =
                c.status_request === "deactivate_requested";
              const isDeleteReq = c.status_request === "delete_requested";

              return (
                <div
                  key={c.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[9/16] max-h-64 w-full bg-slate-900 flex items-center justify-center relative">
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

                      <span
                        className={`absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase shadow ${
                          isDeleteReq
                            ? "bg-rose-600 text-white"
                            : isDeactivateReq
                              ? "bg-amber-500 text-white"
                              : "bg-[#4F46E5] text-white"
                        }`}
                      >
                        {isDeleteReq
                          ? "Delete Request"
                          : isDeactivateReq
                            ? "Make Inactive Request"
                            : "New Creative Upload"}
                      </span>
                    </div>

                    <div className="p-4 space-y-1">
                      <div className="font-bold text-slate-900 text-sm">
                        {c.title}
                      </div>
                      <div className="text-xs font-semibold text-[#4F46E5]">
                        {c.brand_name}
                      </div>
                      <div className="text-xs text-slate-500 capitalize">
                        Category: {c.brand_category}
                      </div>
                    </div>
                  </div>

                  <div className="px-4 pb-4 flex gap-2">
                    {isDeleteReq ? (
                      <>
                        <button
                          onClick={() => handleModerate(c, "approve_delete")}
                          className="flex-1 inline-flex items-center justify-center gap-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold py-2 rounded-xl cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Confirm Delete
                        </button>
                        <button
                          onClick={() => handleModerate(c, "dismiss_request")}
                          className="px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold py-2 rounded-xl cursor-pointer"
                        >
                          Keep
                        </button>
                      </>
                    ) : isDeactivateReq ? (
                      <>
                        <button
                          onClick={() =>
                            handleModerate(c, "approve_deactivate")
                          }
                          className="flex-1 inline-flex items-center justify-center gap-1 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold py-2 rounded-xl cursor-pointer"
                        >
                          <PauseCircle className="w-3.5 h-3.5" /> Make Inactive
                        </button>
                        <button
                          onClick={() => handleModerate(c, "dismiss_request")}
                          className="px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold py-2 rounded-xl cursor-pointer"
                        >
                          Keep Active
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => handleModerate(c, "approve_upload")}
                          className="flex-1 inline-flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2 rounded-xl cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => handleModerate(c, "reject_upload")}
                          className="flex-1 inline-flex items-center justify-center gap-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold py-2 rounded-xl cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  /* ==================== TAB 3: APPROVED LIBRARY ==================== */
  if (activeTab === "approved") {
    const approvedList = creatives.filter(
      (c) => c.approval_status === "approved",
    );
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Approved Creative Library ({approvedList.length})
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            All cleared ads ready to be slotted into standee loops. Remove old
            campaigns anytime.
          </p>
        </div>

        {approvedList.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-sm text-slate-400">
            No approved creatives yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {approvedList.map((c) => (
              <div
                key={c.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[9/16] max-h-60 w-full bg-slate-900 flex items-center justify-center">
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
                  <div className="p-4">
                    <div className="font-bold text-slate-900 text-sm truncate">
                      {c.title}
                    </div>
                    <div className="text-xs font-semibold text-[#4F46E5] mt-0.5">
                      {c.brand_name}
                    </div>
                    <div className="text-[11px] text-slate-500 capitalize mt-1">
                      Category: {c.brand_category} •{" "}
                      {playCountsByCreative[c.id] || 0} plays
                    </div>
                  </div>
                </div>

                <div className="px-4 pb-4">
                  <button
                    onClick={() => handleRemoveApprovedCreative(c)}
                    className="w-full inline-flex items-center justify-center gap-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold py-2 rounded-xl transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove Creative
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  /* ==================== TAB 1B: SINGLE SCREEN 8-SLOT MIRROR & ASSIGNMENT ==================== */
  if (selectedScreen) {
    const screenSlots = slots.filter(
      (sl) => sl.screen_id === selectedScreen.id,
    );
    const hostCategory = (selectedScreen.venue_category || "")
      .trim()
      .toLowerCase();

    const eligibleCreatives = creatives.filter((c) => {
      if (c.approval_status !== "approved") return false;
      const adCategory = (c.brand_category || "").trim().toLowerCase();
      return !hostCategory || adCategory !== hostCategory;
    });

    const blockedCount = creatives.filter((c) => {
      if (c.approval_status !== "approved") return false;
      const adCategory = (c.brand_category || "").trim().toLowerCase();
      return Boolean(hostCategory) && adCategory === hostCategory;
    }).length;

    const live = isScreenLive(selectedScreen, nowMs);

    return (
      <div className="space-y-6">
        <button
          onClick={() => setSelectedScreenId(null)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#4F46E5] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to All Standees
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-[#4F46E5] flex items-center justify-center shrink-0">
              <Monitor className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl font-extrabold text-slate-900">
                  {selectedScreen.venue_name}
                </h1>
                <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-md">
                  {selectedScreen.screen_code}
                </span>
                <StandeeStatusBadges screen={selectedScreen} nowMs={nowMs} />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {selectedScreen.city_area} • APK Pairing Code:{" "}
                <strong className="font-mono text-[#4F46E5]">
                  {selectedScreen.pairing_code}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 px-3 py-1.5 rounded-xl">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              Host Block:{" "}
              <span className="uppercase">
                {selectedScreen.venue_category || "NONE"}
              </span>
              {blockedCount > 0 && ` (${blockedCount} hidden)`}
            </div>
            <div className="text-xs font-semibold bg-slate-100 text-slate-700 px-3 py-1.5 rounded-xl">
              {screenSlots.length} / {TOTAL_SLOTS} Slots
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-3">
          {Array.from({ length: TOTAL_SLOTS }, (_, idx) => idx + 1).map(
            (slotNum) => {
              const assigned = screenSlots.find(
                (sl) => sl.slot_number === slotNum,
              );
              const creative = assigned?.creatives;
              const isPlayingNow =
                live && selectedScreen.active_slot_number === slotNum;

              return (
                <div
                  key={slotNum}
                  className={`rounded-2xl p-3 border transition flex flex-col justify-between ${
                    isPlayingNow
                      ? "bg-indigo-50/60 border-[#4F46E5] ring-2 ring-[#4F46E5]/20 shadow-sm"
                      : "bg-white border-slate-200 shadow-2xs"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-extrabold text-slate-500">
                        SLOT #{slotNum}
                      </span>
                      {isPlayingNow && (
                        <span className="text-[10px] font-bold text-[#4F46E5] animate-pulse">
                          ▶ LIVE
                        </span>
                      )}
                    </div>

                    {creative ? (
                      <div className="space-y-1.5">
                        <div className="aspect-[9/16] w-full rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
                          {creative.media_type === "video" ? (
                            <video
                              src={creative.media_url}
                              muted
                              loop
                              autoPlay
                              playsInline
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <img
                              src={creative.media_url}
                              alt={creative.title}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {creative.brand_name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {creative.title}
                        </div>
                      </div>
                    ) : (
                      <div className="aspect-[9/16] w-full rounded-xl border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center text-[11px] text-slate-400 text-center p-2">
                        Open Slot
                      </div>
                    )}
                  </div>

                  <select
                    value={assigned?.creative_id || ""}
                    onChange={(e) =>
                      handleAssignSlot(
                        selectedScreen.id,
                        slotNum,
                        e.target.value,
                      )
                    }
                    className="mt-2.5 w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-[11px] font-medium text-slate-700 focus:outline-none focus:border-[#4F46E5] cursor-pointer"
                  >
                    {creative ? (
                      <>
                        <option value={creative.id}>
                          {creative.brand_name}: {creative.title}
                        </option>
                        <option value="">— Clear Slot —</option>
                      </>
                    ) : (
                      <option value="">+ Assign Ad</option>
                    )}
                    {eligibleCreatives
                      .filter((ec) => ec.id !== creative?.id)
                      .map((ec) => (
                        <option key={ec.id} value={ec.id}>
                          {ec.brand_name}: {ec.title}
                        </option>
                      ))}
                  </select>
                </div>
              );
            },
          )}
        </div>
      </div>
    );
  }

  /* ==================== TAB 1A: OUR SCREENS DIRECTORY ==================== */
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Our Standee Network ({screens.length})
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Click any standee to inspect its 8-slot loop, monitor power/Wi-Fi
            telemetry, and assign approved ads.
          </p>
        </div>

        <button
          onClick={() => setShowAddScreen(!showAddScreen)}
          className="inline-flex items-center gap-1.5 bg-[#4F46E5] hover:bg-indigo-700 text-white font-semibold px-4 py-2.5 rounded-xl text-xs shadow-2xs transition cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          Register New Standee
        </button>
      </div>

      {showAddScreen && (
        <form
          onSubmit={handleAddScreen}
          className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Screen ID
            </label>
            <input
              type="text"
              required
              placeholder="JPR-VSH-02"
              value={screenCode}
              onChange={(e) => setScreenCode(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Host Venue Name
            </label>
            <input
              type="text"
              required
              placeholder="Anytime Fitness, Vaishali"
              value={venueName}
              onChange={(e) => setVenueName(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Area / City
            </label>
            <input
              type="text"
              required
              placeholder="Vaishali Nagar, Jaipur"
              value={cityArea}
              onChange={(e) => setCityArea(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Host Category (Non-Compete)
            </label>
            <select
              value={venueCategory}
              onChange={(e) => setVenueCategory(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
            >
              {VENUE_CATEGORIES.map((vc) => (
                <option key={vc.value} value={vc.value}>
                  {vc.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 px-4 rounded-xl text-xs cursor-pointer"
          >
            Save Standee
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {screens.map((screen) => {
          const filledCount = slots.filter(
            (sl) => sl.screen_id === screen.id,
          ).length;

          return (
            <div
              key={screen.id}
              onClick={() => setSelectedScreenId(screen.id)}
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
                <p className="text-xs text-slate-500 mt-0.5">
                  {screen.city_area} •{" "}
                  <span className="font-mono">{screen.screen_code}</span>
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  Pairing:{" "}
                  <strong className="font-mono text-slate-800">
                    {screen.pairing_code}
                  </strong>
                </span>
                <span className="font-bold text-[#4F46E5]">
                  {filledCount} / {TOTAL_SLOTS} Slots →
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
