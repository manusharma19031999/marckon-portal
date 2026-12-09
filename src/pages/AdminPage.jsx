import { useState, useEffect, useCallback } from "react";
import { supabase } from "../lib/supabase";
import { CATEGORIES } from "../lib/constants";
import CreativeCard from "../components/CreativeCard";
import StandeeCard from "../components/StandeeCard";
import ScreenSummaryCard from "../components/ScreenSummaryCard";
import { Clock, Layers, Plus, ArrowLeft, CheckCircle2 } from "lucide-react";

export default function AdminPage({ activeTab, onCountsChange }) {
  const [screens, setScreens] = useState([]);
  const [creatives, setCreatives] = useState([]);
  const [slots, setSlots] = useState([]);
  const [selectedScreenId, setSelectedScreenId] = useState(null);
  const [newScreen, setNewScreen] = useState({
    screen_code: "",
    venue_name: "",
    locality: "",
    blocked_host_category: "gym",
  });

  const fetchAll = useCallback(async () => {
    const [{ data: s }, { data: c }, { data: sl }] = await Promise.all([
      supabase
        .from("screens")
        .select("*")
        .order("created_at", { ascending: true }),
      supabase
        .from("creatives")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("screen_slots").select("*, creatives(*)"),
    ]);
    const screenList = s || [];
    const creativeList = c || [];
    setScreens(screenList);
    setCreatives(creativeList);
    setSlots(sl || []);

    if (onCountsChange) {
      onCountsChange({
        pendingCount: creativeList.filter(
          (item) => item.approval_status === "pending_review",
        ).length,
        screenCount: screenList.length,
      });
    }
  }, [onCountsChange]);

  useEffect(() => {
    let ignore = false;
    const run = async () => {
      if (!ignore) await fetchAll();
    };
    run();

    const channel = supabase
      .channel("admin-live-network")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "screens" },
        fetchAll,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "creatives" },
        fetchAll,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "screen_slots" },
        fetchAll,
      )
      .subscribe();

    return () => {
      ignore = true;
      supabase.removeChannel(channel);
    };
  }, [fetchAll]);

  const handleApprove = async (id) => {
    await supabase
      .from("creatives")
      .update({ approval_status: "approved", rejection_reason: null })
      .eq("id", id);
    fetchAll();
  };

  const handleReject = async (id) => {
    const reason =
      window.prompt("Optional rejection reason for advertiser:") ||
      "Does not meet MARCKON content or host guidelines";
    await supabase
      .from("creatives")
      .update({ approval_status: "rejected", rejection_reason: reason })
      .eq("id", id);
    fetchAll();
  };

  const addStandee = async (e) => {
    e.preventDefault();
    const pairing_code = Math.floor(100000 + Math.random() * 900000).toString();
    const { error } = await supabase.from("screens").insert({
      ...newScreen,
      pairing_code,
    });
    if (error) return alert(error.message);
    setNewScreen({
      screen_code: "",
      venue_name: "",
      locality: "",
      blocked_host_category: "gym",
    });
    fetchAll();
  };

  const assignSlot = async (screen, slotNumber, creativeId) => {
    if (!creativeId) return;
    const creative = creatives.find((c) => c.id === creativeId);
    if (
      creative &&
      creative.creative_category === screen.blocked_host_category
    ) {
      alert(
        `BLOCKED BY HOST EXCLUSIVITY: "${creative.brand_name}" (${creative.creative_category}) competes directly with host venue "${screen.venue_name}".`,
      );
      return;
    }
    const { error } = await supabase.from("screen_slots").upsert(
      {
        screen_id: screen.id,
        slot_number: slotNumber,
        creative_id: creativeId,
      },
      { onConflict: "screen_id,slot_number" },
    );
    if (error) alert(error.message);
    fetchAll();
  };

  const clearSlot = async (slotId) => {
    await supabase.from("screen_slots").delete().eq("id", slotId);
    fetchAll();
  };

  const pendingCreatives = creatives.filter(
    (c) => c.approval_status === "pending_review",
  );
  const approvedCreatives = creatives.filter(
    (c) => c.approval_status === "approved",
  );
  const selectedScreen =
    activeTab === "screens"
      ? screens.find((s) => s.id === selectedScreenId)
      : null;
  /* ==================== TAB 1: CREATIVE APPROVALS ==================== */
  if (activeTab === "approvals") {
    return (
      <div className="space-y-8">
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-extrabold text-xl text-slate-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-500" />
              Pending Creative Approvals ({pendingCreatives.length})
            </h2>
            <span className="text-xs font-medium text-slate-500">
              Mandatory moderation gate before slot scheduling
            </span>
          </div>

          {pendingCreatives.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-800">
                All caught up
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Zero creatives waiting in the review queue.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pendingCreatives.map((c) => (
                <CreativeCard
                  key={c.id}
                  creative={c}
                  onApprove={handleApprove}
                  onReject={handleReject}
                />
              ))}
            </div>
          )}
        </section>

        {approvedCreatives.length > 0 && (
          <section className="space-y-4 pt-4 border-t border-slate-200">
            <h3 className="font-bold text-base text-slate-800">
              Approved Library ({approvedCreatives.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {approvedCreatives.map((c) => (
                <CreativeCard key={c.id} creative={c} />
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  /* ==================== TAB 2: OUR SCREENS (MASTER -> DETAIL) ==================== */
  if (selectedScreen) {
    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => setSelectedScreenId(null)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-[#4F46E5] bg-white border border-slate-200 px-3.5 py-2 rounded-xl shadow-2xs transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Our Screens
        </button>

        <StandeeCard
          screen={selectedScreen}
          screenSlots={slots.filter((s) => s.screen_id === selectedScreen.id)}
          approvedCreatives={approvedCreatives}
          onAssignSlot={assignSlot}
          onClearSlot={clearSlot}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h2 className="font-extrabold text-xl text-slate-900 flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#4F46E5]" />
            Our Screens ({screens.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select any standee card to inspect live telemetry and manage its
            8-slot ad loop.
          </p>
        </div>

        <form
          onSubmit={addStandee}
          className="flex flex-wrap items-center gap-2 bg-white p-2.5 rounded-2xl border border-slate-200 shadow-2xs"
        >
          <input
            type="text"
            required
            placeholder="Code (JPR-MLP-02)"
            value={newScreen.screen_code}
            onChange={(e) =>
              setNewScreen({
                ...newScreen,
                screen_code: e.target.value.toUpperCase(),
              })
            }
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 w-36 focus:outline-none focus:border-[#4F46E5]"
          />
          <input
            type="text"
            required
            placeholder="Venue Name"
            value={newScreen.venue_name}
            onChange={(e) =>
              setNewScreen({ ...newScreen, venue_name: e.target.value })
            }
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 w-44 focus:outline-none focus:border-[#4F46E5]"
          />
          <input
            type="text"
            required
            placeholder="Locality (Malviya Nagar)"
            value={newScreen.locality}
            onChange={(e) =>
              setNewScreen({ ...newScreen, locality: e.target.value })
            }
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 w-40 focus:outline-none focus:border-[#4F46E5]"
          />
          <select
            value={newScreen.blocked_host_category}
            onChange={(e) =>
              setNewScreen({
                ...newScreen,
                blocked_host_category: e.target.value,
              })
            }
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700 capitalize focus:outline-none focus:border-[#4F46E5]"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                Block: {c}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1 bg-[#4F46E5] hover:bg-indigo-700 text-white font-semibold text-xs px-3.5 py-1.5 rounded-xl transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Standee
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {screens.map((screen) => (
          <ScreenSummaryCard
            key={screen.id}
            screen={screen}
            filledSlots={slots.filter((s) => s.screen_id === screen.id).length}
            onSelect={setSelectedScreenId}
          />
        ))}
      </div>
    </div>
  );
}
