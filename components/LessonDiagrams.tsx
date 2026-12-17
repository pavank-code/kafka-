'use client';

import React from 'react';
import Image from 'next/image';

interface DiagramProps {
  diagramId: string;
}

const HERO_IMAGES: Record<string, { src: string; alt: string }> = {
  'kafka-hero': {
    src: '/images/heroes/kafka_hero_diagram_1797509839510.jpg',
    alt: '3D isometric distributed message queue partitions P0-P2, producer, and independent consumer groups',
  },
  'rl-hero': {
    src: '/images/heroes/rate_limiter_hero_diagram_1797509837726.jpg',
    alt: '3D isometric distributed rate limiter API gateway with token bucket and Redis cluster',
  },
  'cache-hero': {
    src: '/images/heroes/cache_hero_diagram_1797509839855.jpg',
    alt: '3D isometric consistent hashing ring with distributed Redis cache shards and virtual nodes',
  },
  'kv-hero': {
    src: '/images/heroes/kv_store_hero_diagram_1797509837558.jpg',
    alt: '3D isometric distributed key-value store quorum replication and LSM-tree storage stack',
  },
  'lock-hero': {
    src: '/images/heroes/lock_hero_diagram_1797509841184.jpg',
    alt: '3D isometric Raft distributed lock cluster with monotonic fencing tokens protecting a storage vault',
  },
  'id-hero': {
    src: '/images/heroes/snowflake_hero_diagram_1797509838113.jpg',
    alt: '3D isometric 64-bit Snowflake unique ID layout hovering above independent generator servers',
  },
};

type SymbolKind =
  | 'gears'
  | 'bucket'
  | 'server'
  | 'pin'
  | 'logs'
  | 'database'
  | 'bell'
  | 'key'
  | 'chart'
  | 'pill'
  | 'shield'
  | 'tokenBucket'
  | 'ring'
  | 'lock'
  | 'chip'
  | 'clock'
  | 'gauge'
  | 'terminal';

function TechSymbol({
  x,
  y,
  kind,
  accent = 'var(--ink)',
  muted = false,
}: {
  x: number;
  y: number;
  kind: SymbolKind;
  accent?: string;
  muted?: boolean;
}) {
  const stroke = muted ? 'var(--muted)' : 'var(--ink)';
  const accentColor = muted ? 'var(--muted)' : accent;

  switch (kind) {
    case 'gears':
      return (
        <g transform={`translate(${x}, ${y})`} stroke={stroke} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="-6" cy="-4" r="7" fill="var(--canvas)" />
          <circle cx="-6" cy="-4" r="2.5" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1={-6 + Math.cos((deg * Math.PI) / 180) * 7}
              y1={-4 + Math.sin((deg * Math.PI) / 180) * 7}
              x2={-6 + Math.cos((deg * Math.PI) / 180) * 9.5}
              y2={-4 + Math.sin((deg * Math.PI) / 180) * 9.5}
            />
          ))}
          <circle cx="7" cy="6" r="5.5" fill="var(--canvas)" />
          <circle cx="7" cy="6" r="2" />
          {[22, 82, 142, 202, 262, 322].map((deg) => (
            <line
              key={deg}
              x1={7 + Math.cos((deg * Math.PI) / 180) * 5.5}
              y1={6 + Math.sin((deg * Math.PI) / 180) * 5.5}
              x2={7 + Math.cos((deg * Math.PI) / 180) * 7.8}
              y2={6 + Math.sin((deg * Math.PI) / 180) * 7.8}
            />
          ))}
        </g>
      );

    case 'bucket':
      return (
        <g transform={`translate(${x}, ${y})`} stroke={stroke} strokeWidth="1.6" fill="none" strokeLinejoin="round">
          <path d="M -12 -8 L -9 13 C -9 15 9 15 9 13 L 12 -8 Z" fill="var(--canvas)" />
          <ellipse cx="0" cy="-8" rx="12" ry="4" fill="var(--surface-card)" />
          <path d="M -10 -12 C -10 -20 10 -20 10 -12" strokeWidth="1.4" />
          <text x="0" y="3" textAnchor="middle" fill={accentColor} stroke="none" fontSize="6.5" fontWeight="700" className="font-mono-tech">
            1011
          </text>
          <text x="0" y="10" textAnchor="middle" fill={accentColor} stroke="none" fontSize="6.5" fontWeight="700" className="font-mono-tech">
            0110
          </text>
        </g>
      );

    case 'server':
      return (
        <g transform={`translate(${x}, ${y})`} stroke={stroke} strokeWidth="1.6" fill="none" strokeLinejoin="round">
          <rect x="-13" y="-14" width="26" height="12" rx="2" fill="var(--canvas)" />
          <rect x="-13" y="1" width="26" height="12" rx="2" fill="var(--surface-card)" />
          <circle cx="-7" cy="-8" r="1.5" fill={accentColor} stroke="none" />
          <circle cx="-7" cy="7" r="1.5" fill="var(--link)" stroke="none" />
          <line x1="-1" y1="-8" x2="8" y2="-8" strokeWidth="1.5" />
          <line x1="-1" y1="7" x2="8" y2="7" strokeWidth="1.5" />
        </g>
      );

    case 'pin':
      return (
        <g transform={`translate(${x}, ${y})`} stroke={stroke} strokeWidth="1.6" fill="none" strokeLinejoin="round">
          <ellipse cx="0" cy="12" rx="11" ry="3.5" fill="var(--surface-card)" />
          <path d="M 0 11 C -7 2 -10 -4 -10 -8 A 10 10 0 1 1 10 -8 C 10 -4 7 2 0 11 Z" fill={accentColor} opacity="0.22" stroke="none" />
          <path d="M 0 11 C -7 2 -10 -4 -10 -8 A 10 10 0 1 1 10 -8 C 10 -4 7 2 0 11 Z" />
          <circle cx="0" cy="-8" r="3.5" fill="var(--canvas)" />
        </g>
      );

    case 'logs':
      return (
        <g transform={`translate(${x}, ${y})`} stroke={stroke} strokeWidth="1.5" fill="none" strokeLinejoin="round">
          <rect x="-14" y="-13" width="28" height="26" rx="2.5" fill="var(--canvas)" />
          <line x1="-9" y1="-7" x2="9" y2="-7" stroke={accentColor} strokeWidth="2.2" />
          <line x1="-9" y1="-2" x2="9" y2="-2" />
          <line x1="-9" y1="3" x2="9" y2="3" />
          <line x1="-9" y1="8" x2="5" y2="8" />
          <rect x="6" y="6.5" width="4" height="3" fill={accentColor} stroke="none" />
        </g>
      );

    case 'database':
      return (
        <g transform={`translate(${x}, ${y})`} stroke={stroke} strokeWidth="1.6" fill="none">
          <path d="M -12 -9 L -12 9 C -12 13 12 13 12 9 L 12 -9 Z" fill="var(--canvas)" />
          <ellipse cx="0" cy="-9" rx="12" ry="4.2" fill="var(--surface-card)" />
          <path d="M -12 -3 C -12 1 12 1 12 -3" />
          <path d="M -12 3 C -12 7 12 7 12 3" />
        </g>
      );

    case 'bell':
      return (
        <g transform={`translate(${x}, ${y})`} stroke={stroke} strokeWidth="1.6" fill="none" strokeLinejoin="round">
          <path d="M -9 6 L -7 -4 A 7 7 0 0 1 7 -4 L 9 6 L 12 9 L -12 9 Z" fill="var(--surface-card)" />
          <path d="M -3 9 A 3 3 0 0 0 3 9" />
          <circle cx="8" cy="-8" r="3.2" fill={accentColor} stroke="none" />
        </g>
      );

    case 'key':
      return (
        <g transform={`translate(${x}, ${y})`} stroke={stroke} strokeWidth="1.6" fill="none" strokeLinejoin="round">
          <circle cx="-8" cy="0" r="6.5" fill="var(--surface-card)" />
          <circle cx="-8" cy="0" r="2.2" fill={accentColor} stroke="none" />
          <path d="M -1.5 0 L 14 0 L 14 5 M 9 0 L 9 4" />
        </g>
      );

    case 'chart':
      return (
        <g transform={`translate(${x}, ${y})`} stroke={stroke} strokeWidth="1.5" fill="none" strokeLinejoin="round">
          <rect x="-14" y="-12" width="28" height="20" rx="2" fill="var(--canvas)" />
          <line x1="-5" y1="8" x2="-7" y2="13" />
          <line x1="5" y1="8" x2="7" y2="13" />
          <line x1="-10" y1="13" x2="10" y2="13" />
          <rect x="-9" y="-1" width="4" height="6" fill="var(--link)" stroke="none" />
          <rect x="-2" y="-6" width="4" height="11" fill={accentColor} stroke="none" />
          <rect x="5" y="-3" width="4" height="8" fill="var(--ink)" stroke="none" />
        </g>
      );

    case 'pill':
      return (
        <g transform={`translate(${x}, ${y})`} stroke={stroke} strokeWidth="1.5" fill="none">
          <rect x="-15" y="-8" width="30" height="16" rx="8" fill="var(--canvas)" />
          {[-8, 0, 8].map((px) => (
            <g key={px}>
              <rect x={px - 2.5} y="-4.5" width="5" height="9" rx="2.5" fill="var(--surface-card)" />
              <line x1={px - 2.5} y1="0" x2={px + 2.5} y2="0" stroke={accentColor} strokeWidth="1.4" />
            </g>
          ))}
        </g>
      );

    case 'shield':
      return (
        <g transform={`translate(${x}, ${y})`} stroke={stroke} strokeWidth="1.6" fill="none" strokeLinejoin="round">
          <path d="M 0 -14 L 12 -9 L 10 3 C 9 9 0 14 0 14 C 0 14 -9 9 -10 3 L -12 -9 Z" fill="var(--canvas)" />
          <path d="M -4 0 L -1 3 L 5 -4" stroke={accentColor} strokeWidth="2.2" />
        </g>
      );

    case 'tokenBucket':
      return (
        <g transform={`translate(${x}, ${y})`} stroke={stroke} strokeWidth="1.5" fill="none">
          <path d="M -11 -10 L -10 10 C -10 13 10 13 10 10 L 11 -10" fill="var(--canvas)" />
          <ellipse cx="0" cy="-10" rx="11" ry="3.5" fill="var(--surface-card)" />
          <ellipse cx="0" cy="6" rx="7" ry="2.5" fill={accentColor} stroke="none" />
          <ellipse cx="0" cy="1" rx="7" ry="2.5" fill={accentColor} opacity="0.7" stroke="none" />
          <ellipse cx="0" cy="-4" rx="7" ry="2.5" fill={accentColor} opacity="0.45" stroke="none" />
        </g>
      );

    case 'ring':
      return (
        <g transform={`translate(${x}, ${y})`} stroke={stroke} strokeWidth="1.6" fill="none">
          <circle cx="0" cy="0" r="12" stroke="var(--link)" strokeWidth="2" />
          <circle cx="0" cy="-12" r="3" fill={accentColor} stroke="none" />
          <circle cx="10.5" cy="6" r="3" fill="var(--link)" stroke="none" />
          <circle cx="-10.5" cy="6" r="3" fill="var(--ink)" stroke="none" />
        </g>
      );

    case 'lock':
      return (
        <g transform={`translate(${x}, ${y})`} stroke={stroke} strokeWidth="1.6" fill="none" strokeLinejoin="round">
          <path d="M -6 -3 L -6 -8 A 6 6 0 0 1 6 -8 L 6 -3" />
          <rect x="-10" y="-3" width="20" height="15" rx="2.5" fill="var(--canvas)" />
          <circle cx="0" cy="4" r="2.2" fill={accentColor} stroke="none" />
          <line x1="0" y1="6" x2="0" y2="9" stroke={accentColor} strokeWidth="2" />
        </g>
      );

    case 'chip':
      return (
        <g transform={`translate(${x}, ${y})`} stroke={stroke} strokeWidth="1.5" fill="none">
          <rect x="-9" y="-9" width="18" height="18" rx="2" fill="var(--canvas)" />
          <rect x="-4" y="-4" width="8" height="8" fill={accentColor} opacity="0.25" stroke={accentColor} />
          {[-5, 0, 5].map((o) => (
            <g key={o}>
              <line x1={o} y1="-13" x2={o} y2="-9" />
              <line x1={o} y1="9" x2={o} y2="13" />
              <line x1="-13" y1={o} x2="-9" y2={o} />
              <line x1="9" y1={o} x2="13" y2={o} />
            </g>
          ))}
        </g>
      );

    case 'clock':
      return (
        <g transform={`translate(${x}, ${y})`} stroke={stroke} strokeWidth="1.6" fill="none">
          <circle cx="0" cy="0" r="12" fill="var(--canvas)" />
          <line x1="0" y1="0" x2="0" y2="-7" stroke={accentColor} strokeWidth="2" strokeLinecap="round" />
          <line x1="0" y1="0" x2="6" y2="3" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'gauge':
      return (
        <g transform={`translate(${x}, ${y})`} stroke={stroke} strokeWidth="1.6" fill="none">
          <path d="M -12 7 A 12 12 0 1 1 12 7" fill="var(--canvas)" />
          <line x1="0" y1="5" x2="7" y2="-4" stroke={accentColor} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="0" cy="5" r="2.2" fill="var(--ink)" stroke="none" />
        </g>
      );

    case 'terminal':
    default:
      return (
        <g transform={`translate(${x}, ${y})`} stroke={stroke} strokeWidth="1.6" fill="none" strokeLinejoin="round">
          <rect x="-14" y="-11" width="28" height="22" rx="2" fill="var(--canvas)" />
          <path d="M -8 -4 L -3 0 L -8 4" stroke={accentColor} strokeWidth="2" />
          <line x1="1" y1="4" x2="8" y2="4" />
        </g>
      );
  }
}

function SvgArrowDefs() {
  return (
    <defs>
      <marker id="arrow-ink" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--ink)" />
      </marker>
      <marker id="arrow-orange" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--primary)" />
      </marker>
      <marker id="arrow-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--link)" />
      </marker>
      <marker id="arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--muted)" />
      </marker>
    </defs>
  );
}

function StepBadge({ x, y, num, color = 'var(--primary)' }: { x: number; y: number; num: string; color?: string }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <circle cx="0" cy="0" r="10" fill={color} />
      <text x="0" y="3.5" textAnchor="middle" fill="var(--on-primary)" fontSize="10" fontWeight="700" className="font-mono-tech">
        {num}
      </text>
    </g>
  );
}

/**
 * IconNode: Renders Engineering Atlas style symbol + bold title + muted subtitle
 */
function IconNode({
  cx,
  cy,
  symbol,
  title,
  sub,
  accent = 'var(--primary)',
  muted = false,
  boxed = false,
  w = 112,
}: {
  cx: number;
  cy: number;
  symbol: SymbolKind;
  title: string;
  sub?: string;
  accent?: string;
  muted?: boolean;
  boxed?: boolean;
  w?: number;
}) {
  return (
    <g opacity={muted ? 0.52 : 1}>
      {boxed && (
        <rect
          x={cx - w / 2}
          y={cy - 34}
          width={w}
          height={68}
          rx="4"
          fill="var(--canvas)"
          stroke={muted ? 'var(--muted)' : accent}
          strokeWidth="1.4"
        />
      )}
      <TechSymbol x={cx} y={cy - 6} kind={symbol} accent={accent} muted={muted} />
      <text
        x={cx}
        y={cy + 20}
        textAnchor="middle"
        fill={muted ? 'var(--muted)' : 'var(--ink)'}
        fontSize="11.5"
        fontWeight="700"
        className="font-serif-body"
      >
        {title}
      </text>
      {sub && (
        <text
          x={cx}
          y={cy + 33}
          textAnchor="middle"
          fill="var(--muted)"
          fontSize="9.5"
          className="font-mono-tech"
        >
          {sub}
        </text>
      )}
    </g>
  );
}

function NodeBox({
  x,
  y,
  w,
  h,
  title,
  sub,
  symbol,
  highlight = false,
  muted = false,
  blue = false,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  sub?: string;
  symbol?: SymbolKind;
  highlight?: boolean;
  muted?: boolean;
  blue?: boolean;
}) {
  const stroke = highlight ? 'var(--primary)' : blue ? 'var(--link)' : muted ? 'var(--muted)' : 'var(--ink)';
  const fill = highlight ? 'var(--canvas)' : 'var(--canvas-soft)';
  const strokeWidth = highlight ? 1.8 : 1.25;
  const accent = highlight ? 'var(--primary)' : blue ? 'var(--link)' : 'var(--ink)';

  return (
    <g opacity={muted ? 0.65 : 1}>
      <rect x={x + 2} y={y + 2} width={w} height={h} rx="3" fill={stroke} opacity={muted ? 0.14 : 0.22} />
      <rect x={x} y={y} width={w} height={h} rx="3" fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
      {symbol ? (
        <>
          <TechSymbol x={x + 22} y={y + h / 2} kind={symbol} accent={accent} muted={muted} />
          <text
            x={x + 42}
            y={sub ? y + h / 2 - 3 : y + h / 2 + 4}
            textAnchor="start"
            fill={muted ? 'var(--muted)' : 'var(--ink)'}
            fontSize="11"
            fontWeight="700"
            className="font-mono-tech"
          >
            {title}
          </text>
          {sub && (
            <text
              x={x + 42}
              y={y + h / 2 + 12}
              textAnchor="start"
              fill={highlight ? 'var(--primary)' : blue ? 'var(--link)' : 'var(--body)'}
              fontSize="9.5"
              className="font-mono-tech"
            >
              {sub}
            </text>
          )}
        </>
      ) : (
        <>
          <text
            x={x + w / 2}
            y={sub ? y + h / 2 - 4 : y + h / 2 + 4}
            textAnchor="middle"
            fill={muted ? 'var(--muted)' : 'var(--ink)'}
            fontSize="11.5"
            fontWeight="700"
            className="font-mono-tech"
          >
            {title}
          </text>
          {sub && (
            <text
              x={x + w / 2}
              y={y + h / 2 + 12}
              textAnchor="middle"
              fill={highlight ? 'var(--primary)' : blue ? 'var(--link)' : 'var(--body)'}
              fontSize="9.5"
              className="font-mono-tech"
            >
              {sub}
            </text>
          )}
        </>
      )}
    </g>
  );
}

function ActionStepArrow({
  x1,
  y1,
  x2,
  y2,
  verb,
  num,
  color = 'var(--link)',
  marker = 'url(#arrow-blue)',
  dashed = false,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  verb: string;
  num: string;
  color?: string;
  marker?: string;
  dashed?: boolean;
}) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  return (
    <g>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={color}
        strokeWidth="1.9"
        strokeDasharray={dashed ? '5 4' : undefined}
        markerEnd={marker}
      />
      <text x={mx} y={my - 14} textAnchor="middle" fill={color} fontSize="10" fontStyle="italic" className="font-serif-body">
        {verb}
      </text>
      <StepBadge x={mx} y={my} num={num} color={color} />
    </g>
  );
}

export function LessonDiagram({ diagramId }: DiagramProps) {
  const heroAsset = HERO_IMAGES[diagramId];
  if (heroAsset) {
    return (
      <div className="relative w-full aspect-video bg-[#0b0b0c] overflow-hidden">
        <Image
          src={heroAsset.src}
          alt={heroAsset.alt}
          fill
          sizes="(max-width: 768px) 100vw, 780px"
          className="object-cover"
          priority={diagramId === 'kafka-hero'}
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  switch (diagramId) {
    case 'kafka-fig1-overview':
      return (
        <svg viewBox="0 0 820 355" className="w-full h-auto block" role="img" aria-label="Kafka architecture overview with symbols">
          <SvgArrowDefs />
          <rect x="0" y="0" width="820" height="355" fill="var(--canvas)" />

          {/* Dashed Broker Cluster Boundary (matching Engineering Atlas Fig. 1 layout) */}
          <rect
            x="170"
            y="26"
            width="368"
            height="278"
            rx="12"
            fill="var(--canvas-soft)"
            stroke="var(--link)"
            strokeWidth="1.4"
            strokeDasharray="6 4"
          />
          <rect x="184" y="15" width="128" height="22" rx="3" fill="var(--canvas)" stroke="var(--link)" strokeWidth="1.2" />
          <text x="248" y="30" textAnchor="middle" fill="var(--link)" fontSize="9.5" fontWeight="700" className="font-mono-tech">
            BROKER CLUSTER
          </text>

          {/* Top Control & Tiering Row */}
          <IconNode cx={260} cy={82} symbol="gears" title="Controller" sub="KRaft quorum" accent="var(--ink)" />
          <IconNode cx={418} cy={82} symbol="bucket" title="Object store" sub="7 days cold" accent="var(--primary)" />

          {/* Dashed off-hot-path links */}
          <line x1="260" y1="126" x2="260" y2="176" stroke="var(--muted)" strokeWidth="1.4" strokeDasharray="3 3" markerEnd="url(#arrow-muted)" />
          <line x1="398" y1="178" x2="412" y2="128" stroke="var(--muted)" strokeWidth="1.4" strokeDasharray="3 3" markerEnd="url(#arrow-muted)" />

          {/* Main Data Pipeline Row */}
          <IconNode cx={72} cy={222} symbol="server" title="Order service" sub="batch by key" accent="var(--ink)" />
          <ActionStepArrow x1={104} y1={220} x2={198} y2={220} verb="batch" num="1" color="var(--link)" marker="url(#arrow-blue)" />

          <IconNode cx={232} cy={222} symbol="pin" title="Metadata" sub="leader map" accent="var(--primary)" />
          <ActionStepArrow x1={264} y1={220} x2={316} y2={220} verb="route" num="2" color="var(--link)" marker="url(#arrow-blue)" />

          <IconNode cx={352} cy={222} symbol="logs" title="Leader" sub="append to log" accent="var(--primary)" />
          <ActionStepArrow x1={382} y1={220} x2={444} y2={220} verb="replicate" num="3" color="var(--link)" marker="url(#arrow-blue)" />

          <IconNode cx={478} cy={222} symbol="database" title="Followers" sub="in-sync copies" accent="var(--ink)" />

          {/* Fan-out to Consumer Groups + Dead Letters */}
          <path d="M 478 182 L 478 78 L 570 78" fill="none" stroke="var(--muted)" strokeWidth="1.4" markerEnd="url(#arrow-muted)" />
          <IconNode cx={612} cy={78} symbol="bell" title="Notify group" sub="own offsets" accent="var(--primary)" />
          <ActionStepArrow x1={648} y1={78} x2={718} y2={78} verb="commit" num="5" color="var(--link)" marker="url(#arrow-blue)" />
          <IconNode cx={756} cy={78} symbol="key" title="Offsets" sub="resume point" accent="var(--primary)" />

          <ActionStepArrow x1={514} y1={220} x2={576} y2={220} verb="fetch" num="4" color="var(--link)" marker="url(#arrow-blue)" />
          <IconNode cx={612} cy={222} symbol="chart" title="Analytics" sub="own offsets" accent="var(--link)" />

          <ActionStepArrow x1={648} y1={220} x2={714} y2={220} verb="park" num="6" color="var(--primary)" marker="url(#arrow-orange)" dashed />
          <IconNode cx={754} cy={222} symbol="pill" title="Dead letters" sub="after retries" accent="var(--primary)" />

          {/* Bottom-right Editorial Callout Box (matching Engineering Atlas callout) */}
          <rect x="536" y="280" width="262" height="58" rx="6" fill="var(--surface-card)" stroke="var(--primary)" strokeWidth="1.2" />
          <text x="550" y="300" fill="var(--ink)" fontSize="10.5" fontWeight="700" className="font-serif-body">
            One log, many readers:
          </text>
          <text x="550" y="315" fill="var(--body)" fontSize="10" className="font-serif-body">
            messages stay after a read; each
          </text>
          <text x="550" y="328" fill="var(--body)" fontSize="10" className="font-serif-body">
            consumer group tracks its own offset.
          </text>
        </svg>
      );

    case 'kafka-fig2-entities':
      return (
        <svg viewBox="0 0 820 270" className="w-full h-auto block" role="img" aria-label="On-disk segment and sparse index layout">
          <SvgArrowDefs />
          <rect x="0" y="0" width="820" height="270" fill="var(--canvas-soft)" />
          <NodeBox x={24} y={24} w={215} h={68} symbol="logs" title="TOPIC: ORDERS.EVENTS" sub="64 Partitions · RF = 3" />
          <line x1="239" y1="58" x2="288" y2="58" stroke="var(--ink)" strokeWidth="1.8" markerEnd="url(#arrow-ink)" />
          <NodeBox x={294} y={24} w={235} h={68} symbol="pin" title="PARTITION 0 LEADER" sub="Broker B1 · HW: 9840" highlight />
          <line x1="529" y1="58" x2="574" y2="58" stroke="var(--link)" strokeWidth="1.8" markerEnd="url(#arrow-blue)" />
          <NodeBox x={580} y={24} w={216} h={68} symbol="key" title="MONOTONIC OFFSETS" sub="Immutable 64-bit Seq" blue />

          {/* Physical Segments */}
          <rect x={24} y={124} width="772" height="122" rx="4" fill="var(--canvas)" stroke="var(--ink)" strokeWidth="1.4" />
          <text x="40" y="148" fill="var(--ink)" fontSize="11" fontWeight="700" className="font-mono-tech">
            PHYSICAL DISK SEGMENTS (1 GB FILES · SEQUENTIAL APPEND + SPARSE .INDEX)
          </text>
          <NodeBox x={40} y={164} w={224} h={64} symbol="bucket" title="00000000.log" sub="Closed → Offloaded S3" muted />
          <NodeBox x={288} y={164} w={224} h={64} symbol="database" title="00009000.log" sub="Closed → Warm NVMe" />
          <NodeBox x={536} y={164} w={242} h={64} symbol="logs" title="00009800.log (ACTIVE)" sub="Tail Append + .index" highlight />
        </svg>
      );

    case 'kafka-fig3-boe':
      return (
        <svg viewBox="0 0 820 260" className="w-full h-auto block" role="img" aria-label="Back of the envelope capacity cards">
          <SvgArrowDefs />
          <rect x="0" y="0" width="820" height="260" fill="var(--canvas)" />
          {/* Blue Traffic & Storage Sizing Cards */}
          <rect x="20" y="24" width="180" height="128" rx="4" fill="var(--canvas-soft)" stroke="var(--link)" strokeWidth="1.6" />
          <TechSymbol x={110} y={56} kind="gauge" accent="var(--link)" />
          <text x="110" y="88" textAnchor="middle" fill="var(--link)" fontSize="10" fontWeight="700" className="font-mono-tech">1. PEAK INGRESS</text>
          <text x="110" y="110" textAnchor="middle" fill="var(--ink)" fontSize="16" fontWeight="700" className="font-serif-body">2M msg/s</text>
          <text x="110" y="132" textAnchor="middle" fill="var(--body)" fontSize="10" className="font-mono-tech">~2 GB/s RAW WRITE</text>

          <line x1="202" y1="88" x2="220" y2="88" stroke="var(--link)" strokeWidth="1.8" markerEnd="url(#arrow-blue)" />

          <rect x="224" y="24" width="180" height="128" rx="4" fill="var(--canvas-soft)" stroke="var(--link)" strokeWidth="1.6" />
          <TechSymbol x={314} y={56} kind="database" accent="var(--link)" />
          <text x="314" y="88" textAnchor="middle" fill="var(--link)" fontSize="10" fontWeight="700" className="font-mono-tech">2. 7-DAY STORAGE</text>
          <text x="314" y="110" textAnchor="middle" fill="var(--ink)" fontSize="16" fontWeight="700" className="font-serif-body">~1.1 PB</text>
          <text x="314" y="132" textAnchor="middle" fill="var(--body)" fontSize="10" className="font-mono-tech">52TB/d × 3 RF × 7d</text>

          <line x1="406" y1="88" x2="424" y2="88" stroke="var(--primary)" strokeWidth="1.8" markerEnd="url(#arrow-orange)" />

          {/* Orange Cluster Sizing Cards */}
          <rect x="428" y="24" width="180" height="128" rx="4" fill="var(--canvas-soft)" stroke="var(--primary)" strokeWidth="1.6" />
          <TechSymbol x={518} y={56} kind="chart" accent="var(--primary)" />
          <text x="518" y="88" textAnchor="middle" fill="var(--primary)" fontSize="10" fontWeight="700" className="font-mono-tech">3. WIRE BANDWIDTH</text>
          <text x="518" y="110" textAnchor="middle" fill="var(--ink)" fontSize="16" fontWeight="700" className="font-serif-body">~16 GB/s</text>
          <text x="518" y="132" textAnchor="middle" fill="var(--body)" fontSize="10" className="font-mono-tech">1× IN + 4× REPL + 3× OUT</text>

          <line x1="610" y1="88" x2="628" y2="88" stroke="var(--primary)" strokeWidth="1.8" markerEnd="url(#arrow-orange)" />

          <rect x="632" y="24" width="168" height="128" rx="4" fill="var(--canvas-soft)" stroke="var(--primary)" strokeWidth="1.6" />
          <TechSymbol x={716} y={56} kind="server" accent="var(--primary)" />
          <text x="716" y="88" textAnchor="middle" fill="var(--primary)" fontSize="10" fontWeight="700" className="font-mono-tech">4. CLUSTER SIZE</text>
          <text x="716" y="110" textAnchor="middle" fill="var(--ink)" fontSize="16" fontWeight="700" className="font-serif-body">30 Brokers</text>
          <text x="716" y="132" textAnchor="middle" fill="var(--body)" fontSize="10" className="font-mono-tech">10/AZ · 25Gbps NIC</text>

          {/* Bottom Summary Bar */}
          <rect x="20" y="176" width="780" height="60" rx="4" fill="var(--surface-card)" stroke="var(--ink)" strokeWidth="1.2" />
          <TechSymbol x={52} y={206} kind="bucket" accent="var(--primary)" />
          <text x="82" y="200" fill="var(--ink)" fontSize="11" fontWeight="700" className="font-mono-tech">
            NETWORK BANDWIDTH SETS THE BROKER COUNT (30 MACHINES) — NOT DISK CAPACITY.
          </text>
          <text x="82" y="220" fill="var(--primary)" fontSize="10.5" className="font-mono-tech">
            Keep 24h hot on 6 TB local NVMe per broker; offload Days 2–7 segments cheaply to Object Storage (S3).
          </text>
        </svg>
      );

    case 'kafka-hld-step1':
    case 'kafka-hld-step2':
    case 'kafka-hld-step3':
    case 'kafka-hld-step4': {
      const step = Number(diagramId.slice(-1));
      return (
        <svg viewBox="0 0 820 300" className="w-full h-auto block" role="img" aria-label={`Kafka HLD Step ${step}`}>
          <SvgArrowDefs />
          <rect x="0" y="0" width="820" height="300" fill="var(--canvas-soft)" />
          <NodeBox x={20} y={20} w={162} h={58} symbol="terminal" title="OPERATOR" sub="CreateTopic(64,3)" highlight={step === 1} muted={step > 1} />
          <NodeBox x={212} y={20} w={194} h={58} symbol="gears" title="KRAFT QUORUM" sub="3 Raft Controllers" highlight={step === 1} muted={step > 1} />
          <line x1="182" y1="49" x2="208" y2="49" stroke={step === 1 ? 'var(--primary)' : 'var(--muted)'} strokeWidth="1.8" markerEnd={step === 1 ? 'url(#arrow-orange)' : 'url(#arrow-muted)'} />

          {/* 3 AZs */}
          <rect x="212" y="106" width="386" height="172" rx="4" fill="var(--canvas)" stroke={step <= 2 ? 'var(--ink)' : 'var(--muted)'} strokeWidth="1.4" />
          <text x="226" y="128" fill="var(--ink)" fontSize="10" fontWeight="700" className="font-mono-tech">
            30 BROKERS ACROSS AZ-1 · AZ-2 · AZ-3 (RF=3)
          </text>
          <NodeBox x={226} y={144} w={110} h={114} title="AZ-1 LEADER" sub="P0 Log Tail" highlight={step === 1 || step === 2} />
          <TechSymbol x={281} y={170} kind="logs" accent="var(--primary)" />
          <NodeBox x={350} y={144} w={110} h={114} title="AZ-2 ISR" sub="Sync Replica" highlight={step === 2} />
          <TechSymbol x={405} y={170} kind="database" accent="var(--ink)" />
          <NodeBox x={474} y={144} w={110} h={114} title="AZ-3 ISR" sub="Sync Replica" highlight={step === 2} />
          <TechSymbol x={529} y={170} kind="database" accent="var(--ink)" />

          <line x1="296" y1="78" x2="296" y2="104" stroke={step === 1 ? 'var(--primary)' : 'var(--muted)'} strokeWidth="1.5" strokeDasharray="3 3" />

          {step >= 2 && (
            <g>
              <NodeBox x={20} y={148} w={162} h={70} symbol="server" title="PRODUCER" sub="KeyHash + LZ4" highlight={step === 2} muted={step > 2} />
              <line x1="182" y1="183" x2="222" y2="183" stroke={step === 2 ? 'var(--primary)' : 'var(--muted)'} strokeWidth="2" markerEnd={step === 2 ? 'url(#arrow-orange)' : 'url(#arrow-muted)'} />
              <line x1="336" y1="204" x2="348" y2="204" stroke={step === 2 ? 'var(--primary)' : 'var(--ink)'} strokeWidth="1.8" />
              <line x1="460" y1="204" x2="472" y2="204" stroke={step === 2 ? 'var(--primary)' : 'var(--ink)'} strokeWidth="1.8" />
            </g>
          )}

          {step >= 3 && (
            <g>
              <NodeBox x={622} y={108} w={178} h={68} symbol="bell" title="NOTIFY GROUP" sub="Pull Fetch + Ack" highlight={step === 3} muted={step > 3} />
              <NodeBox x={622} y={194} w={178} h={68} symbol="key" title="COORDINATOR" sub="__consumer_offsets" highlight={step === 3} muted={step > 3} />
              <line x1="598" y1="156" x2="618" y2="142" stroke={step === 3 ? 'var(--primary)' : 'var(--muted)'} strokeWidth="2" markerEnd={step === 3 ? 'url(#arrow-orange)' : 'url(#arrow-muted)'} />
            </g>
          )}

          {step >= 4 && (
            <g>
              <NodeBox x={424} y={20} w={174} h={58} symbol="bucket" title="OBJECT STORE" sub="S3 Cold Tier" highlight />
              <line x1="504" y1="106" x2="504" y2="82" stroke="var(--primary)" strokeWidth="2" strokeDasharray="4 3" markerEnd="url(#arrow-orange)" />
              <NodeBox x={622} y={20} w={178} h={58} symbol="pill" title="RETRY + DLQ" sub="orders.dlq" highlight />
              <line x1="710" y1="108" x2="710" y2="82" stroke="var(--primary)" strokeWidth="2" markerEnd="url(#arrow-orange)" />
            </g>
          )}
        </svg>
      );
    }

    case 'kafka-fig-dlq':
      return (
        <svg viewBox="0 0 820 215" className="w-full h-auto block" role="img" aria-label="Retry ladder and Dead Letter Queue with symbols">
          <SvgArrowDefs />
          <rect x="0" y="0" width="820" height="215" fill="var(--canvas-soft)" />
          <NodeBox x={20} y={36} w={164} h={74} symbol="logs" title="ORDERS.EVENTS" sub="Healthy Partition" />
          <ActionStepArrow x1={184} y1={73} x2={228} y2={73} verb="fail" num="1" color="var(--primary)" marker="url(#arrow-orange)" />
          <NodeBox x={232} y={36} w={170} h={74} symbol="clock" title="RETRY.1M" sub="Attempt 1–2" highlight />
          <ActionStepArrow x1={402} y1={73} x2={446} y2={73} verb="backoff" num="2" color="var(--primary)" marker="url(#arrow-orange)" />
          <NodeBox x={450} y={36} w={170} h={74} symbol="clock" title="RETRY.10M" sub="Attempt 3–5" highlight />
          <ActionStepArrow x1={620} y1={73} x2={658} y2={73} verb="park" num="3" color="var(--link)" marker="url(#arrow-blue)" />
          <NodeBox x={662} y={36} w={140} h={74} symbol="pill" title="ORDERS.DLQ" sub="Inspect & Fix" blue />
          <rect x="20" y="138" width="782" height="52" rx="4" fill="var(--canvas)" stroke="var(--ink)" strokeWidth="1.2" />
          <text x="36" y="169" fill="var(--ink)" fontSize="11" fontWeight="700" className="font-mono-tech">
            INVARIANT: MAIN CONSUMER COMMITS OFFSET ONCE ROUTED TO RETRY SO OTHER USERS NEVER STALL.
          </text>
        </svg>
      );

    case 'kafka-fig-final':
      return (
        <svg viewBox="0 0 820 320" className="w-full h-auto block" role="img" aria-label="Final Production Kafka Architecture">
          <SvgArrowDefs />
          <rect x="0" y="0" width="820" height="320" fill="var(--canvas-soft)" />
          <NodeBox x={20} y={40} w={176} h={70} symbol="server" title="PRODUCERS" sub="PID+Seq · LZ4 Batch" highlight />
          <NodeBox x={20} y={146} w={176} h={66} symbol="gears" title="KRAFT QUORUM" sub="3 Raft Metadata Nodes" blue />
          <line x1="196" y1="75" x2="246" y2="75" stroke="var(--primary)" strokeWidth="2" markerEnd="url(#arrow-orange)" />
          <line x1="196" y1="178" x2="246" y2="178" stroke="var(--link)" strokeWidth="1.6" strokeDasharray="4 3" markerEnd="url(#arrow-blue)" />

          <rect x="250" y="24" width="326" height="270" rx="6" fill="var(--canvas)" stroke="var(--ink)" strokeWidth="1.5" />
          <text x="266" y="48" fill="var(--ink)" fontSize="10.5" fontWeight="700" className="font-mono-tech">
            30 BROKERS (3 AZs) · PAGE CACHE + NVMe
          </text>
          <NodeBox x={264} y={66} w={140} h={64} symbol="logs" title="LEADER" sub="Sequential Log" highlight />
          <NodeBox x={422} y={66} w={140} h={64} symbol="database" title="ISR NODES" sub="min.isr=2 · HW" highlight />
          <line x1="404" y1="98" x2="418" y2="98" stroke="var(--primary)" strokeWidth="2" />
          <NodeBox x={264} y={154} w={140} h={64} symbol="pin" title="OFFSETS LOG" sub="__consumer_offsets" />
          <NodeBox x={422} y={154} w={140} h={64} symbol="bucket" title="S3 TIERING" sub="7-Day Replay" blue />
          <text x="266" y="256" fill="var(--body)" fontSize="10" className="font-mono-tech">
            SENDFILE() ZERO-COPY · MTLS/SASL · QUOTAS
          </text>

          <NodeBox x={614} y={36} w={186} h={66} symbol="bell" title="NOTIFY GROUP" sub="Cooperative Sticky" highlight />
          <NodeBox x={614} y={124} w={186} h={66} symbol="chart" title="ANALYTICS GROUP" sub="Independent Replay" blue />
          <NodeBox x={614} y={212} w={186} h={66} symbol="pill" title="RETRY / DLQ" sub="Lag Seconds Monitor" />
          <line x1="576" y1="74" x2="610" y2="68" stroke="var(--primary)" strokeWidth="2" markerEnd="url(#arrow-orange)" />
          <line x1="576" y1="156" x2="610" y2="156" stroke="var(--link)" strokeWidth="1.8" markerEnd="url(#arrow-blue)" />
        </svg>
      );

    case 'rl-fig1-overview':
    case 'rl-fig2-entities':
    case 'rl-hld-step1':
    case 'rl-hld-step2':
      return (
        <svg viewBox="0 0 820 295" className="w-full h-auto block" role="img" aria-label="Distributed Rate Limiter Architecture with symbols">
          <SvgArrowDefs />
          <rect x="0" y="0" width="820" height="295" fill="var(--canvas)" />
          <rect x="334" y="22" width="230" height="248" rx="10" fill="var(--canvas-soft)" stroke="var(--primary)" strokeWidth="1.4" strokeDasharray="6 4" />
          <text x="350" y="42" fill="var(--primary)" fontSize="9.5" fontWeight="700" className="font-mono-tech">
            RATE LIMIT DATA PLANE
          </text>

          <IconNode cx={72} cy={104} symbol="server" title="API Clients" sub="key / IP token" accent="var(--ink)" />
          <ActionStepArrow x1={108} y1={102} x2={170} y2={102} verb="request" num="1" color="var(--link)" marker="url(#arrow-blue)" />
          <IconNode cx={214} cy={104} symbol="shield" title="WAF / Edge LB" sub="50 Gateways" accent="var(--link)" />
          <ActionStepArrow x1={250} y1={102} x2={346} y2={102} verb="check" num="2" color="var(--primary)" marker="url(#arrow-orange)" />

          <IconNode cx={448} cy={104} symbol="tokenBucket" title="API Gateway" sub="Token Bucket" accent="var(--primary)" />
          <ActionStepArrow x1={492} y1={102} x2={644} y2={102} verb="allow 200" num="3" color="var(--link)" marker="url(#arrow-blue)" />
          <IconNode cx={706} cy={104} symbol="server" title="Upstream API" sub="Protected Backend" accent="var(--ink)" />

          <ActionStepArrow x1={448} y1={142} x2={448} y2={198} verb="evalsha" num="4" color="var(--primary)" marker="url(#arrow-orange)" />
          <IconNode cx={448} cy={226} symbol="database" title="Redis Cluster" sub="Atomic Lua State" accent="var(--primary)" />

          <IconNode cx={214} cy={226} symbol="pill" title="429 Reject" sub="Retry-After header" accent="var(--primary)" />
          <line x1="398" y1="132" x2="256" y2="206" stroke="var(--primary)" strokeWidth="1.6" strokeDasharray="4 3" markerEnd="url(#arrow-orange)" />

          <IconNode cx={706} cy={226} symbol="gears" title="etcd Rules" sub="Watch stream (<1s)" accent="var(--link)" />
          <line x1="658" y1="220" x2="500" y2="128" stroke="var(--link)" strokeWidth="1.5" strokeDasharray="4 3" markerEnd="url(#arrow-blue)" />
        </svg>
      );

    case 'cache-fig1-overview':
    case 'cache-hld-step1':
      return (
        <svg viewBox="0 0 820 285" className="w-full h-auto block" role="img" aria-label="Consistent Hashing Distributed Cache with symbols">
          <SvgArrowDefs />
          <rect x="0" y="0" width="820" height="285" fill="var(--canvas)" />
          <IconNode cx={86} cy={112} symbol="server" title="App + L1 Cache" sub="Singleflight client" accent="var(--primary)" />
          <ActionStepArrow x1={128} y1={110} x2={240} y2={110} verb="hash(key)" num="1" color="var(--primary)" marker="url(#arrow-orange)" />

          {/* Hash Ring Zone */}
          <rect x="246" y="24" width="276" height="236" rx="10" fill="var(--canvas-soft)" stroke="var(--link)" strokeWidth="1.4" strokeDasharray="5 4" />
          <text x="262" y="44" fill="var(--link)" fontSize="9.5" fontWeight="700" className="font-mono-tech">
            CONSISTENT HASH RING (VNODES)
          </text>
          <circle cx="384" cy="148" r="78" fill="var(--canvas)" stroke="var(--ink)" strokeWidth="2" />
          <circle cx="384" cy="70" r="9" fill="var(--primary)" />
          <circle cx="452" cy="186" r="9" fill="var(--link)" />
          <circle cx="316" cy="186" r="9" fill="var(--ink)" />
          <TechSymbol x={384} y={144} kind="ring" accent="var(--primary)" />
          <text x="384" y="176" textAnchor="middle" fill="var(--ink)" fontSize="10" fontWeight="700" className="font-mono-tech">
            0°–360° CLOCKWISE
          </text>

          <ActionStepArrow x1={524} y1={90} x2={644} y2={90} verb="hit" num="2" color="var(--primary)" marker="url(#arrow-orange)" />
          <IconNode cx={712} cy={86} symbol="database" title="Cache Shards" sub="100 Nodes · TinyLFU" accent="var(--primary)" />

          <ActionStepArrow x1={524} y1={206} x2={644} y2={206} verb="miss 1x" num="3" color="var(--link)" marker="url(#arrow-blue)" dashed />
          <IconNode cx={712} cy={206} symbol="logs" title="Origin Database" sub="Coalesced Fill" accent="var(--link)" />
        </svg>
      );

    case 'kv-fig1-overview':
    case 'kv-fig2-lsm':
      return (
        <svg viewBox="0 0 820 275" className="w-full h-auto block" role="img" aria-label="Quorum KV and LSM Tree with symbols">
          <SvgArrowDefs />
          <rect x="0" y="0" width="820" height="275" fill="var(--canvas)" />
          <IconNode cx={78} cy={136} symbol="pin" title="Coordinator" sub="N=3, W=2, R=2" accent="var(--primary)" />

          <ActionStepArrow x1={120} y1={110} x2={252} y2={62} verb="ack #1" num="1" color="var(--primary)" marker="url(#arrow-orange)" />
          <ActionStepArrow x1={120} y1={136} x2={252} y2={136} verb="ack #2" num="2" color="var(--primary)" marker="url(#arrow-orange)" />
          <ActionStepArrow x1={120} y1={164} x2={252} y2={214} verb="hinted" num="3" color="var(--muted)" marker="url(#arrow-muted)" dashed />

          <IconNode cx={314} cy={58} symbol="database" title="Replica 1 (AZ-1)" sub="Quorum Healthy" accent="var(--primary)" />
          <IconNode cx={314} cy={136} symbol="database" title="Replica 2 (AZ-2)" sub="Quorum Healthy" accent="var(--primary)" />
          <IconNode cx={314} cy={216} symbol="database" title="Replica 3 (AZ-3)" sub="Offline / Repair" muted />

          <rect x="434" y="24" width="364" height="226" rx="8" fill="var(--canvas-soft)" stroke="var(--ink)" strokeWidth="1.4" />
          <text x="452" y="46" fill="var(--ink)" fontSize="10.5" fontWeight="700" className="font-mono-tech">
            INSIDE EACH REPLICA NODE · LSM-TREE ENGINE
          </text>
          <NodeBox x={452} y={64} w={156} h={64} symbol="logs" title="WAL (DISK)" sub="Sequential Append" />
          <NodeBox x={626} y={64} w={156} h={64} symbol="chip" title="MEMTABLE" sub="Sorted SkipList" highlight />
          <NodeBox x={452} y={156} w={156} h={64} symbol="shield" title="BLOOM FILTER" sub="Skip Absent Reads" blue />
          <NodeBox x={626} y={156} w={156} h={64} symbol="database" title="SSTABLES L0-L2" sub="Compacted Tiers" />
        </svg>
      );

    case 'lock-fig1-overview':
      return (
        <svg viewBox="0 0 820 265" className="w-full h-auto block" role="img" aria-label="Distributed Lock Fencing Tokens with symbols">
          <SvgArrowDefs />
          <rect x="0" y="0" width="820" height="265" fill="var(--canvas)" />
          <IconNode cx={94} cy={66} symbol="clock" title="Client A (GC Pause)" sub="Stale Token #33" muted />
          <IconNode cx={94} cy={196} symbol="server" title="Client B (Active)" sub="Acquires Token #34" accent="var(--primary)" />

          <line x1="146" y1="68" x2="626" y2="112" stroke="var(--muted)" strokeWidth="1.6" strokeDasharray="5 4" markerEnd="url(#arrow-muted)" />
          <text x="392" y="72" textAnchor="middle" fill="var(--primary)" fontSize="10.5" fontWeight="700" className="font-mono-tech">
            REJECTED BY STORAGE: 33 &lt; 34 (STALE ZOMBIE BLOCKED)
          </text>

          <ActionStepArrow x1={146} y1={194} x2={316} y2={156} verb="acquire" num="1" color="var(--link)" marker="url(#arrow-blue)" />
          <IconNode cx={386} cy={146} symbol="lock" title="5-Node etcd Quorum" sub="Raft Monotonic Rev" accent="var(--link)" boxed w={144} />
          <ActionStepArrow x1={460} y1={146} x2={628} y2={146} verb="write #34" num="2" color="var(--primary)" marker="url(#arrow-orange)" />
          <IconNode cx={712} cy={146} symbol="shield" title="Storage Server" sub="last_token = 34" accent="var(--primary)" boxed w={156} />
        </svg>
      );

    case 'id-fig1-overview':
    default:
      return (
        <svg viewBox="0 0 820 225" className="w-full h-auto block" role="img" aria-label="64-bit Snowflake ID Anatomy with symbols">
          <rect x="0" y="0" width="820" height="225" fill="var(--canvas-soft)" />
          <TechSymbol x={40} y={34} kind="chip" accent="var(--primary)" />
          <text x="64" y="38" fill="var(--ink)" fontSize="11.5" fontWeight="700" className="font-mono-tech">
            64-BIT SNOWFLAKE INTEGER LAYOUT (ZERO RUNTIME COORDINATION)
          </text>

          <rect x="24" y="64" width="42" height="72" rx="2" fill="var(--surface-card)" stroke="var(--ink)" strokeWidth="1.5" />
          <text x="45" y="96" textAnchor="middle" fill="var(--ink)" fontSize="12" fontWeight="700" className="font-mono-tech">0</text>
          <text x="45" y="118" textAnchor="middle" fill="var(--muted)" fontSize="9" className="font-mono-tech">1b</text>

          <rect x="70" y="64" width="374" height="72" rx="2" fill="var(--primary)" stroke="var(--ink)" strokeWidth="1.5" />
          <text x="257" y="96" textAnchor="middle" fill="var(--on-primary)" fontSize="13" fontWeight="700" className="font-mono-tech">
            41 BITS · MS TIMESTAMP (~69 YEARS)
          </text>
          <text x="257" y="118" textAnchor="middle" fill="var(--on-primary)" fontSize="10" className="font-mono-tech">
            CHRONOLOGICALLY SORTABLE B+TREE PREFIX
          </text>

          <rect x="448" y="64" width="160" height="72" rx="2" fill="var(--link)" stroke="var(--ink)" strokeWidth="1.5" />
          <text x="528" y="96" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="700" className="font-mono-tech">
            10 BITS · NODE ID
          </text>
          <text x="528" y="118" textAnchor="middle" fill="#ffffff" fontSize="10" className="font-mono-tech">
            5b DC + 5b WORKER (1,024)
          </text>

          <rect x="612" y="64" width="184" height="72" rx="2" fill="var(--canvas)" stroke="var(--ink)" strokeWidth="1.5" />
          <text x="704" y="96" textAnchor="middle" fill="var(--ink)" fontSize="12" fontWeight="700" className="font-mono-tech">
            12 BITS · SEQUENCE
          </text>
          <text x="704" y="118" textAnchor="middle" fill="var(--primary)" fontSize="10" className="font-mono-tech">
            4,096 IDS / MS / NODE
          </text>

          <TechSymbol x={40} y={178} kind="key" accent="var(--link)" />
          <text x="64" y="182" fill="var(--body)" fontSize="11" className="font-mono-tech">
            STARTUP: LEASE 10-BIT WORKER ID ONCE · RUNTIME: PURE LOCAL BITWISE SHIFTING (&gt;4M IDS/SEC/NODE)
          </text>
        </svg>
      );
  }
}
