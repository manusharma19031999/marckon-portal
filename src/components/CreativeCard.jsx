import StatusBadge from "./StatusBadge";

export default function CreativeCard({
  creative,
  playCount,
  onApprove,
  onReject,
}) {
  const isModeration = Boolean(onApprove || onReject);

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs hover:shadow-md hover:border-indigo-200 transition flex gap-4">
      <div className="w-24 h-40 bg-slate-900 rounded-xl overflow-hidden shrink-0 border border-slate-200">
        {creative.media_type === "video" ? (
          <video
            src={creative.media_url}
            className="w-full h-full object-cover"
            muted
            loop
            autoPlay
            playsInline
          />
        ) : (
          <img
            src={creative.media_url}
            alt={creative.title}
            className="w-full h-full object-cover"
          />
        )}
      </div>

      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-indigo-600 truncate">
                {creative.brand_name}
              </p>
              <h3 className="font-bold text-sm text-slate-900 truncate">
                {creative.title}
              </h3>
            </div>
            {!isModeration && <StatusBadge status={creative.approval_status} />}
          </div>

          <span className="inline-block mt-2 text-[11px] font-medium px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 capitalize">
            {creative.creative_category.replace("_", " ")}
          </span>

          {isModeration && (
            <p className="text-[11px] text-slate-400 mt-1.5 truncate">
              By: {creative.advertiser_email}
            </p>
          )}

          {creative.approval_status === "rejected" &&
            creative.rejection_reason && (
              <p className="mt-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 p-2 rounded-lg">
                Reason: {creative.rejection_reason}
              </p>
            )}
        </div>

        {isModeration ? (
          <div className="flex gap-2 mt-3 pt-3 border-t border-slate-100">
            <button
              onClick={() => onApprove(creative.id)}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs py-2 rounded-lg transition cursor-pointer"
            >
              Approve
            </button>
            <button
              onClick={() => onReject(creative.id)}
              className="flex-1 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-700 font-semibold text-xs py-2 rounded-lg transition cursor-pointer"
            >
              Reject
            </button>
          </div>
        ) : (
          <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Verified Plays</span>
            <span className="font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
              {(playCount || 0).toLocaleString()} plays
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
