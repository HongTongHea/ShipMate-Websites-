import { useState } from 'react';

/* Smooth SVG Curve Area Chart */
export default function CategoryCurveChart({ data }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const width = 680;
  const height = 225;
  const padL = 36;
  const padR = 26;
  const padT = 24;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxCount = Math.max(0, ...data.map((d) => d.count));
  const maxVal = Math.max(4, Math.ceil(maxCount / 4) * 4 || 4);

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

  const ticks = Array.from(
    new Set([0, Math.round(maxVal * 0.25), Math.round(maxVal * 0.5), Math.round(maxVal * 0.75), maxVal])
  );

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: '100%', height: 'auto', display: 'block' }}
      role="img"
      aria-label="Library forms distribution chart"
      onMouseLeave={() => setHoveredIdx(null)}
    >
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

      {points.map((p, idx) => {
        const isHovered = hoveredIdx === idx;
        return (
          <g
            key={p.value}
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => setHoveredIdx(idx)}
            onClick={() => setHoveredIdx(isHovered ? null : idx)}
          >
            <title>{`${p.label || p.short}: ${p.count} ${p.count === 1 ? 'form' : 'forms'}`}</title>
            {isHovered && (
              <line
                x1={p.x}
                y1={padT}
                x2={p.x}
                y2={padT + plotH}
                stroke="#0E7A3E"
                strokeOpacity="0.28"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
            )}
            <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
            <circle
              cx={p.x}
              cy={p.y}
              r={isHovered ? 6.5 : 5}
              fill={isHovered ? '#0E7A3E' : '#FFFFFF'}
              stroke="#0E7A3E"
              strokeWidth="2.5"
            />
            <text
              x={p.x}
              y={p.y - 11}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill={isHovered ? '#0E7A3E' : 'var(--text-heading)'}
              fontFamily="var(--font-mono)"
            >
              {p.count}
            </text>
            <text
              x={p.x}
              y={height - 10}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight={isHovered ? '700' : '400'}
              fill={isHovered ? 'var(--text-heading)' : 'var(--text-muted)'}
            >
              {p.short}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
