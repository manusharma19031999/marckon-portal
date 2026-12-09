import { useState, useEffect, useCallback } from "react";
import { supabase } from "../lib/supabase";
import { CATEGORIES } from "../lib/constants";
import CreativeCard from "../components/CreativeCard";
import { Upload, ExternalLink, Sparkles } from "lucide-react";

export default function AdvertiserPage({ user }) {
  const defaultBrand = user.user_metadata?.brand_name || "";
  const [creatives, setCreatives] = useState([]);
  const [popCounts, setPopCounts] = useState({});
  const [brandName, setBrandName] = useState(defaultBrand);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("supplements");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState("");

  const loadData = useCallback(async () => {
    const { data: myCreatives } = await supabase
      .from("creatives")
      .select("*")
      .eq("advertiser_email", user.email)
      .order("created_at", { ascending: false });

    setCreatives(myCreatives || []);

    if (myCreatives?.length) {
      const ids = myCreatives.map((c) => c.id);
      const { data: logs } = await supabase
        .from("proof_of_play_logs")
        .select("creative_id")
        .in("creative_id", ids);

      const counts = {};
      (logs || []).forEach((l) => {
        counts[l.creative_id] = (counts[l.creative_id] || 0) + 1;
      });
      setPopCounts(counts);
    }
  }, [user.email]);

  useEffect(() => {
    let ignore = false;
    const run = async () => {
      if (!ignore) await loadData();
    };
    run();

    const channel = supabase
      .channel("advertiser-creatives")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "creatives" },
        loadData,
      )
      .subscribe();

    return () => {
      ignore = true;
      supabase.removeChannel(channel);
    };
  }, [loadData]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setMsg("");

    try {
      const ext = file.name.split(".").pop();
      const filePath = `${user.id}/${Date.now()}.${ext}`;
      const isVideo = file.type.startsWith("video/");

      const { error: uploadError } = await supabase.storage
        .from("creatives")
        .upload(filePath, file);
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("creatives")
        .getPublicUrl(filePath);

      const { error: dbError } = await supabase.from("creatives").insert({
        advertiser_email: user.email,
        brand_name: brandName,
        title,
        creative_category: category,
        media_url: urlData.publicUrl,
        media_type: isVideo ? "video" : "image",
        duration_sec: 7,
        approval_status: "pending_review",
      });
      if (dbError) throw dbError;

      setTitle("");
      setFile(null);
      e.target.reset();
      setMsg(
        "Submitted! Your creative is now in Pending Review for MARCKON Admin approval.",
      );
      loadData();
    } catch (err) {
      setMsg(`Upload failed: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  const totalPlays = Object.values(popCounts).reduce((a, b) => a + b, 0);
  const approvedCount = creatives.filter(
    (c) => c.approval_status === "approved",
  ).length;

  return (
    <div className="space-y-8">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Total Creatives
          </p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">
            {creatives.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Approved & Active
          </p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">
            {approvedCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Verified Proof-of-Play
          </p>
          <p className="text-2xl font-extrabold text-indigo-600 mt-1">
            {totalPlays.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upload Form */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs h-fit">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <Upload className="w-4 h-4 text-indigo-600" /> Upload 9:16
              Creative
            </h2>
            <a
              href="https://visualizer.marckon.com"
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1"
            >
              3D Preview <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <p className="text-xs text-slate-500 mb-5 leading-relaxed">
            Specs:{" "}
            <strong className="text-slate-700">
              1080×1920 px (9:16 portrait)
            </strong>{" "}
            JPG, PNG, or MP4 (7s loop, max 25 MB). Every upload undergoes admin
            approval before scheduling.
          </p>

          <form onSubmit={handleUpload} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Brand Name
              </label>
              <input
                type="text"
                required
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="e.g., MuscleBlaze Jaipur"
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Campaign Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Summer Whey Offer"
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Business Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 capitalize focus:outline-none focus:border-indigo-600"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.replace("_", " ")}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                9:16 Image or Video
              </label>
              <input
                type="file"
                required
                accept="image/*,video/mp4,video/webm"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
              />
            </div>

            {msg && (
              <div className="text-xs font-medium p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800">
                {msg}
              </div>
            )}

            <button
              type="submit"
              disabled={uploading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl text-sm shadow-sm shadow-indigo-600/20 transition cursor-pointer disabled:opacity-50"
            >
              {uploading ? "Uploading to Cloud..." : "Submit for Admin Review"}
            </button>
          </form>
        </div>

        {/* Creatives Grid */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-slate-900">
              Your Campaign Creatives
            </h2>
            <span className="text-xs font-medium text-slate-500">
              {creatives.length} submitted
            </span>
          </div>

          {creatives.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center">
              <Sparkles className="w-8 h-8 text-indigo-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-800">
                No creatives uploaded yet
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Upload your first 9:16 creative on the left to submit it for
                MARCKON standee playback.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {creatives.map((c) => (
                <CreativeCard
                  key={c.id}
                  creative={c}
                  playCount={popCounts[c.id]}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
