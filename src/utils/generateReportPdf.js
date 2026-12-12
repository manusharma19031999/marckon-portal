export function generateCreativeReportPdf({ creative, logs, brandEmail }) {
  const sortedLogs = [...(logs || [])].sort(
    (a, b) => new Date(a.played_at).getTime() - new Date(b.played_at).getTime(),
  );

  const totalPlays = sortedLogs.length;
  const durationSec = Math.min(
    15,
    Math.max(1, Number(creative.duration_sec) || 15),
  );
  const totalSeconds = totalPlays * durationSec;
  const totalMinutes = (totalSeconds / 60).toFixed(1);

  const firstLog = sortedLogs[0];
  const lastLog = sortedLogs[sortedLogs.length - 1];

  const startedAtStr = firstLog
    ? new Date(firstLog.played_at).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "Not started yet";

  const lastPlayedStr = lastLog
    ? new Date(lastLog.played_at).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

  // Count distinct active calendar days in IST (YYYY-MM-DD)
  const toIstDateKey = (isoStr) =>
    new Date(isoStr).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  const activeDateKeys = new Set(
    sortedLogs.map((l) => toIstDateKey(l.played_at)),
  );
  const activeDays = Math.max(1, activeDateKeys.size);

  const avgPlaysPerDay =
    totalPlays > 0 ? (totalPlays / activeDays).toFixed(1) : "0.0";
  const avgRuntimePerDayMin =
    totalPlays > 0 ? (totalSeconds / 60 / activeDays).toFixed(1) : "0.0";

  const venueMap = new Map();
  for (const log of sortedLogs) {
    const venueName = log.screens?.venue_name || "Assigned Standee";
    const screenCode = log.screens?.screen_code || "—";
    const cityArea = log.screens?.city_area || "Jaipur";
    const key = `${screenCode}|${venueName}`;
    if (!venueMap.has(key)) {
      venueMap.set(key, {
        venueName,
        screenCode,
        cityArea,
        plays: 0,
        seconds: 0,
        lastSeen: log.played_at,
      });
    }
    const entry = venueMap.get(key);
    entry.plays += 1;
    entry.seconds = entry.plays * durationSec;
    entry.lastSeen = log.played_at;
  }

  const venueRowsHtml =
    venueMap.size > 0
      ? Array.from(venueMap.values())
          .map(
            (v) => `
          <tr>
            <td>
              <div class="venue-name">${escapeHtml(v.venueName)}</div>
              <div class="venue-sub">${escapeHtml(v.cityArea)}</div>
            </td>
            <td><span class="code-pill">${escapeHtml(v.screenCode)}</span></td>
            <td class="num-cell"><strong>${v.plays.toLocaleString()}</strong></td>
            <td class="num-cell">${(v.seconds / 60).toFixed(1)} mins</td>
            <td class="date-cell">${new Date(v.lastSeen).toLocaleString(
              "en-IN",
              {
                dateStyle: "medium",
                timeStyle: "short",
              },
            )}</td>
          </tr>
        `,
          )
          .join("")
      : `<tr><td colspan="5" class="empty-row">No Proof-of-Play telemetry recorded for this creative yet.</td></tr>`;

  const generatedOn = new Date().toLocaleString("en-IN", {
    dateStyle: "long",
    timeStyle: "short",
  });

  const logoUrl = `${window.location.origin}/favicon.png`;

  const reportHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title></title>
  <style>
    @page {
      size: A4;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #0f172a;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    }
    .page {
      width: 100%;
      min-height: 297mm;
      padding: 15mm 16mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    /* Executive Navy Header */
    .hero-header {
      background: linear-gradient(135deg, #0B2145 0%, #102C5B 100%);
      color: #ffffff;
      border-radius: 14px;
      padding: 20px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      margin-bottom: 22px;
    }
    .brand-lockup {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .logo-frame {
      width: 64px;
      height: 64px;
      border-radius: 12px;
      overflow: hidden;
      background: #0B2145;
      border: 1.5px solid rgba(255, 255, 255, 0.22);
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .logo-frame img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .eyebrow {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #93C5FD;
      margin-bottom: 4px;
    }
    .doc-title {
      font-size: 21px;
      font-weight: 800;
      letter-spacing: -0.01em;
      margin: 0;
      color: #ffffff;
    }
    .doc-subtitle {
      font-size: 11.5px;
      color: #CBD5E1;
      margin-top: 3px;
    }
    .report-stamp {
      text-align: right;
      border-left: 1px solid rgba(255, 255, 255, 0.16);
      padding-left: 18px;
      flex-shrink: 0;
    }
    .stamp-label {
      font-size: 9.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #93C5FD;
    }
    .stamp-date {
      font-size: 12px;
      font-weight: 600;
      color: #ffffff;
      margin-top: 3px;
    }
    .stamp-badge {
      display: inline-block;
      margin-top: 6px;
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      background: rgba(16, 185, 129, 0.18);
      color: #6EE7B7;
      border: 1px solid rgba(110, 231, 183, 0.35);
      padding: 2px 8px;
      border-radius: 999px;
    }

    /* Campaign Metadata Grid */
    .meta-card {
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      padding: 16px 20px;
      margin-bottom: 20px;
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px 28px;
    }
    .meta-item .m-label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #64748B;
      margin-bottom: 3px;
    }
    .meta-item .m-val {
      font-size: 13px;
      font-weight: 600;
      color: #0F172A;
    }
    .status-pill {
      display: inline-block;
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.04em;
      padding: 2px 9px;
      border-radius: 999px;
      background: #ECFDF5;
      color: #047857;
      border: 1px solid #A7F3D0;
    }

    /* KPI Summary Row */
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-bottom: 24px;
    }
    .kpi-card {
      border: 1px solid #E2E8F0;
      border-top: 3px solid #0B2145;
      border-radius: 11px;
      padding: 14px 14px 13px;
      background: #FFFFFF;
    }
    .kpi-card.accent {
      border-top-color: #4F46E5;
      background: #FAFAFF;
    }
    .kpi-label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #64748B;
    }
    .kpi-value {
      font-size: 23px;
      font-weight: 800;
      color: #0B2145;
      margin: 5px 0 3px;
      letter-spacing: -0.02em;
    }
    .kpi-card.accent .kpi-value {
      color: #4F46E5;
    }
    .kpi-sub {
      font-size: 10.5px;
      color: #64748B;
    }

    /* Section Heading & Audit Table */
    .section-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 10px;
    }
    .section-title {
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.07em;
      color: #0B2145;
      margin: 0;
    }
    .section-note {
      font-size: 10.5px;
      color: #64748B;
    }
    table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      border: 1px solid #E2E8F0;
      border-radius: 11px;
      overflow: hidden;
      font-size: 12.5px;
    }
    thead th {
      background: #0B2145;
      color: #F8FAFC;
      text-align: left;
      padding: 10px 14px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    thead th.num-cell {
      text-align: right;
    }
    tbody td {
      padding: 11px 14px;
      border-bottom: 1px solid #E2E8F0;
      vertical-align: middle;
    }
    tbody tr:last-child td {
      border-bottom: none;
    }
    tbody tr:nth-child(even) {
      background: #F8FAFC;
    }
    .venue-name {
      font-weight: 700;
      color: #0F172A;
    }
    .venue-sub {
      font-size: 11px;
      color: #64748B;
      margin-top: 1px;
    }
    .code-pill {
      display: inline-block;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 11px;
      font-weight: 700;
      background: #EEF2FF;
      color: #3730A3;
      border: 1px solid #C7D2FE;
      padding: 2px 8px;
      border-radius: 6px;
    }
    .num-cell {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
    .date-cell {
      color: #334155;
      font-size: 11.5px;
    }
    .empty-row {
      text-align: center;
      color: #64748B;
      padding: 22px;
    }

    /* Footer */
    .report-footer {
      margin-top: 28px;
      padding-top: 12px;
      border-top: 1px solid #CBD5E1;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 10.5px;
      color: #64748B;
    }
    .footer-brand {
      font-weight: 700;
      color: #0B2145;
    }
  </style>
</head>
<body>
  <div class="page">
    <div>
      <!-- Official MARCKON Executive Header -->
      <div class="hero-header">
        <div class="brand-lockup">
          <div class="logo-frame">
            <img src="${logoUrl}" alt="MARCKON" />
          </div>
          <div>
            <div class="eyebrow">MARCKON Contextual DOOH Network</div>
            <h1 class="doc-title">Campaign Proof-of-Play Report</h1>
            <div class="doc-subtitle">Verified Hardware Telemetry &amp; Slot Execution Audit • Jaipur, India</div>
          </div>
        </div>

        <div class="report-stamp">
          <div class="stamp-label">Audit Generated</div>
          <div class="stamp-date">${escapeHtml(generatedOn)}</div>
          <div class="stamp-badge">✓ Hardware Verified</div>
        </div>
      </div>

      <!-- Campaign Metadata -->
      <div class="meta-card">
        <div class="meta-item">
          <div class="m-label">Brand / Advertiser</div>
          <div class="m-val">${escapeHtml(creative.brand_name)} <span style="font-weight:400;color:#64748B;">(${escapeHtml(brandEmail || "")})</span></div>
        </div>
        <div class="meta-item">
          <div class="m-label">Creative Campaign Title</div>
          <div class="m-val">${escapeHtml(creative.title)}</div>
        </div>
        <div class="meta-item">
          <div class="m-label">Ad Format &amp; Slot Duration</div>
          <div class="m-val">${creative.media_type.toUpperCase()} (9:16 Full HD) • ${durationSec} sec / play</div>
        </div>
        <div class="meta-item">
          <div class="m-label">Campaign Status</div>
          <div class="m-val"><span class="status-pill">${escapeHtml(creative.approval_status.toUpperCase())}</span></div>
        </div>
        <div class="meta-item">
          <div class="m-label">Ad Play Started On</div>
          <div class="m-val">${escapeHtml(startedAtStr)}</div>
        </div>
        <div class="meta-item">
          <div class="m-label">Most Recent Execution</div>
          <div class="m-val">${escapeHtml(lastPlayedStr)}</div>
        </div>
      </div>

      <!-- 4 Executive KPI Cards -->
      <div class="kpi-grid">
        <div class="kpi-card accent">
          <div class="kpi-label">Total Verified Plays</div>
          <div class="kpi-value">${totalPlays.toLocaleString()}</div>
          <div class="kpi-sub">Hardware-logged executions</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Avg. Plays / Day</div>
          <div class="kpi-value">${avgPlaysPerDay}</div>
          <div class="kpi-sub">Across ${activeDays} active day(s)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Total Screen Airtime</div>
          <div class="kpi-value">${totalMinutes}m</div>
          <div class="kpi-sub">${totalSeconds.toLocaleString()} total seconds</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Avg. Runtime / Day</div>
          <div class="kpi-value">${avgRuntimePerDayMin}m</div>
          <div class="kpi-sub">${durationSec}s per slot cycle</div>
        </div>
      </div>

      <!-- Venue Breakdown Table -->
      <div class="section-header">
        <h3 class="section-title">Venue-by-Venue Standee Execution Breakdown</h3>
        <span class="section-note">43″ Portrait Full HD Standees</span>
      </div>

      <table>
        <thead>
          <tr>
            <th>Host Venue &amp; Location</th>
            <th>Standee ID</th>
            <th class="num-cell">Verified Plays</th>
            <th class="num-cell">Total Airtime</th>
            <th>Last Played</th>
          </tr>
        </thead>
        <tbody>
          ${venueRowsHtml}
        </tbody>
      </table>
    </div>

    <!-- Clean Document Footer -->
    <div class="report-footer">
      <span><span class="footer-brand">MARCKON</span> Contextual DOOH Advertising • marckon.com</span>
      <span>Audit Source: Direct Android Standee Player Proof-of-Play Telemetry</span>
    </div>
  </div>
</body>
</html>`;

  // Print via hidden iframe so no "about:blank" tab or browser header/footer text appears
  const existingFrame = document.getElementById("marckon-print-frame");
  if (existingFrame) existingFrame.remove();

  const iframe = document.createElement("iframe");
  iframe.id = "marckon-print-frame";
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(reportHtml);
  doc.close();

  iframe.onload = () => {
    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    }, 300);
  };
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
