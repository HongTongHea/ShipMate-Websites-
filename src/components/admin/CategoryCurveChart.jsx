/* Smooth SVG Curve Area Chart */
export default function CategoryCurveChart({ data }) {
  const width = 680;
  const height = 225;
  const padL = 36;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxVal = Math.max(8, ...data.map((d) => d.count));

  const points = data.map((d, i) => {
    const x = padL + (i / Math.max(1, data.length - 1)) * plotW;
    const y = padT + plotH - (d.count / maxVal) * plotH;
    return { ...d, x, y };
  });

  let linePath = '';
  points.forEach((p, i) => {
    if (i === 0) {
      linePath += `M ${p.x} ${p.y}`;
    } else {
      const prev = points[i - 1];
      const cx = (prev.x + p.x) / 2;
      linePath += ` C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`;
    }
  });

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${padT + plotH} L ${points[0].x} ${padT + plotH} Z`
      : '';

  const ticks = [0, Math.round(maxVal * 0.33), Math.round(maxVal * 0.66), maxVal];

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label="Library forms distribution chart">
      <defs>
        <linearGradient id="admAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0E7A3E" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#0E7A3E" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {ticks.map((t) => {
        const y = padT + plotH - (t / maxVal) * plotH;
        return (
          <g key={t}>
            <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="var(--border-subtle)" strokeDasharray="3 4" />
            <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="11" fill="var(--text-muted)" fontFamily="var(--font-mono)">
              {t}
            </text>
          </g>
        );
      })}

      <path d={areaPath} fill="url(#admAreaGrad)" />
      <path d={linePath} fill="none" stroke="#0E7A3E" strokeWidth="2.8" strokeLinecap="round" />

      {points.map((p) => (
        <g key={p.value}>
          <circle cx={p.x} cy={p.y} r="5" fill="#FFFFFF" stroke="#0E7A3E" strokeWidth="2.5" />
          <text x={p.x} y={p.y - 11} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--text-heading)" fontFamily="var(--font-mono)">
            {p.count}
          </text>
          <text x={p.x} y={height - 10} textAnchor="middle" fontSize="11" fill="var(--text-muted)">
            {p.short}
          </text>
        </g>
      ))}
    </svg>
  );
}
