// Pure deterministic simulation engines and capacity calculators for Distributed Systems interactive labs

export interface KafkaCapacityInput {
  peakMsgPerSec: number; // e.g., 2_000_000
  avgMsgSizeKb: number; // e.g., 1
  replicationFactor: number; // e.g., 3
  consumerGroups: number; // e.g., 3
  retentionDays: number; // e.g., 7
  localHotHours: number; // e.g., 24
  brokerNicMbps?: number; // default 25_000 Mbps -> ~600 MB/s comfortable total I/O
}

export interface KafkaCapacityOutput {
  ingressGbPerSec: number;
  dailyRawTb: number;
  dailyReplicatedTb: number;
  totalRetentionReplicatedTb: number;
  localNvmeTb: number;
  objectStoreTb: number;
  clusterWireGbPerSec: number;
  recommendedBrokers: number;
  brokersPerAz: number;
  recommendedPartitions: number;
}

export function calculateKafkaCapacity(input: KafkaCapacityInput): KafkaCapacityOutput {
  const ingressBytesPerSec = input.peakMsgPerSec * input.avgMsgSizeKb * 1024;
  const ingressGbPerSec = Number((ingressBytesPerSec / 1e9).toFixed(2));

  // Average traffic is ~30% of peak (e.g., 600K/s vs 2M/s peak)
  const avgGbPerSec = ingressGbPerSec * 0.3;
  const dailyRawTb = Number(((avgGbPerSec * 86400) / 1000).toFixed(1));
  const dailyReplicatedTb = Number((dailyRawTb * input.replicationFactor).toFixed(1));
  const totalRetentionReplicatedTb = Number(
    (dailyReplicatedTb * input.retentionDays).toFixed(1)
  );

  const localFraction = Math.min(1, input.localHotHours / (input.retentionDays * 24));
  const localNvmeTb = Number((totalRetentionReplicatedTb * localFraction).toFixed(1));
  const objectStoreTb = Number((totalRetentionReplicatedTb - localNvmeTb).toFixed(1));

  // Cluster network wire multiplier:
  // 1x client->leader + (RF-1)x leader->followers (counted on both NICs: 2*(RF-1)) + consumerGroups * 1x
  // Wait: let's match standard engineering calculation:
  // 1 (ingress) + 2*(RF-1) (replication send + receive) + consumerGroups (egress)
  // At RF=3, groups=3: 1 + 4 + 3 = 8x -> 2 GB/s * 8 = 16 GB/s
  const wireMultiplier = 1 + 2 * Math.max(0, input.replicationFactor - 1) + input.consumerGroups;
  const clusterWireGbPerSec = Number((ingressGbPerSec * wireMultiplier).toFixed(2));

  // Each broker comfortably handles ~0.6 GB/s total NIC throughput on a 25 Gbps link
  const rawBrokers = Math.max(3, Math.ceil(clusterWireGbPerSec / 0.6));
  const brokersPerAz = Math.ceil(rawBrokers / 3);
  const recommendedBrokers = brokersPerAz * 3;

  // Single consumer handles ~5 MB/s; topic peak ~15% of bus or proportional
  const topicPeakMbPerSec = (ingressGbPerSec * 1000) * 0.15;
  const recommendedPartitions = Math.max(
    4,
    Math.pow(2, Math.ceil(Math.log2(Math.max(4, topicPeakMbPerSec / 5))))
  );

  return {
    ingressGbPerSec,
    dailyRawTb,
    dailyReplicatedTb,
    totalRetentionReplicatedTb,
    localNvmeTb,
    objectStoreTb,
    clusterWireGbPerSec,
    recommendedBrokers,
    brokersPerAz,
    recommendedPartitions,
  };
}

export function hashPartitionKey(key: string, partitionCount: number): number {
  if (partitionCount <= 1) return 0;
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % partitionCount;
}

export interface BrokerReplicaState {
  brokerId: string;
  az: string;
  role: 'leader' | 'follower';
  alive: boolean;
  lagging: boolean;
  leo: number; // Log End Offset
  inIsr: boolean;
}

export interface IsrClusterState {
  replicas: BrokerReplicaState[];
  highWatermark: number;
  ackedMode: 'all' | '1';
  minInsyncReplicas: number;
  committedMessages: number[];
  uncommittedMessages: number[];
  lostOnLastCrash: number[];
  lastEvent: string;
}

export function createInitialIsrState(): IsrClusterState {
  return {
    replicas: [
      { brokerId: 'B1', az: 'az-1', role: 'leader', alive: true, lagging: false, leo: 3, inIsr: true },
      { brokerId: 'B2', az: 'az-2', role: 'follower', alive: true, lagging: false, leo: 3, inIsr: true },
      { brokerId: 'B3', az: 'az-3', role: 'follower', alive: true, lagging: false, leo: 3, inIsr: true },
    ],
    highWatermark: 3,
    ackedMode: 'all',
    minInsyncReplicas: 2,
    committedMessages: [0, 1, 2],
    uncommittedMessages: [],
    lostOnLastCrash: [],
    lastEvent: 'Cluster healthy. All 3 replicas in ISR. High Watermark = 3.',
  };
}

export function stepIsrAction(
  state: IsrClusterState,
  action:
    | { type: 'PRODUCE' }
    | { type: 'TOGGLE_ACK_MODE' }
    | { type: 'TOGGLE_FOLLOWER_LAG'; brokerId: string }
    | { type: 'CRASH_LEADER' }
    | { type: 'RECOVER_ALL' }
): IsrClusterState {
  const next: IsrClusterState = {
    ...state,
    replicas: state.replicas.map((r) => ({ ...r })),
    committedMessages: [...state.committedMessages],
    uncommittedMessages: [...state.uncommittedMessages],
    lostOnLastCrash: [],
  };

  if (action.type === 'TOGGLE_ACK_MODE') {
    next.ackedMode = next.ackedMode === 'all' ? '1' : 'all';
    next.lastEvent = `Producer switched to acks=${next.ackedMode}.`;
    return next;
  }

  if (action.type === 'TOGGLE_FOLLOWER_LAG') {
    const target = next.replicas.find((r) => r.brokerId === action.brokerId);
    if (target && target.role === 'follower' && target.alive) {
      target.lagging = !target.lagging;
      target.inIsr = !target.lagging;
      next.lastEvent = target.lagging
        ? `${target.brokerId} fell behind replica.lag.time.max.ms and was removed from ISR.`
        : `${target.brokerId} caught up and rejoined ISR.`;
      const leader = next.replicas.find((r) => r.role === 'leader' && r.alive);
      if (!target.lagging && leader) {
        target.leo = leader.leo;
        const activeIsrLeos = next.replicas.filter((r) => r.alive && r.inIsr).map((r) => r.leo);
        next.highWatermark = Math.min(...activeIsrLeos);
      }
    }
    return next;
  }

  if (action.type === 'PRODUCE') {
    const leader = next.replicas.find((r) => r.role === 'leader' && r.alive);
    if (!leader) {
      next.lastEvent = 'Write rejected: no active leader elected.';
      return next;
    }

    const activeIsr = next.replicas.filter((r) => r.alive && r.inIsr);
    if (next.ackedMode === 'all' && activeIsr.length < next.minInsyncReplicas) {
      next.lastEvent = `NotEnoughReplicasException: ISR size (${activeIsr.length}) < min.insync.replicas (${next.minInsyncReplicas}). Write refused to prevent data loss!`;
      return next;
    }

    const newOffset = leader.leo;
    leader.leo += 1;

    // Replicate to healthy non-lagging followers
    for (const r of next.replicas) {
      if (r.role === 'follower' && r.alive && !r.lagging) {
        r.leo = leader.leo;
      }
    }

    const syncedIsrLeos = next.replicas.filter((r) => r.alive && r.inIsr).map((r) => r.leo);
    const minIsrLeo = Math.min(...syncedIsrLeos);
    next.highWatermark = minIsrLeo;

    if (next.ackedMode === 'all') {
      next.committedMessages.push(newOffset);
      next.lastEvent = `Offset ${newOffset} written to leader ${leader.brokerId}, replicated to ISR (${activeIsr.map((r) => r.brokerId).join(',')}), HW advanced to ${next.highWatermark}.`;
    } else {
      // acks=1: leader acks immediately even if followers haven't caught up
      const catchingUp = next.replicas.filter((r) => r.role === 'follower' && r.alive && !r.lagging);
      if (catchingUp.length === 0) {
        next.uncommittedMessages.push(newOffset);
        next.lastEvent = `acks=1 DANGER: Offset ${newOffset} acked by ${leader.brokerId} ONLY (followers lagging). Not yet at High Watermark!`;
      } else {
        next.committedMessages.push(newOffset);
        next.lastEvent = `Offset ${newOffset} acked by leader ${leader.brokerId} (acks=1) and async-replicated.`;
      }
    }
    return next;
  }

  if (action.type === 'CRASH_LEADER') {
    const oldLeader = next.replicas.find((r) => r.role === 'leader' && r.alive);
    if (!oldLeader) return next;
    oldLeader.alive = false;
    oldLeader.inIsr = false;

    const candidate = next.replicas.find((r) => r.alive && r.inIsr);
    if (!candidate) {
      next.lastEvent = `${oldLeader.brokerId} crashed! No clean ISR follower available (unclean.leader.election=false). Partition offline to protect durability.`;
      return next;
    }

    candidate.role = 'leader';
    // Any uncommitted offsets that only lived on oldLeader are lost!
    const lost = next.uncommittedMessages.filter((o) => o >= candidate.leo);
    next.lostOnLastCrash = lost;
    next.uncommittedMessages = [];
    next.highWatermark = candidate.leo;

    next.lastEvent =
      lost.length > 0
        ? `${oldLeader.brokerId} crashed! ${candidate.brokerId} promoted to leader. DATA LOSS: acks=1 offsets [${lost.join(', ')}] were never replicated!`
        : `${oldLeader.brokerId} crashed! ${candidate.brokerId} cleanly promoted from ISR with ZERO data loss (HW = ${next.highWatermark}).`;
    return next;
  }

  if (action.type === 'RECOVER_ALL') {
    return createInitialIsrState();
  }

  return next;
}

export interface RebalanceResult {
  assignments: Record<string, number[]>;
  movedPartitions: number;
  stoppedAllConsumers: boolean;
}

export function computeRebalance(
  consumerCount: number,
  partitionCount: number,
  strategy: 'eager' | 'cooperative',
  previousAssignments?: Record<string, number[]>
): RebalanceResult {
  const assignments: Record<string, number[]> = {};
  if (consumerCount <= 0) {
    return { assignments: {}, movedPartitions: 0, stoppedAllConsumers: strategy === 'eager' };
  }

  for (let c = 0; c < consumerCount; c++) {
    assignments[`C${c + 1}`] = [];
  }

  if (strategy === 'eager' || !previousAssignments) {
    for (let p = 0; p < partitionCount; p++) {
      const owner = `C${(p % consumerCount) + 1}`;
      assignments[owner].push(p);
    }
    return {
      assignments,
      movedPartitions: partitionCount,
      stoppedAllConsumers: strategy === 'eager',
    };
  }

  // Cooperative sticky: preserve existing assignments where consumer still exists, only rebalance excess
  const targetMin = Math.floor(partitionCount / consumerCount);
  const extra = partitionCount % consumerCount;
  const maxPerConsumer: Record<string, number> = {};
  for (let c = 0; c < consumerCount; c++) {
    maxPerConsumer[`C${c + 1}`] = targetMin + (c < extra ? 1 : 0);
  }

  const assignedSet = new Set<number>();
  let moved = 0;

  for (let c = 0; c < consumerCount; c++) {
    const cid = `C${c + 1}`;
    const prev = previousAssignments[cid] ?? [];
    for (const p of prev) {
      if (p < partitionCount && assignments[cid].length < maxPerConsumer[cid]) {
        assignments[cid].push(p);
        assignedSet.add(p);
      }
    }
  }

  const unassigned: number[] = [];
  for (let p = 0; p < partitionCount; p++) {
    if (!assignedSet.has(p)) unassigned.push(p);
  }

  for (const p of unassigned) {
    for (let c = 0; c < consumerCount; c++) {
      const cid = `C${c + 1}`;
      if (assignments[cid].length < maxPerConsumer[cid]) {
        assignments[cid].push(p);
        moved += 1;
        break;
      }
    }
  }

  return {
    assignments,
    movedPartitions: moved,
    stoppedAllConsumers: false,
  };
}

// Rate Limiter Token Bucket Simulation
export interface TokenBucketState {
  tokens: number;
  lastRefillMs: number;
  allowedCount: number;
  rejectedCount: number;
}

export function stepTokenBucket(
  state: TokenBucketState,
  nowMs: number,
  ratePerSec: number,
  capacity: number,
  consumeRequest: boolean
): { nextState: TokenBucketState; allowed: boolean; retryAfterSec: number } {
  const elapsedSec = Math.max(0, (nowMs - state.lastRefillMs) / 1000);
  const refilled = Math.min(capacity, state.tokens + elapsedSec * ratePerSec);

  if (!consumeRequest) {
    return {
      nextState: { ...state, tokens: refilled, lastRefillMs: nowMs },
      allowed: true,
      retryAfterSec: 0,
    };
  }

  if (refilled >= 1) {
    return {
      nextState: {
        tokens: Number((refilled - 1).toFixed(2)),
        lastRefillMs: nowMs,
        allowedCount: state.allowedCount + 1,
        rejectedCount: state.rejectedCount,
      },
      allowed: true,
      retryAfterSec: 0,
    };
  }

  const deficit = 1 - refilled;
  const retryAfterSec = Number(Math.max(0.1, deficit / ratePerSec).toFixed(1));
  return {
    nextState: {
      tokens: Number(refilled.toFixed(2)),
      lastRefillMs: nowMs,
      allowedCount: state.allowedCount,
      rejectedCount: state.rejectedCount + 1,
    },
    allowed: false,
    retryAfterSec,
  };
}

// Consistent Hashing Ring
export interface RingPoint {
  nodeId: string;
  angleDeg: number;
}

export function buildConsistentHashRing(nodeIds: string[], virtualNodes = 3): RingPoint[] {
  const points: RingPoint[] = [];
  for (const nodeId of nodeIds) {
    for (let v = 0; v < virtualNodes; v++) {
      const h = hashPartitionKey(`${nodeId}#v${v}`, 3600);
      points.push({ nodeId, angleDeg: (h / 3600) * 360 });
    }
  }
  return points.sort((a, b) => a.angleDeg - b.angleDeg);
}

export function lookupRingNode(key: string, ring: RingPoint[]): string | null {
  if (ring.length === 0) return null;
  const keyAngle = (hashPartitionKey(key, 3600) / 3600) * 360;
  for (const point of ring) {
    if (point.angleDeg >= keyAngle) return point.nodeId;
  }
  return ring[0].nodeId;
}

// Quorum Calculator (Dynamo-style N, W, R)
export interface QuorumEvaluation {
  stronglyConsistent: boolean;
  overlapCount: number;
  writeFaultTolerance: number;
  readFaultTolerance: number;
  verdict: string;
}

export function evaluateQuorum(n: number, w: number, r: number): QuorumEvaluation {
  const clampedW = Math.min(n, Math.max(1, w));
  const clampedR = Math.min(n, Math.max(1, r));
  const overlapCount = clampedW + clampedR - n;
  const stronglyConsistent = overlapCount >= 1;
  const writeFaultTolerance = n - clampedW;
  const readFaultTolerance = n - clampedR;

  const verdict = stronglyConsistent
    ? `Strong consistency guaranteed (W+R = ${clampedW + clampedR} > N = ${n}). At least ${overlapCount} node(s) in every read quorum hold the latest write.`
    : `Eventual consistency only (W+R = ${clampedW + clampedR} ≤ N = ${n}). A reader can hit ${clampedR} stale node(s) before async repair completes.`;

  return {
    stronglyConsistent,
    overlapCount,
    writeFaultTolerance,
    readFaultTolerance,
    verdict,
  };
}

// Snowflake 64-bit ID encoder/decoder (epoch = 2024-01-01T00:00:00Z)
export const SNOWFLAKE_EPOCH_MS = 1704067200000;

export interface SnowflakeParts {
  idString: string;
  binary64: string;
  timestampOffsetMs: number;
  datacenterId: number;
  workerId: number;
  sequence: number;
}

export function encodeSnowflakeId(
  timestampMs: number,
  datacenterId: number,
  workerId: number,
  sequence: number
): SnowflakeParts {
  const ts = Math.max(0, Math.floor(timestampMs - SNOWFLAKE_EPOCH_MS));
  const dc = Math.max(0, Math.min(31, Math.floor(datacenterId)));
  const worker = Math.max(0, Math.min(31, Math.floor(workerId)));
  const seq = Math.max(0, Math.min(4095, Math.floor(sequence)));

  const bigId =
    (BigInt(ts) << BigInt(22)) |
    (BigInt(dc) << BigInt(17)) |
    (BigInt(worker) << BigInt(12)) |
    BigInt(seq);

  return {
    idString: bigId.toString(),
    binary64: bigId.toString(2).padStart(64, '0'),
    timestampOffsetMs: ts,
    datacenterId: dc,
    workerId: worker,
    sequence: seq,
  };
}
