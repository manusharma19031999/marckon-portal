export function generateCreativeReportPdf({ creative, logs, brandEmail }) {
  const sortedLogs = [...(logs || [])].sort(
    (a, b) => new Date(a.played_at).getTime() - new Date(b.played_at).getTime(),
  );

  const totalPlays = sortedLogs.length;
  const durationSec = creative.duration_sec || 15;
  const totalSeconds = sortedLogs.reduce(
    (acc, l) => acc + (l.duration_sec || durationSec),
    0,
  );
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

  let spanDays = 1;
  if (firstLog && lastLog) {
    const diffMs =
      new Date(lastLog.played_at).getTime() -
      new Date(firstLog.played_at).getTime();
    spanDays = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  }

  const avgPlaysPerDay =
    totalPlays > 0 ? (totalPlays / spanDays).toFixed(1) : "0.0";
  const avgRuntimePerDayMin =
    totalPlays > 0 ? (totalSeconds / 60 / spanDays).toFixed(1) : "0.0";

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
    entry.seconds += log.duration_sec || durationSec;
    entry.lastSeen = log.played_at;
  }

  const venueRowsHtml =
    venueMap.size > 0
      ? Array.from(venueMap.values())
          .map(
            (v) => `
          <tr>
            <td><strong>${escapeHtml(v.venueName)}</strong><br/><span class="muted">${escapeHtml(v.cityArea)}</span></td>
            <td><code>${escapeHtml(v.screenCode)}</code></td>
            <td><strong>${v.plays.toLocaleString()}</strong></td>
            <td>${(v.seconds / 60).toFixed(1)} mins</td>
            <td>${new Date(v.lastSeen).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</td>
          </tr>
        `,
          )
          .join("")
      : `<tr><td colspan="5" style="text-align:center;color:#64748b;padding:18px;">No Proof-of-Play telemetry recorded for this creative yet.</td></tr>`;

  const generatedOn = new Date().toLocaleString("en-IN", {
    dateStyle: "full",
    timeStyle: "short",
  });

  const reportHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>MARCKON Proof-of-Play Report — ${escapeHtml(creative.title)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 36px;
      background: #ffffff;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #4F46E5;
      padding-bottom: 18px;
      margin-bottom: 24px;
    }
    .brand-badge {
      display: inline-block;
      background: #4F46E5;
      color: #ffffff;
      font-weight: 800;
      letter-spacing: 0.08em;
      padding: 6px 12px;
      border-radius: 8px;
      font-size: 14px;
    }
    .title {
      font-size: 22px;
      font-weight: 800;
      margin: 10px 0 4px;
    }
    .muted { color: #64748b; font-size: 12px; }
    .meta-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 16px 20px;
      margin-bottom: 22px;
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 10px 24px;
      font-size: 13px;
    }
    .meta-box span.label { color: #64748b; font-weight: 600; display: block; font-size: 11px; text-transform: uppercase; }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-bottom: 26px;
    }
    .kpi {
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 14px;
      background: #ffffff;
    }
    .kpi .k-label { font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; }
    .kpi .k-val { font-size: 22px; font-weight: 800; color: #4F46E5; margin-top: 6px; }
    .kpi .k-sub { font-size: 11px; color: #64748b; margin-top: 2px; }
    h3 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em; color: #334155; margin: 0 0 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th {
      background: #f1f5f9;
      text-align: left;
      padding: 10px 12px;
      font-size: 11px;
      text-transform: uppercase;
      color: #475569;
      border-bottom: 1px solid #cbd5e1;
    }
    td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; }
    code { background: #eef2ff; color: #4F46E5; padding: 2px 6px; border-radius: 4px; font-weight: 700; }
    .footer {
      margin-top: 34px;
      padding-top: 14px;
      border-top: 1px solid #e2e8f0;
      font-size: 11px;
      color: #64748b;
      display: flex;
      justify-content: space-between;
    }
    @media print {
      body { padding: 16px; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="no-print" style="background:#eef2ff;border:1px solid #c7d2fe;padding:10px 14px;border-radius:8px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;">
    <span style="font-size:13px;color:#3730a3;font-weight:600;">MARCKON Verified Proof-of-Play Report Ready</span>
    <button onclick="window.print()" style="background:#4F46E5;color:#fff;border:none;padding:8px 14px;border-radius:6px;font-weight:700;cursor:pointer;">Save as PDF / Print</button>
  </div>

  <div class="header">
    <div>
      <span class="brand-badge">MARCKON DOOH NETWORK</span>
      <div class="title">Campaign Proof-of-Play Report</div>
      <div class="muted">Verified Hardware Telemetry & Slot Execution Audit • Jaipur, India</div>
    </div>
    <div style="text-align:right;">
      <div style="font-size:12px;font-weight:700;">Report Generated</div>
      <div class="muted">${escapeHtml(generatedOn)}</div>
    </div>
  </div>

  <div class="meta-box">
    <div><span class="label">Brand / Advertiser</span><strong>${escapeHtml(creative.brand_name)}</strong> (${escapeHtml(brandEmail || "")})</div>
    <div><span class="label">Creative Campaign Title</span><strong>${escapeHtml(creative.title)}</strong></div>
    <div><span class="label">Ad Format & Slot Duration</span>${creative.media_type.toUpperCase()} (9:16 Full HD) • ${durationSec} sec / play</div>
    <div><span class="label">Campaign Status</span>${creative.approval_status.toUpperCase()}</div>
    <div><span class="label">Ad Play Started On</span>${escapeHtml(startedAtStr)}</div>
    <div><span class="label">Most Recent Execution</span>${escapeHtml(lastPlayedStr)}</div>
  </div>

  <div class="kpi-grid">
    <div class="kpi">
      <div class="k-label">Total Verified Plays</div>
      <div class="k-val">${totalPlays.toLocaleString()}</div>
      <div class="k-sub">Hardware-logged executions</div>
    </div>
    <div class="kpi">
      <div class="k-label">Avg. Plays / Day</div>
      <div class="k-val">${avgPlaysPerDay}</div>
      <div class="k-sub">Across ${spanDays} active day(s)</div>
    </div>
    <div class="kpi">
      <div class="k-label">Total Screen Airtime</div>
      <div class="k-val">${totalMinutes}m</div>
      <div class="k-sub">${totalSeconds.toLocaleString()} total seconds</div>
    </div>
    <div class="kpi">
      <div class="k-label">Avg. Runtime / Day</div>
      <div class="k-val">${avgRuntimePerDayMin}m</div>
      <div class="k-sub">${durationSec}s per slot cycle</div>
    </div>
  </div>

  <h3>Venue-by-Venue Standee Execution Breakdown</h3>
  <table>
    <thead>
      <tr>
        <th>Host Venue & Location</th>
        <th>Standee ID</th>
        <th>Verified Plays</th>
        <th>Total Airtime</th>
        <th>Last Played</th>
      </tr>
    </thead>
    <tbody>
      ${venueRowsHtml}
    </tbody>
  </table>

  <div class="footer">
    <span>MARCKON Contextual DOOH Advertising • app.marckon.com</span>
    <span>Audit Method: Direct Android Standee Player Proof-of-Play Telemetry</span>
  </div>

  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 350);
    };
  </script>
</body>
</html>`;

  const win = window.open("", "_blank", "width=920,height=780");
  if (!win) {
    alert(
      "Please allow pop-ups in your browser to download the MARCKON PDF report.",
    );
    return;
  }
  win.document.open();
  win.document.write(reportHtml);
  win.document.close();
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
