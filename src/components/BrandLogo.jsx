export default function BrandLogo({ href = "https://marckon.com", badgeText }) {
  const content = (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="w-9 h-9 rounded-xl bg-[#4F46E5] flex items-center justify-center shadow-xs">
        <span className="text-white font-black text-base tracking-tighter scale-x-75 inline-block">
          M
        </span>
      </div>
      <span className="text-lg font-extrabold tracking-tight text-[#0F172A]">
        MARCKON
      </span>
      {badgeText && (
        <span className="ml-1 text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
          {badgeText}
        </span>
      )}
    </div>
  );

  if (href) {
    return (
      <a href={href} className="inline-flex items-center">
        {content}
      </a>
    );
  }
  return content;
}
