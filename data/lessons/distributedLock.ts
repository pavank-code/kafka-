import { Lesson } from '../types';

export const distributedLockLesson: Lesson = {
  id: 'distributed-lock',
  slug: 'design-a-distributed-lock',
  number: '05',
  title: 'Design a distributed lock',
  shortTitle: 'Distributed Lock (etcd / Raft)',
  subtitle:
    'Leases that expire safely, monotonic fencing tokens that stop GC-paused zombie clients, Raft consensus vs Redlock pitfalls, and Watch-based wakeups.',
  difficulty: 'Hard',
  readTime: '48 min read',
  levelRange: 'Senior → Staff',
  category: 'Infrastructure · Coordination & Consensus',
  heroDiagramId: 'lock-hero',
  heroCaption:
    'Lock Service (Raft Quorum) issues monotonic fencing token #33 to Client A. When Client A pauses for GC past lease expiry, Client B acquires token #34; Storage rejects Client A’s stale write (33 < 34).',
  glossary: [
    {
      term: 'Fencing Token',
      definition:
        'A strictly monotonically increasing integer returned every time a lock is acquired. Downstream storage checks token >= last_seen_token to reject paused zombie holders.',
    },
    {
      term: 'Lease (TTL)',
      definition:
        'A bounded time-to-live attached to a lock so that if a client crashes silently without unlocking, the lock automatically releases rather than deadlocking forever.',
    },
    {
      term: 'Stop-The-World GC Pause',
      definition:
        'A moment when a client JVM/runtime freezes completely for seconds; its lease can expire while paused, and upon waking it still thinks it holds the lock!',
    },
  ],
  thirtySecondAnswer:
    "I'd back the distributed lock service with a 3- or 5-node Raft consensus quorum (like etcd or ZooKeeper) rather than single-instance or Redlock caches, because correctness locks require linearizable agreement. Every Acquire returns both a TTL lease and a monotonically increasing fencing token; clients renew leases in the background, and downstream storage validates the fencing token on every write so a GC-paused zombie client can never corrupt data after its lease expires.",
  interviewRadar: {
    whatTheyProbe: [
      'Why a lock MUST have a lease/TTL (crash recovery) and why leases alone are NOT safe (GC pause)',
      'How monotonic fencing tokens close the split-brain zombie-client window at the storage layer',
      'Why Raft/Paxos linearizability beats Redis Redlock for correctness locks (clock jumps)',
      'Thundering herd wakeups on lock release (Watch/ephemeral sequence queue vs polling)',
    ],
    whereCandidatesSlip: [
      'Claiming a simple Redis SET NX PX guarantees mutual exclusion without fencing tokens',
      'Having waiting clients spin-poll every 10 ms instead of subscribing via Watch / sequential queues',
      'Ignoring what happens when a client suffers a 15-second GC pause right before writing to DB',
    ],
  },
  section1: {
    introQuestion: 'Why is a distributed lock so tricky to get right?',
    introParagraph:
      'On a single machine, a mutex protects memory reliably. Across a network of machines, processes crash silently, packets stall, and garbage collectors freeze threads mid-flight. A distributed lock must guarantee mutual exclusion even when clients freeze or die—like a hotel keycard that automatically deactivates at checkout AND prints an incrementing guest number so a former guest who slept in cannot overwrite the new guest’s room bill.',
    contextParagraph:
      'We design a consensus-backed distributed lock service used for leader election, cron deduplication, and critical inventory reservations.',
    whatYouWillLearn: [
      'Why efficiency locks (avoiding duplicate work) differ from correctness locks (preventing data corruption)',
      'How Raft consensus prevents split-brain lock ownership across network partitions',
      'How monotonic fencing tokens stop a paused zombie client at the storage boundary',
      'How Watch APIs eliminate thundering-herd polling when contended locks release',
    ],
    overviewDiagramId: 'lock-fig1-overview',
    overviewFigureTitle: 'Consensus Lock + Fencing Token Architecture',
    overviewCaption:
      'Client acquires lease + token=33 from 5-node Raft Quorum (1); writes to Storage with token=33 (2). If Client A freezes and B wins token=34, Storage rejects stale token=33 (3).',
    overviewWalkthrough: 'Notice that mutual exclusion is only complete when the Storage Server itself enforces fencing tokens.',
    frIntro: 'Core lock operations:',
    functionalReqs: [
      { title: 'FR 1 · Acquire(resource, ttl) -> (lease_id, fencing_token)', detail: 'Grant exclusive lease with monotonic token.' },
      { title: 'FR 2 · Renew(lease_id) & Release(lease_id)', detail: 'Extend active leases via heartbeats or release cleanly.' },
      { title: 'FR 3 · Watch(resource)', detail: 'Notify waiting clients immediately when a lock is released or expires.' },
    ],
    belowLineFR: ['High-throughput message queuing (locks should protect coarse control operations, not every 1 KB packet)'],
    clarifyingQuestions: ['Is this lock protecting correctness (financial state) or efficiency (avoiding duplicate cache rebuilds)?'],
    tryItPrompt: 'Client A holds a 10s lock, enters a 15s GC pause, wakes up, and writes to Postgres. How do you stop it?',
    tryItHint: 'Client A cannot know it was paused! Only Postgres checking a monotonic Fencing Token (33 < 34) can reject the stale write.',
    nfrIntro: 'Consistency over raw throughput:',
    nonFunctionalReqs: [
      { title: 'Linearizability (CP)', detail: 'Two clients must NEVER observe themselves holding the same active lease simultaneously.' },
      { title: 'Availability', detail: '3 or 5 quorum nodes across AZs survive 1–2 node crashes.' },
      { title: 'Latency', detail: 'p99 < 15 ms for acquire/renew inside a region.' },
    ],
    belowLineNFR: ['Million-QPS data-plane throughput (shard by lock key across independent Raft groups if needed)'],
    tensionTipTitle: 'Name Martin Kleppmann’s classic insight early',
    tensionTipBody:
      'Say upfront: "A lock service cannot enforce safety alone if clients can pause mid-flight. We need Raft for linearizable token generation AND fencing-token verification at the storage tier."',
    whiteboardPoints: [
      { index: '01', label: 'SAFETY', text: 'Raft 5-node Quorum (CP) + TTL Lease + Monotonic Fencing Token' },
      { index: '02', label: 'SCALE', text: 'Watch notifications (no polling storm) + Storage validates token >= max_token' },
    ],
  },
  section2: {
    planApproach: ['5-node Raft quorum storing key-lease pairs', 'Monotonic Raft log index as fencing token', 'Storage-side token guard + Watch queue'],
    coreEntitiesIntro: 'Compact state replicated inside Raft:',
    coreEntities: [
      { title: 'Lease', detail: '{ lease_id, owner_id, expire_tick, attached_keys[] }' },
      { title: 'LockRecord', detail: '{ lock_key, lease_id, fencing_token (64-bit Raft revision) }' },
    ],
    entityInsight: 'Using Raft’s commit log index (mod_revision) gives a strictly increasing fencing token for free with zero separate counter service!',
    entityDiagramId: 'lock-fig1-overview',
    entityFigureTitle: 'Lock Record & Fencing Token Flow',
    entityCaption: 'Raft log index naturally provides strictly monotonic fencing tokens across leader failovers.',
    apiTitle: 'gRPC Lock & Watch API',
    apiIntro: 'Clean lease-based primitives:',
    apiCode: `Acquire(key="billing-leader", ttl_ms=10000)
  -> { acquired: true, lease_id: "L-91", fencing_token: 34 }

KeepAliveStream(lease_id="L-91")  // bidirectional gRPC heartbeat
Release(lease_id="L-91") -> OK
Watch(key="billing-leader") -> stream<LockReleasedEvent>`,
    apiChoices: 'Attaching locks to a renewable Lease means one KeepAlive stream keeps all locks held by a worker alive efficiently.',
    securityWatchOut: 'Verify owner_id / lease_id ownership inside Release() and Renew() so a buggy third client cannot accidentally unlock someone else’s resource.',
    whiteboardPoints: [
      { index: '01', text: 'Acquire -> Raft commit -> returns (lease_id, fencing_token=raft_index)' },
      { index: '02', text: 'gRPC Watch stream wakes next waiter without thundering herd' },
    ],
    boeIntro: 'Control-plane sizing:',
    boeBullets: [
      { title: 'Cluster', detail: '5 Raft nodes across 3 AZs (tolerates 2 simultaneous node crashes or 1 full AZ loss).' },
      { title: 'Throughput', detail: '10K–30K lock writes/sec per Raft group; shard keys across multiple Raft groups if higher needed.' },
    ],
    boeDiagramId: 'lock-fig1-overview',
    boeFigureTitle: '5-Node Multi-AZ Quorum',
    boeCaption: '5 nodes across 3 AZs tolerate 2 failures cleanly—unlike 3 nodes where 1 maintenance + 1 crash loses quorum.',
    boeInsight: 'Locks stay tiny in memory (megabytes), so Raft disk fsync latency governs write QPS.',
  },
  section3: {
    intro: 'Walk through linearizable lock acquisition and storage fencing:',
    steps: [
      {
        stepNumber: 1,
        title: 'Acquire via Raft Majority & Enforce Fencing at Storage',
        intro: 'Leader appends lock acquisition to Raft log; once majority (3/5) fsync, it returns the Raft index as the fencing token.',
        bullets: [
          { title: 'Quorum Write', detail: 'Prevents two split-brain leaders from both granting token #34.' },
          { title: 'Storage Check', detail: 'Storage checks IF incoming_token >= stored_token before mutating state.' },
        ],
        diagramId: 'lock-fig1-overview',
        figureNumber: 'Fig. 2',
        figureTitle: 'End-to-End Fencing Token Verification',
        figureCaption: 'Even if Client A wakes from a 15s pause, Storage refuses token 33 because it already saw token 34.',
        walkthroughSteps: ['Client A gets token 33.', 'Client A pauses > TTL; lease expires; Client B gets token 34 and writes to Storage.', 'Client A wakes up and sends token 33 -> Storage rejects!'],
        transitionLine: 'Simulate this exact GC-pause race interactively in the Deep Dive below.',
      },
    ],
  },
  section4: {
    intro: 'Interactive timeline simulation and consensus comparisons:',
    deepDives: [
      {
        id: 'lock-fencing-sim',
        number: '01',
        title: 'Interactive Simulation: The GC-Pause Zombie Client & Fencing Tokens',
        coreQuestion: 'Why is a TTL lease without fencing tokens broken for correctness?',
        keyTakeaway: 'A client cannot tell time reliably across GC pauses or OS scheduling stalls—only a monotonic fencing token checked by storage closes the gap.',
        paragraphs: [
          'Step through the timeline below to watch Client A acquire a lock, freeze in a Stop-The-World GC pause while its lease expires, allow Client B to acquire the next lease, and get cleanly blocked when Client A wakes up and tries to corrupt storage.',
        ],
        simulatorId: 'lock-fencing',
      },
      {
        id: 'lock-raft-vs-redlock',
        number: '02',
        title: 'Raft/etcd vs Redis Redlock & Thundering Herd Avoidance',
        coreQuestion: 'When is single-Redis SET NX okay, and why does Redlock fail under clock jumps?',
        keyTakeaway: 'Use Redis SET NX only for best-effort efficiency locks; use Raft (etcd/ZooKeeper) + fencing tokens whenever data correctness is at stake.',
        paragraphs: [
          'Redlock tries to acquire locks across 5 independent non-replicated Redis nodes using wall-clock TTLs. If one node’s clock jumps forward or a client pauses after majority acquisition, safety breaks—and Redis provides no monotonic fencing token synced across nodes.',
          'Also beware of thundering herds when 500 workers wait on 1 popular lock: instead of polling every 10 ms, assign sequential ephemeral nodes (ZooKeeper recipe) where worker N+1 watches ONLY worker N, waking exactly one successor per unlock.',
        ],
      },
    ],
  },
  section5: {
    intro: 'Complete consensus-backed lock architecture:',
    diagramId: 'lock-fig1-overview',
    figureTitle: 'Final Distributed Lock Stack',
    figureCaption: 'gRPC client with KeepAlive + 5-node Raft quorum + Watch waiters + Storage-enforced fencing tokens.',
    stackLayers: [
      { layer: 'Client SDK', component: 'Lease KeepAlive + Watch', responsibility: 'Renews leases async; sleeps on Watch until notified.', failureModeHandling: 'Aborts local critical section if KeepAlive fails before TTL.' },
      { layer: 'Consensus', component: '5-Node Raft Quorum (etcd)', responsibility: 'Linearizable lock state + monotonic fencing tokens.', failureModeHandling: 'Survives 2 node crashes; rejects stale-leader reads via ReadIndex.' },
      { layer: 'Resource Tier', component: 'Storage / DB Engine', responsibility: 'Stores last_fencing_token and rejects older tokens.', failureModeHandling: 'Last line of defense against paused zombie clients.' },
    ],
    finalChecklist: [
      '5-node Raft quorum across 3 AZs for linearizable mutual exclusion',
      'TTL leases prevent deadlocks on silent client crashes',
      'Monotonic fencing tokens enforced by the downstream storage layer',
      'Sequential Watch notifications prevent thundering-herd polling',
    ],
  },
  section6: {
    intro: 'What interviewers look for:',
    levels: [
      { level: 'Mid-Level', roleTag: 'L4', focus: 'Leases & Deadlocks', mustCover: ['Why TTL leases are needed', 'Basic leader/quorum idea'], differentiator: 'Recognizes silent client crash deadlock.' },
      { level: 'Senior', roleTag: 'L5', focus: 'Fencing Tokens & Watch', mustCover: ['GC pause race condition', 'Fencing token validation at DB', 'Watch vs polling'], differentiator: 'Draws the Client A pause -> Client B acquire -> Storage reject timeline cleanly.' },
      { level: 'Staff', roleTag: 'L6+', focus: 'Consensus Internals', mustCover: ['Raft ReadIndex / leader leases for stale reads', 'Redlock critique (asynchronous model + clock jumps)', 'Multi-Raft sharding for scale'], differentiator: 'Separates efficiency locks from correctness locks effortlessly.' },
    ],
  },
  section7: {
    intro: 'Key follow-ups:',
    followUps: [
      {
        question: 'What if the downstream legacy database cannot be modified to check fencing tokens?',
        whyAsked: 'Real-world brownfield engineering constraint.',
        answer:
          'Put a thin fencing proxy/sidecar or transactional conditional-update wrapper (WHERE lock_version < :token) in front of the DB, or pair the lock with idempotent operations + short conservative lease windows where clients check remaining lease margin before issuing side effects.',
        keyTradeOff: 'Without storage-side token checking, you rely on bounded timing assumptions (synchrony) rather than pure asynchronous safety.',
      },
    ],
  },
  section8: {
    intro: '45-minute narrative arc:',
    timePlan: [
      { window: '00–08 min', phase: 'Correctness vs Efficiency', whatToSay: 'Clarify CP requirements and why simple cache locks fall short for correctness.' },
      { window: '08–25 min', phase: 'Raft + Leases + Fencing', whatToSay: '5-node Raft quorum, lease TTLs, monotonic fencing tokens checked at storage.' },
      { window: '25–45 min', phase: 'Deep Dives', whatToSay: 'GC pause zombie walkthrough, Redlock flaws, sequential Watch queues, multi-Raft sharding.' },
    ],
    whiteboardChecklist: [
      { index: '01', text: '5-node Raft quorum (CP) -> linearizable Acquire/Release' },
      { index: '02', text: 'TTL Lease -> recovers from silent client crashes' },
      { index: '03', text: 'Fencing Token (Raft index) -> stops GC-paused zombie writes at DB' },
      { index: '04', text: 'Watch / sequential queue -> zero polling storm on unlock' },
    ],
  },
  section9: {
    intro: 'Test your grasp of lock safety:',
    questions: [
      {
        id: 'dlq-1',
        prompt: 'Why is a renewable TTL lease ALONE insufficient to prevent two clients from writing to a file simultaneously?',
        options: [
          { label: 'A', text: 'Because Raft loses quorum every 10 seconds' },
          { label: 'B', text: 'Because Client A can suffer a Stop-The-World GC pause past its TTL, wake up unaware, and still issue a write after Client B acquired the lock' },
          { label: 'C', text: 'Because TCP packets always duplicate locks' },
          { label: 'D', text: 'Because TTLs cannot be stored in memory' },
        ],
        correctIndex: 1,
        explanation: 'Client A cannot detect its own pause before sending its write; only a fencing token verified by the storage tier stops the stale write.',
      },
    ],
  },
  conceptsUsed: ['Raft Consensus', 'Fencing Tokens', 'TTL Leases', 'Watch Notifications'],
};
