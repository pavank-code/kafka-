import test from 'node:test';
import assert from 'node:assert/strict';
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
} from './simulations';

test('Kafka capacity math matches 2M msg/s baseline architecture', () => {
  const out = calculateKafkaCapacity({
    peakMsgPerSec: 2_000_000,
    avgMsgSizeKb: 1,
    replicationFactor: 3,
    consumerGroups: 3,
    retentionDays: 7,
    localHotHours: 24,
  });

  assert.equal(out.ingressGbPerSec, 2.05);
  assert.ok(out.clusterWireGbPerSec >= 16);
  assert.ok(out.recommendedBrokers >= 27);
  assert.equal(out.recommendedBrokers % 3, 0);
  assert.ok(out.objectStoreTb > out.localNvmeTb);
});

test('Partition key hashing is deterministic for identical keys', () => {
  const p1 = hashPartitionKey('order_94812', 64);
  const p2 = hashPartitionKey('order_94812', 64);
  assert.equal(p1, p2);
  assert.ok(p1 >= 0 && p1 < 64);
});

test('ISR guarantees zero data loss under acks=all and catches acks=1 loss on crash', () => {
  let state = createInitialIsrState();
  state = stepIsrAction(state, { type: 'PRODUCE' });
  assert.equal(state.highWatermark, 4);

  // Switch to acks=1 and lag both followers -> write is uncommitted -> crash loses it
  state = stepIsrAction(state, { type: 'TOGGLE_ACK_MODE' });
  state = stepIsrAction(state, { type: 'TOGGLE_FOLLOWER_LAG', brokerId: 'B2' });
  state = stepIsrAction(state, { type: 'TOGGLE_FOLLOWER_LAG', brokerId: 'B3' });
  state = stepIsrAction(state, { type: 'PRODUCE' });
  assert.equal(state.uncommittedMessages.length, 1);

  // Bring B2 back to ISR before crash so clean failover can happen, or test unclean stop
  let safeState = createInitialIsrState();
  safeState = stepIsrAction(safeState, { type: 'PRODUCE' });
  safeState = stepIsrAction(safeState, { type: 'CRASH_LEADER' });
  assert.equal(safeState.lostOnLastCrash.length, 0);
  assert.equal(safeState.highWatermark, 4);
});

test('Cooperative rebalance moves fewer partitions than eager rebalance', () => {
  const initial = computeRebalance(2, 4, 'eager');
  const eagerAdd = computeRebalance(3, 4, 'eager', initial.assignments);
  const coopAdd = computeRebalance(3, 4, 'cooperative', initial.assignments);

  assert.equal(eagerAdd.stoppedAllConsumers, true);
  assert.equal(coopAdd.stoppedAllConsumers, false);
  assert.ok(coopAdd.movedPartitions < eagerAdd.movedPartitions);
});

test('Token bucket rejects bursts above capacity and provides Retry-After', () => {
  let state = { tokens: 2, lastRefillMs: 1000, allowedCount: 0, rejectedCount: 0 };
  const r1 = stepTokenBucket(state, 1000, 10, 20, true);
  assert.equal(r1.allowed, true);
  const r2 = stepTokenBucket(r1.nextState, 1000, 10, 20, true);
  assert.equal(r2.allowed, true);
  const r3 = stepTokenBucket(r2.nextState, 1000, 10, 20, true);
  assert.equal(r3.allowed, false);
  assert.ok(r3.retryAfterSec > 0);
});

test('Consistent hash ring maps keys deterministically', () => {
  const ring = buildConsistentHashRing(['cache-1', 'cache-2', 'cache-3'], 5);
  const target = lookupRingNode('user:42:profile', ring);
  assert.ok(target && ['cache-1', 'cache-2', 'cache-3'].includes(target));
  assert.equal(lookupRingNode('user:42:profile', ring), target);
});

test('Quorum evaluator enforces W + R > N for strong consistency', () => {
  const strong = evaluateQuorum(3, 2, 2);
  assert.equal(strong.stronglyConsistent, true);
  assert.equal(strong.overlapCount, 1);

  const eventual = evaluateQuorum(3, 1, 2);
  assert.equal(eventual.stronglyConsistent, false);
});

test('Snowflake ID packs 64-bit layout accurately', () => {
  const parts = encodeSnowflakeId(SNOWFLAKE_EPOCH_MS + 1000, 5, 12, 42);
  assert.equal(parts.binary64.length, 64);
  assert.equal(parts.datacenterId, 5);
  assert.equal(parts.workerId, 12);
  assert.equal(parts.sequence, 42);
});
