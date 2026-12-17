'use client';

import React, { useState, useMemo } from 'react';
import {
  calculateKafkaCapacity,
  hashPartitionKey,
  createInitialIsrState,
  stepIsrAction,
  computeRebalance,
  stepTokenBucket,
  buildConsistentHashRing,
  lookupRingNode,
  evaluateQuorum,
  encodeSnowflakeId,
  SNOWFLAKE_EPOCH_MS,
} from '@/lib/simulations';

interface SimulatorProps {
  simulatorId: string;
}

export function InteractiveSimulator({ simulatorId }: SimulatorProps) {
  switch (simulatorId) {
    case 'kafka-capacity':
      return <KafkaCapacitySimulator />;
    case 'kafka-zerocopy':
      return <ZeroCopySimulator />;
    case 'kafka-isr':
      return <KafkaIsrSimulator />;
    case 'kafka-rebalance':
      return <KafkaRebalanceSimulator />;
    case 'rate-limiter-bucket':
      return <RateLimiterSimulator />;
    case 'cache-ring':
      return <ConsistentHashSimulator />;
    case 'kv-quorum':
      return <QuorumSimulator />;
    case 'lock-fencing':
      return <FencingTimelineSimulator />;
    case 'snowflake-bits':
      return <SnowflakeBitSimulator />;
    default:
      return null;
  }
}

function KafkaCapacitySimulator() {
  const [peakK, setPeakK] = useState(2000); // 2,000K = 2M msg/s
  const [msgKb, setMsgKb] = useState(1);
  const [rf, setRf] = useState(3);
  const [groups, setGroups] = useState(3);
  const [retentionDays, setRetentionDays] = useState(7);

  const out = useMemo(
    () =>
      calculateKafkaCapacity({
        peakMsgPerSec: peakK * 1000,
        avgMsgSizeKb: msgKb,
        replicationFactor: rf,
        consumerGroups: groups,
        retentionDays,
        localHotHours: 24,
      }),
    [peakK, msgKb, rf, groups, retentionDays]
  );

  return (
    <div className="my-6 border border-[var(--hairline)] bg-[var(--canvas-soft)] rounded-[4px] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[var(--surface-card)] border-b border-[var(--hairline)]">
        <span className="font-mono-tech text-[11px] font-bold tracking-[1px] uppercase text-[var(--ink)]">
          LAB 01 · CLUSTER CAPACITY & WIRE MULTIPLIER CALCULATOR
        </span>
        <span className="font-mono-tech text-[10px] uppercase text-[var(--primary)] font-bold">
          LIVE BACK-OF-ENVELOPE MATH
        </span>
      </div>

      <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-3">
          <SliderControl label="PEAK INGRESS (K MSG/S)" value={peakK} min={200} max={5000} step={200} unit="K/s" onChange={setPeakK} />
          <SliderControl label="AVG MESSAGE SIZE" value={msgKb} min={1} max={8} step={1} unit=" KB" onChange={setMsgKb} />
          <SliderControl label="REPLICATION FACTOR (RF)" value={rf} min={1} max={5} step={1} unit="x" onChange={setRf} />
          <SliderControl label="CONSUMER GROUPS" value={groups} min={1} max={6} step={1} unit=" groups" onChange={setGroups} />
          <SliderControl label="RETENTION WINDOW" value={retentionDays} min={1} max={30} step={1} unit=" days" onChange={setRetentionDays} />
        </div>

        <div className="grid grid-cols-2 gap-2.5 content-start">
          <StatTile label="PEAK INGRESS" value={`${out.ingressGbPerSec} GB/s`} accent />
          <StatTile label="CLUSTER WIRE" value={`${out.clusterWireGbPerSec} GB/s`} accent />
          <StatTile label="BROKERS (3 AZ)" value={`${out.recommendedBrokers} (${out.brokersPerAz}/AZ)`} />
          <StatTile label="TOPIC PARTITIONS" value={`${out.recommendedPartitions} parts`} />
          <StatTile label="24H HOT NVMe" value={`${out.localNvmeTb} TB`} />
          <StatTile label="S3 COLD TIER" value={`${out.objectStoreTb} TB`} />
        </div>
      </div>
    </div>
  );
}

function ZeroCopySimulator() {
  const [mode, setMode] = useState<'standard' | 'zerocopy'>('zerocopy');

  const steps =
    mode === 'standard'
      ? [
          { num: '1', label: 'Disk → OS Page Cache', kind: 'DMA Copy · Context Switch #1', hot: false },
          { num: '2', label: 'Page Cache → JVM User Buffer', kind: 'CPU Copy · Context Switch #2 (GC Pressure)', hot: true },
          { num: '3', label: 'User Buffer → Kernel Socket Buffer', kind: 'CPU Copy · Context Switch #3', hot: true },
          { num: '4', label: 'Socket Buffer → NIC Buffer', kind: 'DMA Copy · Context Switch #4', hot: false },
        ]
      : [
          { num: '1', label: 'Disk → OS Page Cache', kind: 'DMA Copy (Skipped completely when consumers keep up!)', hot: false },
          { num: '2', label: 'OS Page Cache → NIC Buffer (sendfile)', kind: 'Direct Kernel DMA · 0 CPU Copies · 2 Context Switches', hot: true },
        ];

  return (
    <div className="my-6 border border-[var(--hairline)] bg-[var(--canvas-soft)] rounded-[4px] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[var(--surface-card)] border-b border-[var(--hairline)]">
        <span className="font-mono-tech text-[11px] font-bold tracking-[1px] uppercase text-[var(--ink)]">
          LAB 02 · STANDARD READ PATH VS ZERO-COPY SENDFILE()
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMode('standard')}
            className={`px-2.5 py-1 text-[10px] font-mono-tech font-bold uppercase border border-[var(--hairline)] rounded-[2px] whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'standard' ? 'bg-[var(--ink)] text-[var(--canvas)]' : 'btn-bevel-light'
            }`}
          >
            STANDARD I/O (4 COPIES)
          </button>
          <button
            type="button"
            onClick={() => setMode('zerocopy')}
            className={`px-2.5 py-1 text-[10px] font-mono-tech font-bold uppercase border border-[var(--hairline)] rounded-[2px] whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'zerocopy' ? 'bg-[var(--primary)] text-[var(--on-primary)]' : 'btn-bevel-light'
            }`}
          >
            ZERO-COPY SENDFILE()
          </button>
        </div>
      </div>

      <div className="p-4 space-y-2.5">
        {steps.map((s) => (
          <div
            key={s.num}
            className={`flex items-center justify-between gap-3 px-3 py-2 border rounded-[2px] ${
              s.hot
                ? 'border-[var(--primary)] bg-[var(--canvas)]'
                : 'border-[var(--hairline-soft)] bg-[var(--canvas)]'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="w-6 h-6 flex items-center justify-center font-mono-tech text-[11px] font-bold bg-[var(--ink)] text-[var(--canvas)] rounded-[2px]">
                {s.num}
              </span>
              <span className="font-mono-tech text-[12px] font-bold text-[var(--ink)]">{s.label}</span>
            </div>
            <span className={`font-mono-tech text-[11px] ${s.hot ? 'text-[var(--primary)] font-bold' : 'text-[var(--body)]'}`}>
              {s.kind}
            </span>
          </div>
        ))}
        <p className="font-serif-body text-[15px] text-[var(--body)] pt-1">
          {mode === 'zerocopy'
            ? 'Result: sendfile() eliminates both user-space CPU copies and keeps hot consumer reads inside the OS Page Cache—allowing one broker NIC to saturate 25 Gbps with minimal CPU.'
            : 'Result: Standard user-space reads copy every byte 4 times and allocate buffers inside application memory, triggering heavy GC pauses at 2 GB/s.'}
        </p>
      </div>
    </div>
  );
}

function KafkaIsrSimulator() {
  const [state, setState] = useState(createInitialIsrState);
  const [sampleKey, setSampleKey] = useState('order_94812');
  const routedPartition = useMemo(() => hashPartitionKey(sampleKey || 'order', 64), [sampleKey]);

  return (
    <div className="my-6 border border-[var(--hairline)] bg-[var(--canvas-soft)] rounded-[4px] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[var(--surface-card)] border-b border-[var(--hairline)]">
        <span className="font-mono-tech text-[11px] font-bold tracking-[1px] uppercase text-[var(--ink)]">
          LAB 03 · INTERACTIVE ISR, ACKS & HIGH WATERMARK SIMULATOR
        </span>
        <span className="font-mono-tech text-[11px] font-bold text-[var(--primary)] tabular-nums">
          HW = {state.highWatermark} · MIN.ISR = {state.minInsyncReplicas}
        </span>
      </div>

      <div className="p-4 space-y-4">
        {/* Key Hashing Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 border border-[var(--hairline)] bg-[var(--canvas)] rounded-[2px]">
          <div className="flex items-center gap-2">
            <label htmlFor="kafka-key-input" className="font-mono-tech text-[11px] font-bold uppercase text-[var(--ink)]">
              MESSAGE KEY:
            </label>
            <input
              id="kafka-key-input"
              type="text"
              value={sampleKey}
              onChange={(e) => setSampleKey(e.target.value)}
              className="px-2 py-1 text-[12px] font-mono-tech border border-[var(--hairline)] bg-[var(--canvas-soft)] text-[var(--ink)] rounded-[2px] w-40"
            />
          </div>
          <span className="font-mono-tech text-[11px] text-[var(--link)] font-bold tabular-nums">
            HASH(KEY) % 64 → PARTITION P{routedPartition}
          </span>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setState((s) => stepIsrAction(s, { type: 'PRODUCE' }))}
            className="btn-bevel-dark px-3 py-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            PRODUCE BATCH
          </button>
          <button
            type="button"
            onClick={() => setState((s) => stepIsrAction(s, { type: 'TOGGLE_ACK_MODE' }))}
            className="btn-bevel-light px-3 py-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            MODE: ACKS={state.ackedMode.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={() => setState((s) => stepIsrAction(s, { type: 'CRASH_LEADER' }))}
            className="btn-bevel-light px-3 py-1.5 cursor-pointer whitespace-nowrap shrink-0 text-[var(--primary)]"
          >
            CRASH LEADER
          </button>
          <button
            type="button"
            onClick={() => setState((s) => stepIsrAction(s, { type: 'RECOVER_ALL' }))}
            className="btn-bevel-light px-3 py-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            RESET CLUSTER
          </button>
        </div>

        {/* Broker Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {state.replicas.map((r) => (
            <div
              key={r.brokerId}
              className={`p-3 border rounded-[2px] ${
                !r.alive
                  ? 'border-[var(--hairline-soft)] bg-[var(--surface-card)] opacity-60'
                  : r.role === 'leader'
                    ? 'border-[var(--primary)] bg-[var(--canvas)]'
                    : 'border-[var(--hairline)] bg-[var(--canvas)]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[12px] font-bold text-[var(--ink)]">
                  {r.brokerId} ({r.az})
                </span>
                <span
                  className={`font-mono-tech text-[10px] font-bold uppercase ${
                    !r.alive ? 'text-[var(--muted)]' : r.role === 'leader' ? 'text-[var(--primary)]' : 'text-[var(--link)]'
                  }`}
                >
                  {!r.alive ? 'CRASHED' : r.role.toUpperCase()}
                </span>
              </div>
              <div className="mt-2 font-mono-tech text-[11px] text-[var(--body)] tabular-nums">
                LEO: {r.leo} · ISR: {r.inIsr ? 'YES' : 'NO'}
              </div>
              {r.alive && r.role === 'follower' && (
                <button
                  type="button"
                  onClick={() => setState((s) => stepIsrAction(s, { type: 'TOGGLE_FOLLOWER_LAG', brokerId: r.brokerId }))}
                  className="mt-2 btn-bevel-light px-2 py-1 text-[10px] w-full cursor-pointer"
                >
                  {r.lagging ? 'SYNC FOLLOWER' : 'SIMULATE LAG'}
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Event Log */}
        <div className="px-3 py-2.5 bg-[var(--terminal-bg)] text-[var(--terminal-text)] font-mono-tech text-[12px] rounded-[2px]">
          &gt; {state.lastEvent}
        </div>
      </div>
    </div>
  );
}

function KafkaRebalanceSimulator() {
  const [consumers, setConsumers] = useState(2);
  const [strategy, setStrategy] = useState<'eager' | 'cooperative'>('cooperative');
  const [prevMap, setPrevMap] = useState<Record<string, number[]> | undefined>(() =>
    computeRebalance(2, 4, 'eager').assignments
  );

  const result = useMemo(
    () => computeRebalance(consumers, 4, strategy, prevMap),
    [consumers, strategy, prevMap]
  );

  const updateConsumers = (nextCount: number) => {
    setPrevMap(result.assignments);
    setConsumers(nextCount);
  };

  return (
    <div className="my-6 border border-[var(--hairline)] bg-[var(--canvas-soft)] rounded-[4px] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[var(--surface-card)] border-b border-[var(--hairline)]">
        <span className="font-mono-tech text-[11px] font-bold tracking-[1px] uppercase text-[var(--ink)]">
          LAB 04 · EAGER VS COOPERATIVE REBALANCING (4 PARTITIONS)
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStrategy('eager')}
            className={`px-2.5 py-1 text-[10px] font-mono-tech font-bold uppercase border border-[var(--hairline)] rounded-[2px] cursor-pointer ${
              strategy === 'eager' ? 'bg-[var(--ink)] text-[var(--canvas)]' : 'btn-bevel-light'
            }`}
          >
            EAGER (STOP-THE-WORLD)
          </button>
          <button
            type="button"
            onClick={() => setStrategy('cooperative')}
            className={`px-2.5 py-1 text-[10px] font-mono-tech font-bold uppercase border border-[var(--hairline)] rounded-[2px] cursor-pointer ${
              strategy === 'cooperative' ? 'bg-[var(--primary)] text-[var(--on-primary)]' : 'btn-bevel-light'
            }`}
          >
            COOPERATIVE STICKY
          </button>
        </div>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono-tech text-[11px] font-bold uppercase text-[var(--ink)]">
              CONSUMERS IN GROUP: {consumers}
            </span>
            <button
              type="button"
              disabled={consumers <= 1}
              onClick={() => updateConsumers(Math.max(1, consumers - 1))}
              className="btn-bevel-light px-2.5 py-1 cursor-pointer disabled:opacity-40"
            >
              - REMOVE
            </button>
            <button
              type="button"
              disabled={consumers >= 6}
              onClick={() => updateConsumers(Math.min(6, consumers + 1))}
              className="btn-bevel-light px-2.5 py-1 cursor-pointer disabled:opacity-40"
            >
              + ADD CONSUMER
            </button>
          </div>
          <span className="font-mono-tech text-[11px] font-bold text-[var(--primary)]">
            {result.stoppedAllConsumers
              ? 'ALL PARTITIONS PAUSED DURING REBALANCE'
              : `INCREMENTAL: ONLY ${result.movedPartitions} PARTITION(S) MOVED`}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {Object.entries(result.assignments).map(([cid, parts]) => (
            <div key={cid} className="p-2.5 border border-[var(--hairline)] bg-[var(--canvas)] rounded-[2px]">
              <div className="font-mono-tech text-[11px] font-bold text-[var(--ink)]">{cid}</div>
              <div className="mt-1 font-mono-tech text-[11px] text-[var(--body)]">
                {parts.length > 0 ? parts.map((p) => `P${p}`).join(' · ') : 'IDLE (EXCEEDS PARTITIONS!)'}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function RateLimiterSimulator() {
  const [capacity, setCapacity] = useState(5);
  const [rate, setRate] = useState(2);
  const [bucket, setBucket] = useState({ tokens: 5, lastRefillMs: 0, allowedCount: 0, rejectedCount: 0 });
  const [clockMs, setClockMs] = useState(0);
  const [lastMsg, setLastMsg] = useState('Bucket initialized at full burst capacity (5 tokens).');

  const sendRequest = () => {
    const res = stepTokenBucket(bucket, clockMs, rate, capacity, true);
    setBucket(res.nextState);
    setLastMsg(
      res.allowed
        ? `200 OK · Token spent. Remaining = ${res.nextState.tokens}/${capacity}`
        : `429 TOO MANY REQUESTS · Retry-After: ${res.retryAfterSec}s`
    );
  };

  const advanceTime = (ms: number) => {
    const nextClock = clockMs + ms;
    const res = stepTokenBucket(bucket, nextClock, rate, capacity, false);
    setClockMs(nextClock);
    setBucket(res.nextState);
    setLastMsg(`Advanced clock +${ms / 1000}s → Bucket refilled to ${res.nextState.tokens}/${capacity} tokens.`);
  };

  return (
    <div className="my-6 border border-[var(--hairline)] bg-[var(--canvas-soft)] rounded-[4px] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[var(--surface-card)] border-b border-[var(--hairline)]">
        <span className="font-mono-tech text-[11px] font-bold tracking-[1px] uppercase text-[var(--ink)]">
          LAB · TOKEN BUCKET BURST & REFILL SIMULATOR
        </span>
        <span className="font-mono-tech text-[11px] font-bold text-[var(--primary)] tabular-nums">
          TOKENS: {bucket.tokens} / {capacity} · ALLOWED {bucket.allowedCount} · 429s {bucket.rejectedCount}
        </span>
      </div>

      <div className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SliderControl label="BURST CAPACITY" value={capacity} min={2} max={10} step={1} unit=" tokens" onChange={setCapacity} />
          <SliderControl label="REFILL RATE" value={rate} min={1} max={5} step={1} unit=" /sec" onChange={setRate} />
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={sendRequest} className="btn-bevel-dark px-3 py-1.5 cursor-pointer">
            SEND API REQUEST
          </button>
          <button type="button" onClick={() => advanceTime(1000)} className="btn-bevel-light px-3 py-1.5 cursor-pointer">
            ADVANCE +1 SECOND
          </button>
          <button
            type="button"
            onClick={() => {
              setClockMs(0);
              setBucket({ tokens: capacity, lastRefillMs: 0, allowedCount: 0, rejectedCount: 0 });
              setLastMsg('Bucket reset.');
            }}
            className="btn-bevel-light px-3 py-1.5 cursor-pointer"
          >
            RESET
          </button>
        </div>
        <div className="px-3 py-2 bg-[var(--terminal-bg)] text-[var(--terminal-text)] font-mono-tech text-[12px] rounded-[2px]">
          &gt; {lastMsg}
        </div>
      </div>
    </div>
  );
}

function ConsistentHashSimulator() {
  const [nodes, setNodes] = useState(['shard-a', 'shard-b', 'shard-c']);
  const [vnodes, setVnodes] = useState(10);
  const sampleKeys = ['user:101', 'user:205', 'cart:99', 'feed:12', 'session:8', 'order:77', 'item:44', 'auth:19'];

  const ring = useMemo(() => buildConsistentHashRing(nodes, vnodes), [nodes, vnodes]);

  const toggleNodeD = () => {
    setNodes((prev) =>
      prev.includes('shard-d') ? prev.filter((n) => n !== 'shard-d') : [...prev, 'shard-d']
    );
  };

  return (
    <div className="my-6 border border-[var(--hairline)] bg-[var(--canvas-soft)] rounded-[4px] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[var(--surface-card)] border-b border-[var(--hairline)]">
        <span className="font-mono-tech text-[11px] font-bold uppercase text-[var(--ink)]">
          LAB · CONSISTENT HASHING RING & VIRTUAL NODES
        </span>
        <button type="button" onClick={toggleNodeD} className="btn-bevel-dark px-3 py-1 cursor-pointer">
          {nodes.includes('shard-d') ? 'REMOVE SHARD-D' : '+ ADD SHARD-D'}
        </button>
      </div>
      <div className="p-4 space-y-3">
        <SliderControl label="VIRTUAL NODES PER SHARD" value={vnodes} min={1} max={30} step={1} unit=" vnodes" onChange={setVnodes} />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {sampleKeys.map((k) => {
            const owner = lookupRingNode(k, ring);
            return (
              <div key={k} className="p-2 border border-[var(--hairline)] bg-[var(--canvas)] rounded-[2px]">
                <div className="font-mono-tech text-[11px] font-bold text-[var(--ink)]">{k}</div>
                <div className={`font-mono-tech text-[11px] ${owner === 'shard-d' ? 'text-[var(--primary)] font-bold' : 'text-[var(--link)]'}`}>
                  → {owner}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function QuorumSimulator() {
  const [n, setN] = useState(3);
  const [w, setW] = useState(2);
  const [r, setR] = useState(2);

  const evalResult = useMemo(() => evaluateQuorum(n, w, r), [n, w, r]);

  return (
    <div className="my-6 border border-[var(--hairline)] bg-[var(--canvas-soft)] rounded-[4px] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[var(--surface-card)] border-b border-[var(--hairline)]">
        <span className="font-mono-tech text-[11px] font-bold uppercase text-[var(--ink)]">
          LAB · TUNABLE QUORUM EXPLORER (W + R &gt; N)
        </span>
        <span
          className={`font-mono-tech text-[11px] font-bold ${
            evalResult.stronglyConsistent ? 'text-[var(--link)]' : 'text-[var(--primary)]'
          }`}
        >
          {evalResult.stronglyConsistent ? 'OVERLAP GUARANTEED' : 'EVENTUAL / STALE RISK'}
        </span>
      </div>
      <div className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <SliderControl label="REPLICAS (N)" value={n} min={3} max={7} step={2} unit="" onChange={(v) => { setN(v); setW(Math.min(w, v)); setR(Math.min(r, v)); }} />
          <SliderControl label="WRITE QUORUM (W)" value={w} min={1} max={n} step={1} unit="" onChange={setW} />
          <SliderControl label="READ QUORUM (R)" value={r} min={1} max={n} step={1} unit="" onChange={setR} />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <StatTile label="W + R VS N" value={`${w} + ${r} vs ${n}`} accent={evalResult.stronglyConsistent} />
          <StatTile label="WRITE TOLERANCE" value={`${evalResult.writeFaultTolerance} down`} />
          <StatTile label="READ TOLERANCE" value={`${evalResult.readFaultTolerance} down`} />
        </div>
        <div className="px-3 py-2 bg-[var(--terminal-bg)] text-[var(--terminal-text)] font-mono-tech text-[12px] rounded-[2px]">
          &gt; {evalResult.verdict}
        </div>
      </div>
    </div>
  );
}

function FencingTimelineSimulator() {
  const [step, setStep] = useState(0);
  const events = [
    'T=0s: Client A calls Acquire("ledger") -> Raft grants Lease (10s) + Fencing Token #33.',
    'T=2s: Client A enters 15-second Stop-The-World JVM GC pause! It freezes mid-flight.',
    'T=10s: Lease expires safely inside Raft quorum. Client B acquires lock with Token #34.',
    'T=12s: Client B writes balance=$500 to Storage with Token #34. Storage updates max_token = 34.',
    'T=17s: Client A wakes from GC pause, unaware it expired, and sends stale write with Token #33.',
    'T=17s: Storage checks (33 < 34) -> REJECTS Client A’s zombie write! Data corruption prevented.',
  ];

  return (
    <div className="my-6 border border-[var(--hairline)] bg-[var(--canvas-soft)] rounded-[4px] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[var(--surface-card)] border-b border-[var(--hairline)]">
        <span className="font-mono-tech text-[11px] font-bold uppercase text-[var(--ink)]">
          LAB · ZOMBIE GC-PAUSE & FENCING TOKEN TIMELINE
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(events.length - 1, s + 1))}
            className="btn-bevel-dark px-3 py-1 cursor-pointer"
          >
            NEXT STEP ({step + 1}/{events.length})
          </button>
          <button type="button" onClick={() => setStep(0)} className="btn-bevel-light px-2.5 py-1 cursor-pointer">
            RESET
          </button>
        </div>
      </div>
      <div className="p-4 space-y-2">
        {events.slice(0, step + 1).map((ev, i) => (
          <div
            key={i}
            className={`px-3 py-2 border font-mono-tech text-[12px] rounded-[2px] ${
              i === events.length - 1
                ? 'border-[var(--primary)] bg-[var(--canvas)] text-[var(--primary)] font-bold'
                : 'border-[var(--hairline-soft)] bg-[var(--canvas)] text-[var(--ink)]'
            }`}
          >
            {ev}
          </div>
        ))}
      </div>
    </div>
  );
}

function SnowflakeBitSimulator() {
  const [dc, setDc] = useState(5);
  const [worker, setWorker] = useState(12);
  const [seq, setSeq] = useState(42);
  const fixedTs = SNOWFLAKE_EPOCH_MS + 94_608_000_000; // ~3 years after epoch

  const parts = useMemo(() => encodeSnowflakeId(fixedTs, dc, worker, seq), [fixedTs, dc, worker, seq]);

  return (
    <div className="my-6 border border-[var(--hairline)] bg-[var(--canvas-soft)] rounded-[4px] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[var(--surface-card)] border-b border-[var(--hairline)]">
        <span className="font-mono-tech text-[11px] font-bold uppercase text-[var(--ink)]">
          LAB · 64-BIT SNOWFLAKE BIT PACKER
        </span>
        <span className="font-mono-tech text-[11px] font-bold text-[var(--primary)] tabular-nums">
          ID: {parts.idString}
        </span>
      </div>
      <div className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <SliderControl label="DATACENTER (5b)" value={dc} min={0} max={31} step={1} unit="" onChange={setDc} />
          <SliderControl label="WORKER (5b)" value={worker} min={0} max={31} step={1} unit="" onChange={setWorker} />
          <SliderControl label="SEQUENCE (12b)" value={seq} min={0} max={4095} step={1} unit="" onChange={setSeq} />
        </div>
        <div className="p-3 bg-[var(--terminal-bg)] text-[var(--terminal-text)] font-mono-tech text-[11px] rounded-[2px] overflow-x-auto whitespace-nowrap">
          <span className="text-[#888888]">{parts.binary64.slice(0, 1)}</span>{' '}
          <span className="text-[#ff6b1a]">{parts.binary64.slice(1, 42)}</span>{' '}
          <span className="text-[#58a6ff]">{parts.binary64.slice(42, 47)}</span>{' '}
          <span className="text-[#58a6ff]">{parts.binary64.slice(47, 52)}</span>{' '}
          <span className="text-[#ffffff]">{parts.binary64.slice(52, 64)}</span>
        </div>
      </div>
    </div>
  );
}

function SliderControl({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (val: number) => void;
}) {
  return (
    <div className="border border-[var(--hairline-soft)] bg-[var(--canvas)] px-3 py-2 rounded-[2px]">
      <div className="flex items-center justify-between mb-1">
        <label className="font-mono-tech text-[10px] font-bold uppercase text-[var(--body)]">{label}</label>
        <span className="font-mono-tech text-[11px] font-bold text-[var(--ink)] tabular-nums">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--primary)] cursor-pointer"
        aria-label={label}
      />
    </div>
  );
}

function StatTile({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-2.5 rounded-[2px]">
      <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--muted)]">{label}</div>
      <div
        className={`mt-1 font-mono-tech text-[14px] font-bold tabular-nums ${
          accent ? 'text-[var(--primary)]' : 'text-[var(--ink)]'
        }`}
      >
        {value}
      </div>
    </div>
  );
}
