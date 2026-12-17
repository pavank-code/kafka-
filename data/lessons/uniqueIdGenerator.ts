import { Lesson } from '../types';

export const uniqueIdGeneratorLesson: Lesson = {
  id: 'unique-id-generator',
  slug: 'design-a-unique-id-generator',
  number: '06',
  title: 'Design a unique ID generator',
  shortTitle: 'Unique ID Generator (Snowflake)',
  subtitle:
    '64-bit time-sortable bit packing (41-bit timestamp, 10-bit worker, 12-bit sequence), zero-coordination throughput, and surviving NTP clock backwards jumps.',
  difficulty: 'Easy',
  readTime: '38 min read',
  levelRange: 'Beginner → Senior',
  category: 'Infrastructure · Core Primitives',
  heroDiagramId: 'id-hero',
  heroCaption:
    '64-bit Snowflake ID layout: 1 sign bit (0) | 41 bits ms timestamp (~69 years) | 5 bits datacenter | 5 bits worker | 12 bits sequence (4,096 IDs/ms per machine).',
  glossary: [
    {
      term: 'Snowflake ID',
      definition:
        'A 64-bit unsigned-positive integer encoding timestamp + machine identity + per-millisecond counter so any node generates globally unique, roughly time-sorted IDs locally with zero network round-trips.',
    },
    {
      term: 'Clock Drift / NTP Step',
      definition:
        'When Network Time Protocol adjusts a server clock backwards by a few milliseconds, risking duplicate timestamp+sequence combinations unless explicitly guarded.',
    },
  ],
  thirtySecondAnswer:
    "I'd use a 64-bit Snowflake bit-layout generated locally on stateless ID worker nodes with zero runtime coordination: 1 unused sign bit, 41 bits of millisecond timestamp (~69 years from custom epoch), 10 bits for datacenter + machine ID (1,024 workers), and 12 bits for per-millisecond sequence (4,096 IDs/ms/worker = >4M IDs/sec per node). Worker IDs are leased once at startup from ZooKeeper/etcd, and small NTP backwards clock jumps are handled by waiting out the drift or keeping a logical monotonic clock.",
  interviewRadar: {
    whatTheyProbe: [
      'Why UUIDv4 (128-bit random) hurts B-tree database index performance compared to 64-bit time-ordered IDs',
      'Exact bit math for 69 years of milliseconds (2^41 ms) and 4,096 IDs/ms (2^12)',
      'How workers get unique machine IDs without manual config errors',
      'What happens when NTP jumps the system clock backwards (duplicate ID bug!)',
    ],
    whereCandidatesSlip: [
      'Proposing a central SQL AUTO_INCREMENT database (single point of failure and cross-AZ bottleneck)',
      'Using UUIDv4 when the interviewer specified 64-bit numeric, sortable primary keys',
      'Forgetting NTP backwards clock jumps completely',
    ],
  },
  section1: {
    introQuestion: 'Why not just use UUIDv4 or SQL AUTO_INCREMENT?',
    introParagraph:
      'A central database AUTO_INCREMENT works until you shard across 100 databases or cross availability zones. Meanwhile, random 128-bit UUIDv4 strings double index size and scatter B-tree inserts randomly across disk pages, ruining cache locality. A Snowflake-style generator embeds time at the top bits of a compact 64-bit integer so every machine generates sorted, globally unique numbers completely offline at millions per second.',
    contextParagraph:
      'We design a distributed 64-bit ID generator capable of 100,000+ IDs/sec with <1 ms latency and rough chronological ordering.',
    whatYouWillLearn: [
      'Compare UUIDv4, Ticket Servers (Flickr), DB Sequences, and Snowflake bit packing',
      'Derive every bit width (41 + 5 + 5 + 12 = 63 usable bits) from requirements',
      'Handle sequence overflow (>4,096 IDs in 1 ms) and NTP backwards clock jumps safely',
    ],
    overviewDiagramId: 'id-fig1-overview',
    overviewFigureTitle: 'Zero-Coordination Snowflake Worker Fleet',
    overviewCaption:
      'At startup, Worker leases unique 10-bit ID from etcd (1). At runtime, it packs local clock + sequence into 64-bit IDs in nanoseconds with zero network calls (2).',
    overviewWalkthrough: 'Control plane runs once on boot; runtime generation is 100% local in CPU memory.',
    frIntro: 'Requirements:',
    functionalReqs: [
      { title: 'FR 1 · Globally unique 64-bit integers', detail: 'Fits cleanly inside SQL BIGINT and 64-bit signed ints.' },
      { title: 'FR 2 · Roughly time-sortable', detail: 'IDs generated later have numerically larger values for B-tree locality and cursor pagination.' },
    ],
    belowLineFR: ['Strict gapless monotonic numbering (1, 2, 3 without skips is impossible at scale without a single bottleneck)'],
    clarifyingQuestions: ['Are gaps in IDs acceptable?', 'Does strict ordering matter across two different machines within the same millisecond?'],
    tryItPrompt: 'How many years does a 41-bit millisecond timestamp last before overflowing?',
    tryItHint: '2^41 = 2.199 × 10^12 ms ÷ (1000 × 86400 × 365.25) ≈ 69.7 years from your custom epoch.',
    nfrIntro: 'Performance targets:',
    nonFunctionalReqs: [
      { title: 'Throughput', detail: '100K+ IDs/sec globally (a single Snowflake node produces up to 4.096M IDs/sec).' },
      { title: 'Latency & Availability', detail: 'Sub-millisecond local generation; zero SPOF.' },
    ],
    belowLineNFR: ['Cryptographic unpredictability (Snowflake timestamps leak approximate creation time; use UUIDv4 or hash/encrypt for unguessable tokens)'],
    tensionTipTitle: 'Name the security caveat',
    tensionTipBody:
      'Never use Snowflake IDs for public password-reset tokens or secret invite URLs—the timestamp and sequence make them predictable! Keep them for internal entity IDs.',
    whiteboardPoints: [
      { index: '01', label: 'LAYOUT', text: '1 sign(0) | 41 ms ts (69y) | 5 dc | 5 worker (1024 nodes) | 12 seq (4096/ms)' },
      { index: '02', label: 'EDGE', text: 'Wait next ms on seq overflow; guard against NTP backwards clock steps' },
    ],
  },
  section2: {
    planApproach: ['Custom epoch starting Jan 1, 2024', 'Boot-time worker ID registration via etcd', 'Local atomic CAS/mutex bit-packing'],
    coreEntitiesIntro: 'Only one 64-bit output structure:',
    coreEntities: [
      { title: '41-bit Timestamp', detail: 'Milliseconds elapsed since custom epoch (e.g., 2024-01-01T00:00:00Z).' },
      { title: '10-bit Machine ID', detail: '5-bit Datacenter (32 DCs) + 5-bit Worker (32 workers/DC) = 1,024 nodes.' },
      { title: '12-bit Sequence', detail: '0..4,095 counter reset to 0 whenever the millisecond advances.' },
    ],
    entityInsight: 'Putting timestamp in the most significant bits guarantees numeric sorting matches chronological order.',
    entityDiagramId: 'id-fig1-overview',
    entityFigureTitle: '64-Bit Bitfield Anatomy',
    entityCaption: 'Bitwise shifts pack four fields into a single 64-bit BIGINT with zero string overhead.',
    apiTitle: 'ID Generation Endpoint / Library',
    apiIntro: 'Embedded in-process library or lightweight gRPC service:',
    apiCode: `NextId() -> int64 // e.g. 263849012839481344`,
    apiChoices: 'Running as a sidecar or library inside app servers eliminates network latency entirely.',
    securityWatchOut: 'In JavaScript browsers, Number.MAX_SAFE_INTEGER is 2^53 - 1. Always serialize 64-bit Snowflake IDs as strings in JSON APIs!',
    whiteboardPoints: [
      { index: '01', text: 'Serialize 64-bit IDs as JSON strings for JS clients (> 2^53 precision limit)' },
      { index: '02', text: 'Wait-for-next-ms when sequence hits 4,095 within 1 ms' },
    ],
    boeIntro: 'Bit capacities:',
    boeBullets: [
      { title: 'Per-worker peak', detail: '4,096 IDs/ms × 1,000 ms = 4,096,000 IDs/sec per single node.' },
      { title: 'Lifespan', detail: '2^41 ms ≈ 69.7 years from custom epoch.' },
    ],
    boeDiagramId: 'id-fig1-overview',
    boeFigureTitle: 'Bit Budget Breakdown',
    boeCaption: '41 + 10 + 12 + 1 = 64 bits exact.',
    boeInsight: 'You can trade bits depending on workload—e.g., 12 bits worker + 10 bits sequence if you have more servers and lower per-node QPS.',
  },
  section3: {
    intro: 'Single-step clean generation path:',
    steps: [
      {
        stepNumber: 1,
        title: 'Local Bit-Packing & Clock-Skew Guard',
        intro: 'Acquire machine ID once at startup, then generate IDs locally with an atomic timestamp+sequence guard.',
        bullets: [
          { title: 'Sequence Overflow', detail: 'If sequence reaches 4,095 inside the same millisecond, spin-wait until clock ticks +1 ms.' },
          { title: 'Clock Backwards Jump', detail: 'If current_ms < last_ms by ≤5 ms, wait; if larger, borrow backup worker bit or fail healthcheck.' },
        ],
        diagramId: 'id-fig1-overview',
        figureNumber: 'Fig. 2',
        figureTitle: 'Interactive 64-Bit Packing Pipeline',
        figureCaption: 'Worker verifies current_ms >= last_ms before shifting bits.',
        walkthroughSteps: ['Read monotonic/wall timestamp.', 'Increment sequence or reset on new ms.', 'Shift & OR into 64-bit integer.'],
        transitionLine: 'Explore the live bit-packer simulator below.',
      },
    ],
  },
  section4: {
    intro: 'Interactive 64-bit inspector and clock-skew deep dive:',
    deepDives: [
      {
        id: 'snowflake-sim-dive',
        number: '01',
        title: 'Interactive 64-Bit Snowflake Bit Inspector',
        coreQuestion: 'How do timestamp, datacenter, worker, and sequence bits pack into one 64-bit integer?',
        keyTakeaway: 'Shifting timestamp left by 22 bits keeps all IDs chronologically sortable while packing 1,024 nodes × 4,096 IDs/ms.',
        paragraphs: [
          'Adjust Datacenter ID, Worker ID, and Sequence below to watch the exact 64-bit binary layout and decimal BIGINT update live.',
        ],
        simulatorId: 'snowflake-bits',
      },
      {
        id: 'snowflake-ntp',
        number: '02',
        title: 'Surviving NTP Clock Backwards Jumps',
        coreQuestion: 'What happens if NTP steps the server clock backwards by 20 ms right after generating 1,000 IDs?',
        keyTakeaway: 'Track last_timestamp per worker; pause briefly for tiny skews (<5 ms), use logical sequence borrowing, or step out of rotation on severe drift.',
        paragraphs: [
          'Because wall clocks are not strictly monotonic, an NTP adjustment backwards could re-issue the exact same timestamp and sequence, creating duplicate primary keys! Guard every call by comparing now_ms against last_ms: for tiny 1–5 ms drift, sleep until last_ms passes; for larger jumps, refuse traffic and alert ops—or use monotonic clock + periodic sync (like Google TrueTime / AWS Time Sync).',
        ],
      },
    ],
  },
  section5: {
    intro: 'End-to-end ID generation summary:',
    diagramId: 'id-fig1-overview',
    figureTitle: 'Final Snowflake Architecture',
    figureCaption: 'etcd startup worker lease + local thread-safe bit packer + NTP drift guard.',
    stackLayers: [
      { layer: 'Boot Control', component: 'etcd / ZooKeeper', responsibility: 'Assigns collision-free 10-bit worker IDs.', failureModeHandling: 'Prevents manual config collisions.' },
      { layer: 'Generator', component: 'In-Process / Sidecar Snowflake', responsibility: 'Packs 64-bit IDs at 4M/s with CAS/lock.', failureModeHandling: 'Sleeps on sequence overflow or small NTP backwards step.' },
    ],
    finalChecklist: [
      '41-bit ms timestamp + 10-bit machine + 12-bit sequence',
      'Serialize as string in JSON to avoid JS 53-bit precision loss',
      'Guard against NTP clock backwards jumps',
    ],
  },
  section6: {
    intro: 'Expectations by level:',
    levels: [
      { level: 'Mid-Level', roleTag: 'L4', focus: 'Bit Layout & DB Indexes', mustCover: ['Why Snowflake beats UUIDv4 in B-trees', '64-bit field breakdown'], differentiator: 'Computes 69-year lifespan accurately.' },
      { level: 'Senior', roleTag: 'L5', focus: 'Edge Cases', mustCover: ['Sequence overflow wait', 'NTP clock skew handling', 'JS 53-bit JSON string quirk'], differentiator: 'Addresses worker ID assignment and clock safety cleanly.' },
      { level: 'Staff', roleTag: 'L6+', focus: 'Alternatives & Security', mustCover: ['UUIDv7 vs Snowflake vs Sonyflake', 'Predictability security risks', 'Multi-region clock bounds'], differentiator: 'Knows when UUIDv7 or DB-backed HiLo is simpler operationally.' },
    ],
  },
  section7: {
    intro: 'Follow-ups:',
    followUps: [
      {
        question: 'Why does UUIDv4 degrade MySQL/InnoDB insert throughput at 100M+ rows?',
        whyAsked: 'Tests storage-engine internals.',
        answer:
          'InnoDB clusters table rows by primary key in a B+Tree. Random UUIDv4 inserts jump unpredictably to random leaf pages across disk, causing constant cache misses, page splits, and write amplification. Time-ordered 64-bit IDs append cleanly to the rightmost B+Tree leaf page in RAM.',
        keyTradeOff: 'Snowflake trades cryptographic unguessability for B+Tree sequential append locality.',
      },
    ],
  },
  section8: {
    intro: 'Quick 30-minute walkthrough:',
    timePlan: [
      { window: '00–10 min', phase: 'Compare Options', whatToSay: 'DB auto-inc vs UUIDv4 vs Snowflake 64-bit sorted integers.' },
      { window: '10–25 min', phase: 'Bit Math & Failure', whatToSay: '1+41+10+12 bit math, sequence overflow, NTP backwards jump guard, JSON string serialization.' },
    ],
    whiteboardChecklist: [
      { index: '01', text: '1 sign | 41 ms ts (~69 yrs) | 10 machine (1024) | 12 seq (4096/ms)' },
      { index: '02', text: 'Appends to rightmost B+Tree page (unlike random UUIDv4)' },
      { index: '03', text: 'Handle NTP backwards clock jumps + JSON string serialization' },
    ],
  },
  section9: {
    intro: 'Quick check:',
    questions: [
      {
        id: 'idq-1',
        prompt: 'Why should REST APIs return 64-bit Snowflake IDs as JSON strings rather than raw JSON numbers?',
        options: [
          { label: 'A', text: 'JSON does not support integers' },
          { label: 'B', text: 'JavaScript numbers are IEEE-754 floats accurate only up to 2^53 - 1, silently corrupting 64-bit IDs' },
          { label: 'C', text: 'Strings sort faster in PostgreSQL' },
          { label: 'D', text: 'It hides the timestamp completely' },
        ],
        correctIndex: 1,
        explanation: 'Snowflake IDs routinely exceed 2^53 (~9 × 10^15), causing JavaScript clients to silently round the lowest digits if parsed as numbers.',
      },
    ],
  },
  conceptsUsed: ['Bit Packing', 'B+Tree Locality', 'NTP Clock Skew', 'Zero-Coordination Scale'],
};
