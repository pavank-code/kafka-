import { Lesson } from '../types';

export const distributedCacheLesson: Lesson = {
  id: 'distributed-cache',
  slug: 'design-a-distributed-cache',
  number: '03',
  title: 'Design a distributed cache',
  shortTitle: 'Distributed Cache (Redis)',
  subtitle:
    'Consistent hashing with virtual nodes, cache-aside vs write-through, thundering herd / stampede protection, LRU eviction, and hot-key mitigation.',
  difficulty: 'Medium',
  readTime: '50 min read',
  levelRange: 'Intermediate → Staff',
  category: 'Infrastructure · Caching & Memory',
  heroDiagramId: 'cache-hero',
  heroCaption:
    'Consistent hash ring maps keys to virtual nodes across Cache Shard A, B, and C. Adding Shard D moves only ~1/N keys instead of invalidating the entire cluster.',
  glossary: [
    {
      term: 'Consistent Hashing',
      definition:
        'A partitioning scheme placing both servers and keys on a 0–360° hash ring. Adding or removing a server only remaps ~1/N of keys rather than reshuffling everything.',
    },
    {
      term: 'Cache Stampede (Thundering Herd)',
      definition:
        'When a single popular key expires and thousands of concurrent threads miss the cache simultaneously, slamming the origin database with identical rebuild queries.',
    },
    {
      term: 'Singleflight (Request Coalescing)',
      definition:
        'Ensuring only one thread queries the database for an expired key while concurrent callers wait for that single in-flight promise.',
    },
  ],
  thirtySecondAnswer:
    "I'd build a sharded in-memory key-value cache routed via consistent hashing with virtual nodes so adding or losing a shard moves only ~1/N keys. Clients use Cache-Aside with TTLs + jitter, protected against cache stampedes via per-key singleflight coalescing, and hot keys are absorbed with a tiny L1 local cache inside app servers. Each shard pairs a primary with an async replica for fast failover without blocking sub-millisecond reads.",
  interviewRadar: {
    whatTheyProbe: [
      'Why modulo hashing (hash(key) % N) causes catastrophic cache storms when scaling shards',
      'How virtual nodes smooth uneven key distribution across physical servers',
      'Cache-Aside vs Write-Through vs Write-Back trade-offs',
      'How to stop Cache Stampede / Thundering Herd and Hot Key saturation',
      'How LRU/LFU eviction and TTL jitter keep memory bounded safely',
    ],
    whereCandidatesSlip: [
      'Forgetting singleflight / locking when a viral key expires',
      'Suggesting Write-Back caching for financial data without durability logs',
      'Ignoring hot-key skew where 1 key melts 1 shard regardless of consistent hashing',
    ],
  },
  section1: {
    introQuestion: 'Why do we need a distributed cache?',
    introParagraph:
      'Databases store truth safely on disk, but even indexed SQL reads cost 5–30 ms and saturate around tens of thousands of QPS. A distributed cache keeps hot read results in RAM across a fleet of machines so reads finish in <1 ms—acting like the chef’s prep station right beside the stove instead of walking to the basement walk-in freezer for every single order.',
    contextParagraph:
      'We design a multi-tenant distributed cache serving 5M reads/sec and 500K writes/sec with sub-2 ms p99 latency across 10 TB of hot working set.',
    whatYouWillLearn: [
      'Size memory, shards, and network links for 10 TB of hot data at 5M QPS',
      'Explain why consistent hashing + virtual nodes avoids cluster-wide miss storms',
      'Compare Cache-Aside, Read-Through, Write-Through, and Write-Behind',
      'Defeat Cache Stampedes (singleflight + probabilistic early refresh) and Hot Keys (L1 + key replication)',
    ],
    overviewDiagramId: 'cache-fig1-overview',
    overviewFigureTitle: 'Distributed Cache Architecture',
    overviewCaption:
      'App servers maintain a smart routing client (1) using a consistent hash ring fetched from Coordinator (2), querying primary Cache Shards in <1 ms (3) and falling back to DB via singleflight only on misses (4).',
    overviewWalkthrough:
      'Consistent hashing removes central proxy hops; each shard runs a primary + async read replica for availability.',
    frIntro: 'Core capabilities:',
    functionalReqs: [
      { title: 'FR 1 · Sub-2ms Get / Set / Delete', detail: 'Point lookups and writes with optional TTL expiration.' },
      { title: 'FR 2 · Bounded Memory Eviction', detail: 'Evict cold items via approximated LRU or TinyLFU when RAM fills.' },
      { title: 'FR 3 · Horizontal Scaling', detail: 'Add or remove cache nodes with minimal key invalidation.' },
    ],
    belowLineFR: ['Full SQL joins or range scans across arbitrary attributes', 'Multi-key ACID transactions across shards'],
    clarifyingQuestions: ['Is stale data acceptable for a few seconds, or do writes invalidate strictly?', 'What is the read/write ratio and max value size?'],
    tryItPrompt: 'What happens to your database if you scale from 10 cache servers to 11 using hash(key) % N?',
    tryItHint: 'Over 90% of keys remap to a different server simultaneously, causing a massive DB outage.',
    nfrIntro: 'Performance and availability constraints:',
    nonFunctionalReqs: [
      { title: 'Latency', detail: 'p99 < 2 ms inside the same AZ.' },
      { title: 'Throughput', detail: '5M RPS reads, 500K RPS writes.' },
      { title: 'Capacity', detail: '10 TB working set across ~100 shards (128 GB RAM each, 80% max utilization).' },
    ],
    belowLineNFR: ['Zero-data-loss durability (cache is an optimization layer over a durable source of truth)'],
    tensionTipTitle: 'Cache durability vs latency',
    tensionTipBody:
      'Never slow down cache writes waiting for disk fsync. If a shard dies, traffic misses to the DB temporarily or promotes an async replica.',
    whiteboardPoints: [
      { index: '01', label: 'SCALE', text: '5M RPS | <2ms p99 | 10 TB RAM -> ~100 shards (128GB each)' },
      { index: '02', label: 'PATTERN', text: 'Cache-Aside + TTL Jitter + Singleflight + L1 hot-key shield' },
    ],
  },
  section2: {
    planApproach: ['Client-side consistent hash routing', 'Primary + async replica per shard', 'Stampede + hot-key defense layers'],
    coreEntitiesIntro: 'Simple, byte-packed memory entries:',
    coreEntities: [
      { title: 'CacheEntry', detail: '{ key_bytes, val_bytes, expire_at_ms, lru_clock }' },
      { title: 'ShardRing', detail: 'Sorted array of (ring_position, shard_id) covering 100–200 virtual nodes per physical host.' },
    ],
    entityInsight: 'Keeping keys and metadata compact inside slab-allocated or packed hash tables avoids fragmentation.',
    entityDiagramId: 'cache-fig1-overview',
    entityFigureTitle: 'Hash Ring & Shard Topology',
    entityCaption: '150 virtual nodes per shard keep key distribution standard deviation under ~5%.',
    apiTitle: 'Binary Client API',
    apiIntro: 'Simple operations exposed by the smart client library:',
    apiCode: `Get(key="user:42:profile") -> { hit: true, value: bytes, ttl_ms: 28400 }
Set(key="user:42:profile", value=bytes, ttl_ms=30000) -> OK
Delete(key="user:42:profile") -> OK`,
    apiChoices: 'Smart clients compute the hash ring locally in O(log V) binary search with zero extra proxy hop.',
    securityWatchOut: 'Never cache unencrypted secrets without namespace isolation per tenant; verify value size limits (<1 MB) so large blobs do not stall single-threaded event loops.',
    whiteboardPoints: [
      { index: '01', text: 'Get/Set/Delete with explicit TTL + randomized jitter (+-10%)' },
      { index: '02', text: 'Smart client O(log V) ring lookup -> direct TCP pool to shard primary' },
    ],
    boeIntro: 'RAM and shard sizing:',
    boeBullets: [
      { title: 'Memory', detail: '10 TB working set ÷ 100 GB usable per node = ~100 primary shards (+100 replicas for HA).' },
      { title: 'Throughput', detail: '5M RPS ÷ 100 shards = 50K RPS per shard—well within a single modern cache server.' },
    ],
    boeDiagramId: 'cache-fig1-overview',
    boeFigureTitle: '100-Shard Cluster Capacity',
    boeCaption: 'Memory capacity drives shard count (100 nodes) while CPU easily serves 50K RPS per shard.',
    boeInsight: '100 nodes is large enough that node failures happen weekly—making consistent hashing mandatory.',
  },
  section3: {
    intro: 'Progressive build from a naive cache to a resilient distributed fleet:',
    steps: [
      {
        stepNumber: 1,
        title: 'Consistent Hashing Ring with Virtual Nodes',
        intro: 'Map both shards and keys onto a 32-bit circular ring so scaling moves only 1/N keys.',
        bullets: [
          { title: 'Ring Lookup', detail: 'Walk clockwise from hash(key) to the first virtual node.' },
          { title: 'Virtual Nodes', detail: 'Each physical machine claims ~150 positions so load balances smoothly even on heterogeneous hardware.' },
        ],
        diagramId: 'cache-hld-step1',
        figureNumber: 'Fig. 2',
        figureTitle: 'Consistent hash ring & minimal key movement',
        figureCaption: 'Adding Shard D only steals a small slice of keys clockwise from its virtual nodes instead of rehashing the whole cluster.',
        walkthroughSteps: ['Hash server IDs with virtual suffixes onto ring.', 'Lookup key clockwise via binary search.'],
        transitionLine: 'Now let us examine how reads, writes, and stampedes behave on top of this ring.',
      },
    ],
  },
  section4: {
    intro: 'Three classic production failures separate textbook caches from battle-tested ones:',
    deepDives: [
      {
        id: 'cache-ring-sim',
        number: '01',
        title: 'Consistent Hashing & Virtual Nodes in Action',
        coreQuestion: 'Why do virtual nodes matter when one server dies?',
        keyTakeaway: 'Without virtual nodes, a dead shard dumps 100% of its traffic onto a single clockwise neighbor—causing cascading overload.',
        paragraphs: [
          'With only 1 point per server on the ring, losing Shard B pushes all of B’s traffic onto Shard C, doubling C’s load and potentially crashing C in a domino cascade. Placing 150 virtual nodes per server scatters B’s keys evenly across all remaining servers so each absorbs only ~1/(N-1) extra load.',
        ],
        simulatorId: 'cache-ring',
      },
      {
        id: 'cache-stampede',
        number: '02',
        title: 'Defeating Cache Stampedes, Cache Penetration & Hot Keys',
        coreQuestion: 'What happens when a celebrity profile expires under 50,000 concurrent readers?',
        keyTakeaway: 'Combine Singleflight coalescing, TTL jitter, Bloom filters (for missing IDs), and tiny L1 local caches for viral keys.',
        paragraphs: [
          'Cache Stampede: 50,000 threads miss simultaneously and run 50,000 identical SQL queries. Fix with singleflight inside each app server (and distributed lease locking if needed) so only 1 query hits the DB while the rest await its result. Also add ±10% TTL jitter so batch-populated keys don’t expire in lockstep.',
          'Cache Penetration: attackers query non-existent IDs (user_id=-999), missing cache and hammering the DB every time. Fix by caching short-TTL null tombstones or placing a Bloom filter in front.',
          'Hot Keys: one Taylor Swift tweet at 1M RPS melts a single cache shard even with consistent hashing. Fix by caching ultra-hot keys for 1–3 seconds inside each app server’s local L1 RAM, or salting key copies (tweet:1#0..#9) across 10 shards.',
        ],
        comparisonHeaders: ['Write Pattern', 'How It Works', 'Consistency', 'Write Latency', 'Best Use Case'],
        comparisonRows: [
          { option: 'Cache-Aside', howItWorks: 'App reads cache; on miss reads DB and populates cache', pros: 'Resilient if cache dies; only caches read data', cons: 'Brief window of stale reads until TTL/invalidation', verdict: 'Default pattern for 90% of apps' },
          { option: 'Write-Through', howItWorks: 'App writes cache, cache synchronously writes DB', pros: 'Cache stays fresh with DB', cons: 'Higher write latency + pollutes cache with unread writes', verdict: 'Read-heavy profiles needing fresh state' },
          { option: 'Write-Behind', howItWorks: 'App writes cache and returns; cache flushes DB async', pros: 'Ultra-fast writes + coalesced DB batches', cons: 'Data loss if shard crashes before flush', verdict: 'Counters, view counts, non-critical telemetry' },
        ],
      },
    ],
  },
  section5: {
    intro: 'End-to-end distributed cache stack:',
    diagramId: 'cache-fig1-overview',
    figureTitle: 'Final Distributed Cache Stack',
    figureCaption: 'Smart client consistent hash ring + L1 hot-key cache + sharded primary/replica RAM nodes + singleflight DB fallback.',
    stackLayers: [
      { layer: 'App L1', component: 'Tiny In-Process Cache + Singleflight', responsibility: 'Coalesces misses and absorbs mega hot keys.', failureModeHandling: 'Short 1–3s TTL bounds staleness.' },
      { layer: 'Routing', component: 'Consistent Hash Ring (150 vnodes)', responsibility: 'Maps keys to shards in O(log V) with no proxy.', failureModeHandling: 'Config service updates ring on node health changes.' },
      { layer: 'Cache Fleet', component: 'Primary + Async Replica Shards', responsibility: 'Sub-2ms RAM GET/SET with LRU/LFU eviction.', failureModeHandling: 'Replica promotion on primary crash; DB fallback on double fault.' },
    ],
    finalChecklist: [
      'Consistent hashing with 150+ virtual nodes per host',
      'Cache-Aside + randomized TTL jitter + singleflight miss coalescing',
      'L1 local micro-cache or salted key replication for viral hot keys',
      'Null-value caching / Bloom filter against non-existent key penetration',
    ],
  },
  section6: {
    intro: 'How interviewers evaluate distributed caching:',
    levels: [
      { level: 'Mid-Level', roleTag: 'L4', focus: 'Fundamentals', mustCover: ['Cache-Aside flow', 'LRU eviction', 'Why modulo % N breaks on scaling'], differentiator: 'Clearly explains consistent hashing.' },
      { level: 'Senior', roleTag: 'L5', focus: 'Failure Defense', mustCover: ['Singleflight / stampede prevention', 'Virtual nodes', 'Hot-key L1 mitigation'], differentiator: 'Addresses cache penetration and stale invalidation races.' },
      { level: 'Staff', roleTag: 'L6+', focus: 'Consistency & Fleet Ops', mustCover: ['Dual-write race conditions (delete vs set)', 'Multi-region cache invalidation via CDC (Debezium)', 'Tail latency & slab memory fragmentation'], differentiator: 'Proposes CDC log-driven invalidation instead of brittle dual writes.' },
    ],
  },
  section7: {
    intro: 'Common follow-up questions:',
    followUps: [
      {
        question: 'On a DB update, should you update the cache or delete the cache key?',
        whyAsked: 'Tests race conditions during concurrent reads and writes.',
        answer:
          'Delete the cache key rather than overwriting it—two concurrent writes racing out of order could leave stale data pinned in cache. Better yet, stream DB binlog changes via CDC (Debezium) to invalidate cache asynchronously in strict commit order.',
        keyTradeOff: 'Deleting incurs one extra cache miss on next read, but eliminates out-of-order overwrite corruption.',
      },
    ],
  },
  section8: {
    intro: 'Interview pacing:',
    timePlan: [
      { window: '00–10 min', phase: 'Scope & Sizing', whatToSay: '10 TB working set, 5M RPS, <2ms p99 -> ~100 shards.' },
      { window: '10–25 min', phase: 'Ring & Patterns', whatToSay: 'Consistent hashing + virtual nodes + Cache-Aside.' },
      { window: '25–45 min', phase: 'Deep Dives', whatToSay: 'Singleflight stampede defense, hot-key L1, CDC invalidation, LRU/TinyLFU eviction.' },
    ],
    whiteboardChecklist: [
      { index: '01', text: 'Consistent Hash Ring (150 vnodes) -> only ~1/N keys move on scale' },
      { index: '02', text: 'Singleflight coalescing + TTL jitter stops thundering herds' },
      { index: '03', text: 'L1 micro-cache + key salting solves viral hot keys' },
      { index: '04', text: 'Delete-on-write / CDC invalidation prevents stale overwrites' },
    ],
  },
  section9: {
    intro: 'Quick check on caching invariants:',
    questions: [
      {
        id: 'cq-1',
        prompt: 'Why do we add 100–200 virtual nodes per physical server on a consistent hash ring?',
        options: [
          { label: 'A', text: 'To multiply total RAM capacity by 200x' },
          { label: 'B', text: 'To prevent uneven key skew and ensure a dead node’s load spreads across all remaining servers instead of overloading one neighbor' },
          { label: 'C', text: 'To encrypt cache values in transit' },
          { label: 'D', text: 'To eliminate the need for TTL expiration' },
        ],
        correctIndex: 1,
        explanation: 'Virtual nodes scatter each machine’s ownership around the ring, smoothing both initial balance and failure spillover.',
      },
      {
        id: 'cq-2',
        prompt: 'A viral item expires at 12:00:00 and 10,000 requests miss simultaneously, crashing Postgres. Which two defenses stop this?',
        options: [
          { label: 'A', text: 'Singleflight request coalescing + randomized TTL jitter' },
          { label: 'B', text: 'Switching from LRU to FIFO' },
          { label: 'C', text: 'Using hash(key) % N instead of consistent hashing' },
          { label: 'D', text: 'Removing TTLs from every key' },
        ],
        correctIndex: 0,
        explanation: 'Singleflight ensures only 1 DB rebuild executes per expired key, while jitter spreads expirations over time.',
      },
    ],
  },
  conceptsUsed: ['Consistent Hashing', 'Singleflight Coalescing', 'LRU / TinyLFU', 'CDC Invalidation'],
};
