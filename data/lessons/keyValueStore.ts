import { Lesson } from '../types';

export const keyValueStoreLesson: Lesson = {
  id: 'key-value-store',
  slug: 'design-a-distributed-key-value-store',
  number: '04',
  title: 'Design a distributed key-value store',
  shortTitle: 'Distributed Key-Value Store',
  subtitle:
    'Tunable quorum consistency (W + R > N), LSM-tree write paths (WAL + MemTable + SSTables + Bloom filters), hinted handoff, read repair, and Merkle anti-entropy.',
  difficulty: 'Hard',
  readTime: '58 min read',
  levelRange: 'Intermediate → Staff',
  category: 'Infrastructure · Distributed Storage',
  heroDiagramId: 'kv-hero',
  heroCaption:
    'Leaderless Dynamo-style cluster (N=3, W=2, R=2). Any coordinator writes to 3 replicas and waits for W=2 acks; readers query R=2 replicas so at least one node always holds the latest version.',
  glossary: [
    {
      term: 'Quorum (W + R > N)',
      definition:
        'Replicating each key across N nodes, requiring W write acks and R read responses. Whenever W + R > N, the read and write node sets overlap by at least 1 replica.',
    },
    {
      term: 'LSM Tree',
      definition:
        'Log-Structured Merge-Tree: writes append to a WAL and an in-memory MemTable, flushing sorted immutable SSTables to disk for ultra-fast sequential write throughput.',
    },
    {
      term: 'Merkle Tree',
      definition:
        'A hash tree of key ranges allowing two replicas to compare millions of keys in O(log N) messages during background anti-entropy sync.',
    },
  ],
  thirtySecondAnswer:
    "I'd design a leaderless Dynamo-style key-value store partitioned by consistent hashing across N=3 replicas per key. We tune consistency per request using quorums (W + R > N, e.g., W=2, R=2) so reads always overlap the latest write, while each node uses an LSM-Tree (WAL + MemTable + immutable SSTables + Bloom filters) for high write throughput. Temporary failures use Hinted Handoff and Read Repair, while long outages sync efficiently via Merkle trees.",
  interviewRadar: {
    whatTheyProbe: [
      'CAP theorem trade-offs and tunable W + R > N quorum math',
      'Why LSM-Trees beat B-Trees on write-heavy workloads (and how Bloom filters speed up reads)',
      'Resolving concurrent write conflicts (Last-Write-Wins clock skew vs Vector Clocks)',
      'Failure recovery: Hinted Handoff, Read Repair, and Merkle Tree anti-entropy',
    ],
    whereCandidatesSlip: [
      'Thinking W + R > N guarantees linearizability without noting concurrent write races or sloppy quorums',
      'Ignoring SSTable read amplification without mentioning Bloom filters and compaction',
      'Using wall-clock Last-Write-Wins blindly without acknowledging NTP clock drift data loss',
    ],
  },
  section1: {
    introQuestion: 'What is a distributed key-value store?',
    introParagraph:
      'A distributed key-value store provides simple put(key, value) and get(key) operations across petabytes of data and millions of operations per second without the single-primary bottleneck of a traditional SQL database. Think of a giant library spread across three branch buildings: every book is shelved in three buildings, and if you write a new edition into two buildings and check any two buildings when reading, you are guaranteed to find the latest edition.',
    contextParagraph:
      'We design a highly available, horizontally scalable storage engine inspired by Amazon Dynamo and Apache Cassandra.',
    whatYouWillLearn: [
      'Partition keys across nodes with consistent hashing and replicate N copies',
      'Tune availability vs strong consistency using quorum math (N, W, R)',
      'Trace the LSM-tree storage engine: WAL, MemTable, SSTables, Compaction, and Bloom filters',
      'Recover from temporary and prolonged node failures via Hinted Handoff, Read Repair, and Merkle trees',
    ],
    overviewDiagramId: 'kv-fig1-overview',
    overviewFigureTitle: 'Quorum Read & Write Path (N=3, W=2, R=2)',
    overviewCaption:
      'Coordinator forwards write to N=3 replicas (1) and returns success once W=2 respond (2). On read, coordinator queries R=2 replicas (3) and merges versions, triggering async Read Repair if one replica lagged (4).',
    overviewWalkthrough: 'Gossip protocol keeps cluster membership synchronized across all peers with zero central master.',
    frIntro: 'Minimal surface area, maximum scale:',
    functionalReqs: [
      { title: 'FR 1 · put(key, value, context)', detail: 'Store arbitrary value blobs up to 1 MB with optional causal version context.' },
      { title: 'FR 2 · get(key)', detail: 'Retrieve value(s) for key under tunable consistency (strong quorum or fast eventual).' },
      { title: 'FR 3 · delete(key)', detail: 'Write a tombstone marker so stale replicas do not resurrect deleted keys.' },
    ],
    belowLineFR: ['Multi-table SQL joins and secondary global indexes'],
    clarifyingQuestions: ['Do we optimize for write availability during partitions (AP) or strict serializability (CP)?'],
    tryItPrompt: 'If N=3, W=2, R=1, can a reader observe stale data?',
    tryItHint: 'Yes! W+R = 3 is NOT > N (3). The single replica you read might be the 1 node that has not received the write yet.',
    nfrIntro: 'Scale & resilience targets:',
    nonFunctionalReqs: [
      { title: 'Scale', detail: '100s of terabytes across hundreds of commodity NVMe nodes.' },
      { title: 'Latency', detail: 'p99 < 10 ms for quorum reads/writes.' },
      { title: 'Availability', detail: 'Survive single-node or rack failure with zero downtime.' },
    ],
    belowLineNFR: ['Cross-key multi-shard ACID transactions'],
    tensionTipTitle: 'CAP theorem in one sentence',
    tensionTipBody:
      'During a network partition, you can serve writes at W=1 (AP) and reconcile conflicts later with vector clocks, or require strict quorum W=2, R=2 (preferring consistency when majority reachable).',
    whiteboardPoints: [
      { index: '01', label: 'API', text: 'put(key, val, ctx) | get(key) | tombstone deletes' },
      { index: '02', label: 'QUORUM', text: 'W + R > N guarantees overlap; N=3, W=2, R=2 tolerates 1 dead node' },
    ],
  },
  section2: {
    planApproach: ['Gossip-based decentralized ring', 'LSM-Tree local storage engine', 'Anti-entropy repair loops'],
    coreEntitiesIntro: 'Each node maintains partition ownership and an LSM engine:',
    coreEntities: [
      { title: 'VNode Token Range', detail: 'Contiguous slice of the 128-bit hash ring owned by N consecutive distinct physical racks.' },
      { title: 'WAL + MemTable', detail: 'Append-only crash log + sorted in-memory balanced tree (skip list) absorbing writes.' },
      { title: 'SSTable + Bloom Filter', detail: 'Immutable sorted string table files on disk + bit-array Bloom filter skipping missing files.' },
    ],
    entityInsight: 'Deletes write a Tombstone record rather than erasing in place—otherwise an offline replica coming back online would push the old value back via Read Repair!',
    entityDiagramId: 'kv-fig2-lsm',
    entityFigureTitle: 'Inside one storage node: LSM-Tree write & read pipeline',
    entityCaption:
      'Writes append to WAL (1) and insert into MemTable (2), flushing sequentially to Level-0 SSTables (3). Reads check MemTable, use Bloom filters to skip non-matching SSTables, and background compaction merges levels (4).',
    apiTitle: 'Coordinator & Storage API',
    apiIntro: 'External client calls with causal context:',
    apiCode: `put(key="cart:user_9", value=bytes, context=vector_clock, consistency="QUORUM") -> OK
get(key="cart:user_9", consistency="QUORUM") -> { values: [...], context: vector_clock }`,
    apiChoices: 'Returning an opaque vector clock context lets clients resolve sibling conflicts deterministically on write.',
    securityWatchOut: 'Enforce TTL / compaction purging on tombstones (gc_grace_seconds) carefully: if a dead node stays offline longer than gc_grace_seconds and returns, purged tombstones risk "zombie" deleted data returning.',
    whiteboardPoints: [
      { index: '01', text: 'Write = WAL append + MemTable insert -> periodic SSTable flush (zero random disk seeks)' },
      { index: '02', text: 'Read = MemTable + Bloom filter check -> sparse SSTable index -> merge versions' },
    ],
    boeIntro: 'Sizing a 100 TB store:',
    boeBullets: [
      { title: 'Replicated Storage', detail: '100 TB raw × 3 replicas = 300 TB (+30% headroom for LSM compaction) ≈ 400 TB total.' },
      { title: 'Nodes', detail: 'At 4 TB NVMe per node, ~100 storage nodes distributed across 3+ racks/AZs.' },
    ],
    boeDiagramId: 'kv-fig2-lsm',
    boeFigureTitle: 'LSM Compaction Headroom',
    boeCaption: 'Always reserve ~30% spare disk on LSM nodes so leveled/size-tiered compaction never hits 100% disk full.',
    boeInsight: 'Sequential SSTable writes let NVMe nodes sustain huge write rates without B-tree page-split thrashing.',
  },
  section3: {
    intro: 'Progressive build from single-node storage to self-healing distributed quorums:',
    steps: [
      {
        stepNumber: 1,
        title: 'Leaderless Quorum Replication & Gossip Membership',
        intro: 'Any node can act as Coordinator for any client request—avoiding single-leader bottlenecks.',
        bullets: [
          { title: 'Gossip Failure Detection', detail: 'Every second, each node exchanges heartbeat tables with 2–3 random peers to detect dead nodes in O(log N) rounds.' },
          { title: 'Rack-Aware Preference List', detail: 'The N=3 replicas for a key range are always placed across 3 distinct racks/AZs.' },
        ],
        diagramId: 'kv-fig1-overview',
        figureNumber: 'Fig. 3',
        figureTitle: 'Leaderless Coordinator Quorum Flow',
        figureCaption: 'No single master bottleneck: any node coordinates N=3 parallel writes and waits for W=2 acks.',
        walkthroughSteps: ['Client connects to any node as coordinator.', 'Coordinator routes key via local Gossip ring to N=3 owners.', 'Waits for W=2 acks (or R=2 responses on read).'],
        transitionLine: 'Let us explore quorum tuning, LSM internals, and anti-entropy repair.',
      },
    ],
  },
  section4: {
    intro: 'Interactive quorum math and storage engine deep dives:',
    deepDives: [
      {
        id: 'kv-quorum-dive',
        number: '01',
        title: 'Tunable Quorums (N, W, R) & Conflict Resolution',
        coreQuestion: 'How do N, W, and R trade latency, availability, and consistency?',
        keyTakeaway: 'Whenever W + R > N, every read overlaps at least one up-to-date replica; use Vector Clocks (or HLC) when concurrent writes collide.',
        paragraphs: [
          'By adjusting W and R per operation, one storage cluster serves both strict financial balances (W=2, R=2 on N=3) and ultra-fast analytics counters (W=1, R=1). Note that W+R>N guarantees overlap in the absence of sloppy quorums—not linearizability during concurrent writes, because two clients writing simultaneously can leave different values on two subsets.',
          'To handle concurrent writes without silent data loss from wall-clock skew (Last-Write-Wins), attach Vector Clocks [(nodeA, 2), (nodeB, 1)] so causally older versions are overwritten automatically while true concurrent siblings are returned to the client to merge (e.g., unioning shopping cart items).',
        ],
        simulatorId: 'kv-quorum',
      },
      {
        id: 'kv-repair',
        number: '02',
        title: 'Healing Failures: Hinted Handoff, Read Repair & Merkle Trees',
        coreQuestion: 'How does a node that was offline for 4 hours catch up without transferring 4 TB over the network?',
        keyTakeaway: 'Use Hinted Handoff for brief blips, Read Repair on hot keys, and Merkle Trees for fast O(log N) full-range reconciliation.',
        paragraphs: [
          'Brief blip (Hinted Handoff): If Replica 3 is temporarily unreachable during a write, the coordinator stores a temporary "hint" on a healthy peer and replays the write as soon as Replica 3 recovers.',
          'Hot keys (Read Repair): When the coordinator queries R=2 (or all N=3 asynchronously) and notices Replica 2 returned an older version, it immediately pushes the newer version back to Replica 2.',
          'Prolonged outage (Merkle Trees): Each node maintains a Merkle tree (binary tree of hashes) over its key range. Two replicas exchange root hashes; if identical, zero data moves! If different, they walk only the differing branches down to the exact mismatched key buckets.',
        ],
      },
    ],
  },
  section5: {
    intro: 'Complete Dynamo/Cassandra-class key-value engine:',
    diagramId: 'kv-fig1-overview',
    figureTitle: 'Final Distributed Key-Value Architecture',
    figureCaption: 'Gossip peer ring + Quorum Coordinator + LSM storage engine (WAL, MemTable, Bloom filters, SSTables) + Merkle anti-entropy.',
    stackLayers: [
      { layer: 'Membership', component: 'Gossip + Phi Accrual Detector', responsibility: 'Decentralized ring topology & failure detection.', failureModeHandling: 'No single master SPOF.' },
      { layer: 'Replication', component: 'Leaderless Quorum (N, W, R)', responsibility: 'Parallel N writes, tunable W/R acks, Vector Clocks.', failureModeHandling: 'Hinted handoff + Read repair.' },
      { layer: 'Storage Engine', component: 'LSM-Tree (WAL + MemTable + SSTable)', responsibility: 'Sequential writes, Bloom-filtered reads, compaction.', failureModeHandling: 'WAL replays uncommitted MemTable after power loss.' },
      { layer: 'Anti-Entropy', component: 'Merkle Tree Sync', responsibility: 'Detects and repairs cold key divergence.', failureModeHandling: 'Transfers only mismatched leaves.' },
    ],
    finalChecklist: [
      'Consistent hashing across racks/AZs with N=3 replicas',
      'W + R > N for read-your-writes quorum overlap',
      'LSM-Tree + Bloom filters + Tombstones for fast sequential storage',
      'Hinted handoff + Read repair + Merkle trees for self-healing',
    ],
  },
  section6: {
    intro: 'Grading criteria by engineering seniority:',
    levels: [
      { level: 'Mid-Level', roleTag: 'L4', focus: 'Partitioning & Replication', mustCover: ['Consistent hashing', 'Basic N/W/R quorum rule', 'B-tree vs LSM intuition'], differentiator: 'Explains W+R>N clearly.' },
      { level: 'Senior', roleTag: 'L5', focus: 'Storage Internals & Repair', mustCover: ['WAL + MemTable + SSTable + Bloom filter read path', 'Tombstones for deletes', 'Hinted handoff & Read repair'], differentiator: 'Explains why tombstones exist and how Bloom filters cut disk I/O.' },
      { level: 'Staff', roleTag: 'L6+', focus: 'Consistency Subtlety', mustCover: ['Sloppy quorum vs strict quorum trade-off', 'Vector clock sibling explosion vs LWW clock drift', 'Merkle tree anti-entropy & compaction write amplification'], differentiator: 'Distinguishes quorum overlap from true linearizability.' },
    ],
  },
  section7: {
    intro: 'High-value follow-up probes:',
    followUps: [
      {
        question: 'Why do deletes need Tombstones instead of just removing the key from MemTable?',
        whyAsked: 'Checks deep understanding of immutable SSTables and distributed replication.',
        answer:
          'First, old values still live inside immutable SSTable files on disk—you cannot erase inside them without rewriting files, so a tombstone masks older versions until compaction runs. Second, in a distributed cluster, if Node C was offline during the delete, without a tombstone Node C would treat its old copy as valid and resurrect the deleted key during Read Repair!',
        keyTradeOff: 'Tombstones consume temporary disk/scan overhead until gc_grace_seconds compaction purges them.',
      },
    ],
  },
  section8: {
    intro: 'How to pace the discussion:',
    timePlan: [
      { window: '00–08 min', phase: 'Scope & CAP', whatToSay: 'Clarify AP vs CP needs, point lookups, and N/W/R tunability.' },
      { window: '08–22 min', phase: 'Cluster & Quorums', whatToSay: 'Consistent hashing ring, leaderless coordinator, W+R>N math.' },
      { window: '22–45 min', phase: 'LSM & Self-Healing', whatToSay: 'WAL+MemTable+SSTable+Bloom filter, tombstones, vector clocks, Merkle trees.' },
    ],
    whiteboardChecklist: [
      { index: '01', text: 'Gossip ring + rack-aware N=3 replication' },
      { index: '02', text: 'W + R > N overlap; Vector Clocks for concurrent conflict resolution' },
      { index: '03', text: 'LSM write: WAL -> MemTable -> SSTables + Compaction + Bloom filter' },
      { index: '04', text: 'Repair: Hinted Handoff + Read Repair + Merkle Trees' },
    ],
  },
  section9: {
    intro: 'Check your mastery of distributed storage:',
    questions: [
      {
        id: 'kvq-1',
        prompt: 'With N=5 replicas and W=2 write acknowledgements, what is the minimum R needed to guarantee every read sees the latest write?',
        options: [
          { label: 'A', text: 'R = 2' },
          { label: 'B', text: 'R = 3' },
          { label: 'C', text: 'R = 4 (since 2 + 4 = 6 > 5)' },
          { label: 'D', text: 'R = 5' },
        ],
        correctIndex: 2,
        explanation: 'W + R must be strictly greater than N (2 + 4 > 5), guaranteeing at least 1 overlapping replica.',
      },
      {
        id: 'kvq-2',
        prompt: 'What problem does a Bloom filter solve inside an LSM-Tree storage node?',
        options: [
          { label: 'A', text: 'It compresses WAL logs by 10x' },
          { label: 'B', text: 'It lets a read skip SSTable files on disk that definitely do NOT contain the requested key' },
          { label: 'C', text: 'It synchronizes clocks across brokers' },
          { label: 'D', text: 'It replaces the need for consistent hashing' },
        ],
        correctIndex: 1,
        explanation: 'Without Bloom filters, reading a missing key would require binary-searching every SSTable level on disk.',
      },
    ],
  },
  conceptsUsed: ['Quorum (W+R>N)', 'LSM-Trees & Bloom Filters', 'Vector Clocks', 'Merkle Trees'],
};
