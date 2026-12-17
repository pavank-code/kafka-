import { Lesson } from '../types';

export const kafkaLesson: Lesson = {
  id: 'kafka',
  slug: 'design-a-distributed-message-queue',
  number: '01',
  title: 'Design a distributed message queue (Kafka)',
  shortTitle: 'Distributed Message Queue (Kafka)',
  subtitle:
    'Append-only logs, ISR replication, high watermarks, consumer groups, zero-copy reads, and idempotent delivery — unlocked from first principles to staff-level trade-offs.',
  difficulty: 'Hard',
  readTime: '62 min read',
  levelRange: 'Intermediate → Staff',
  category: 'Infrastructure · Messaging & Streams',
  heroDiagramId: 'kafka-hero',
  heroCaption:
    'Three partition logs (P0, P1, P2) run as rails of numbered message blocks. Producer appends to the tail; Group A (offset 9802) and Group B (offset 9800) read independently without deleting records.',
  glossary: [
    {
      term: 'Append-Only Log',
      definition:
        'A sequential data structure on disk where new records are only added to the end. Because disk heads never jump around for random writes, sequential writes rival RAM speeds.',
    },
    {
      term: 'ISR (In-Sync Replicas)',
      definition:
        'The subset of partition replicas (the leader plus followers) that are fully caught up within replica.lag.time.max.ms. Only ISR members are eligible to become leader.',
    },
    {
      term: 'High Watermark (HW)',
      definition:
        'The highest message offset replicated across every broker currently in the ISR. Consumers are only allowed to read up to the High Watermark so they never observe uncommitted data.',
    },
    {
      term: 'Consumer Group',
      definition:
        'A logical team of consumer instances sharing the work of reading a topic. Each partition is assigned to at most one consumer in the group at any moment.',
    },
    {
      term: 'Zero-Copy (sendfile)',
      definition:
        'An OS kernel syscall that transfers bytes directly from the page cache to the network socket buffer via DMA, avoiding wasteful copies into user-space application memory.',
    },
    {
      term: 'KRaft Quorum',
      definition:
        'Kafka Raft metadata mode: a small consensus quorum of controller nodes storing topic schemas, partition leaders, and ISR state in an internal replicated log, replacing ZooKeeper.',
    },
  ],
  thirtySecondAnswer:
    "I'd model the queue as an append-only log split into replicated partitions across 30 brokers in 3 availability zones. Producers hash a message key to route batches to a partition leader, which appends sequentially to the OS page cache and replicates to in-sync followers before acknowledging (acks=all, min.insync.replicas=2). Consumers pull in groups where each partition maps to one member, tracking their own offsets externally while segments stay retained for 7 days via object storage tiering for full replay.",
  interviewRadar: {
    whatTheyProbe: [
      'Why writing every message to disk is fast (sequential I/O, OS page cache, zero-copy sendfile)',
      'What happens to an acknowledged message when a broker crashes (ISR, acks=all, High Watermark)',
      'How consumer groups split work and what happens during a rebalance (Eager vs Cooperative)',
      'Which delivery guarantee you give (at-least-once) and how consumers survive duplicates',
      'How ordering works (per partition/key) and how you prevent hot partitions or slow-consumer stall',
    ],
    whereCandidatesSlip: [
      'Saying "the queue deletes a message once it is read" (confusing Kafka logs with traditional task queues)',
      'Promising "exactly-once delivery" globally without explaining idempotency boundaries',
      'Claiming strict global ordering across a multi-partition topic',
      'Proposing more consumer instances than partitions as a scaling plan (extra consumers sit idle)',
      'Having no answer for a poison message that crashes every consumer that touches it',
    ],
  },
  section1: {
    introQuestion: 'What is a distributed message queue?',
    introParagraph:
      "A message queue sits between the services that create work and the services that do it. You hand it a message and move on, and the service on the other side picks it up when it's ready. A distributed queue spreads messages over many machines, keeps several copies of each, and lets many readers share the load. Think of a courier company's sorting hub: parcels arrive from shops all day, get sorted into numbered bins by pin code, and each delivery van empties its own bins at its own pace. If one van breaks down, another van takes over its bins and resumes from the last parcel ticked off the clipboard.",
    contextParagraph:
      'For this problem, we design a Kafka-style distributed event bus powering a large e-commerce platform: orders, payments, inventory changes, and clickstream flow through it at 600K messages/sec normally and 2M messages/sec during peak flash sales. Interviewers love this question because it tests disks, replication, consensus, ordering, and failure semantics in one cohesive system.',
    whatYouWillLearn: [
      'Build the queue one requirement at a time: topics & partitions, publishing, consumer groups with offsets, and 7-day retention with replay',
      'Explain why an append-only log on disk beats an in-memory queue: page cache, sequential I/O, batching, compression, and zero-copy reads',
      'Protect acknowledged messages across broker or zone crashes using ISR replication, acks=all, min.insync.replicas=2, and the High Watermark',
      'Scale readers with consumer groups: 1:1 partition ownership, Group Coordinator heartbeats, and incremental cooperative rebalancing',
      'Deliver at-least-once safely with idempotent producers/consumers, tell the truth about exactly-once, and isolate poison pills in retry topics + DLQ',
      'Pick partition keys that preserve ordering without hot-spot skew, and isolate slow consumers via lag alerts, autoscaling, and quotas',
    ],
    overviewDiagramId: 'kafka-fig1-overview',
    overviewFigureTitle: 'Design a distributed message queue: one event through the log',
    overviewCaption:
      'Follow the numbered path: Order service batches by key (1), cached Metadata routes to the partition Leader (2), in-sync Followers copy before ack (3), independent consumer groups fetch at their own pace (4) and commit offsets (5), while failing messages are parked on the Dead Letter path (6).',
    overviewWalkthrough:
      'Notice the two dashed control paths off the hot data path: the KRaft controller quorum manages cluster topology, and closed disk segments tier asynchronously to object storage for 7-day replay.',
    frIntro:
      'Before drawing boxes, state why the queue exists in one breath: checkout must not block on email delivery, traffic spikes must not crush warehouse databases, and a 10-minute downstream outage must lose zero orders. Pin down four core functional requirements:',
    functionalReqs: [
      {
        title: 'FR 1 · Create replicated topics',
        detail:
          'Operators create named streams (e.g., orders.events) choosing partition count (64) and replication factor (3).',
      },
      {
        title: 'FR 2 · Keyed publish with durability ack',
        detail:
          'Producers publish messages—optionally with a routing key—and receive an acknowledgement once safely replicated.',
      },
      {
        title: 'FR 3 · Independent consumer groups & offsets',
        detail:
          'Consumers read as groups: a group splits partitions among members and tracks its offset; a second group reads the same stream independently.',
      },
      {
        title: 'FR 4 · Time-based retention & replay',
        detail:
          'Messages remain retained for 7 days whether read or not, letting teams rewind offsets to replay history after a bug or outage.',
      },
    ],
    belowLineFR: [
      'Content-based routing via RabbitMQ-style exchanges and wildcards (we route strictly by topic and partition key)',
      'Arbitrary per-message priority queues or delayed scheduling (handled via retry/delay topics instead)',
      'Stateful stream joins and windowed SQL aggregations (belongs to a stream processor like Flink reading from our log)',
    ],
    clarifyingQuestions: [
      'Is this a shared company event bus with replay, or an ephemeral single-team task queue?',
      'Do multiple independent teams need to consume the same event stream?',
      'Do we need strict global ordering across every event, or per-entity ordering (e.g., per orderId)?',
    ],
    tryItPrompt:
      'Before reading on: what non-functional numbers govern 2M messages/sec? Estimate publish latency, end-to-end delivery latency, durability guarantees, and ordering promises.',
    tryItHint:
      'Separate publish latency (<20 ms p99) from end-to-end consumer lag (<100 ms p99), and note how replication across 3 zones replaces expensive per-message fsync.',
    nfrIntro:
      'These constraints drive every hardware and protocol choice:',
    nonFunctionalReqs: [
      {
        title: 'Throughput',
        detail:
          '2M msg/s peak (~2 GB/s ingress at 1 KB/msg), 600K msg/s average; 3 consumer groups make egress ~3x ingress.',
      },
      {
        title: 'Low publish latency',
        detail:
          'Producer receives ack in p99 < 20 ms inside one region so checkout stays fast.',
      },
      {
        title: 'Fast end-to-end delivery',
        detail:
          'A caught-up consumer observes a published event in p99 < 100 ms.',
      },
      {
        title: 'Durability',
        detail:
          'Once acked, losing any single broker or an entire Availability Zone must lose zero messages.',
      },
      {
        title: 'Availability & Retention',
        detail:
          '99.99% write availability; 7 days default retention per topic regardless of read state.',
      },
      {
        title: 'Delivery & Ordering',
        detail:
          'At-least-once delivery by default; strict FIFO order guaranteed within a partition (same key).',
      },
    ],
    belowLineNFR: [
      'Global total ordering across all keys (physically impossible at 2 GB/s without a single-node bottleneck)',
      'Sub-millisecond ultra-low latency (belongs to shared-memory or in-memory pub/sub, not durable logs)',
    ],
    tensionTipTitle: 'Name the core NFR tension early',
    tensionTipBody:
      'Fast acks (<20 ms) conflict with naive disk durability (fsync on every write). Resolve it proactively: "I will ack once in-sync replicas in 3 separate AZs hold the batch in OS page cache memory—not after synchronous fsync on every disk. Three AZs losing power simultaneously is far rarer than a single disk failure."',
    whiteboardPoints: [
      {
        index: '01',
        label: 'FR',
        text: 'Create topic (partitions, RF) | Publish (key, ack) | Consumer groups (offsets) | 7d retention & replay',
      },
      {
        index: '02',
        label: 'NFR',
        text: '2M msg/s (~2 GB/s in), reads ~3x | ack p99 < 20ms | survives 1 broker / 1 AZ | at-least-once + per-key order',
      },
      {
        index: '03',
        label: 'OUT',
        text: 'RabbitMQ exchanges, global ordering, arbitrary priorities, stateful stream joins',
      },
    ],
  },
  section2: {
    planApproach: [
      'Start with cluster topology & topic partitioning (where data lives determines everything else)',
      'Layer on producer batching, key hashing, and replication acks',
      'Add consumer group coordination and external offset commits',
      'Add tiered 7-day retention and timestamp replay, then dive deep on disks, ISR, rebalancing, and poison pills',
    ],
    coreEntitiesIntro:
      'Only seven core entities exist, and notice what is missing: there is NO "delivered" flag on a message. The log is immutable when read; progress is a single integer offset per group.',
    coreEntities: [
      {
        title: 'Topic',
        detail: 'Named logical stream (e.g., orders.events) configured with partition count, RF=3, and retention policy.',
      },
      {
        title: 'Partition',
        detail: 'An ordered, append-only log inside a topic. Unit of parallelism, ordering, and leader/follower replication.',
      },
      {
        title: 'Segment',
        detail: 'A ~1 GB physical file holding a slice of offsets (e.g., 00009800.log) paired with a sparse .index file.',
      },
      {
        title: 'Message',
        detail: 'Immutable record: monotonic 64-bit offset, optional routing key, payload bytes, headers, and timestamp.',
      },
      {
        title: 'Broker',
        detail: 'Stateless-routing storage server holding partition replicas on local NVMe and serving leader reads/writes.',
      },
      {
        title: 'Consumer Group',
        detail: 'Team of consumers sharing a topic, tracking one committed offset per partition.',
      },
      {
        title: 'Producer',
        detail: 'Client assigned a Producer ID (PID), epoch, and per-partition sequence number to deduplicate retries.',
      },
    ],
    entityInsight:
      'Because messages are never mutated or deleted upon consumption, two consumer groups (Notification & Analytics) can read the same partition at completely different speeds and rewind independently.',
    entityDiagramId: 'kafka-fig2-entities',
    entityFigureTitle: 'Core entities & on-disk segment layout',
    entityCaption:
      'Each partition splits into 1 GB log segments. A sparse offset index (.index) maps every ~4 KB to a physical byte offset so seeking to any message takes O(log N) in memory + 1 sequential read.',
    apiTitle: 'Compact Binary TCP Protocol',
    apiIntro:
      'Real brokers speak a compact binary framing protocol over persistent TCP sockets (HTTP/JSON headers on 1 KB messages would waste huge bandwidth). Represent the contract cleanly as RPCs:',
    apiCode: `CreateTopic(name="orders.events", partitions=64, rf=3, retention="7d", min_insync=2)

Metadata(topics=["orders.events"])
  -> [{ partition: 0, leader: "broker-1", isr: [1, 2, 3] }, ...]

Produce(topic, partition, acks="all", pid=812, epoch=3,
        batch=[{ seq: 41, key: "ord_99", value: bytes, ts }])  // LZ4 compressed
  -> { base_offset: 9800 }

Fetch(topic, partition, offset=9800, max_bytes=1MB, max_wait_ms=500)
  -> { high_watermark: 9840, records: [...] }

JoinGroup / SyncGroup / Heartbeat(group="notify", member_id)
CommitOffset(group="notify", topic, partition, offset=9812)
ListOffsets(topic, partition, timestamp="-3d") -> { offset: 410200 }`,
    apiChoices:
      'Produce talks directly to the partition leader (cached via Metadata) with zero proxy hop. Fetch uses pull-based long polling (max_wait_ms=500): slow consumers simply fetch less often, giving automatic backpressure without overwhelming memory.',
    securityWatchOut:
      'Lock down multi-tenant buses early: authenticate clients with mTLS/SASL, enforce per-topic ACLs on the authenticated principal (Analytics can Fetch orders.events, never Produce), encrypt inter-broker traffic, apply byte-rate quotas per clientId, and keep raw PII out of message keys since keys appear in logs and metrics.',
    whiteboardPoints: [
      { index: '01', text: 'Topic(name, partitions, rf=3, retention) -> Partition(leader, ISR, LEO, HW)' },
      { index: '02', label: 'DISK', text: 'Segment(1 GB, base_offset, sparse .index) -> Message(offset, key, value)' },
      { index: '03', text: 'ConsumerGroup(id, members, committed_offset) | Producer(pid, epoch, seq)' },
      { index: '04', text: 'CreateTopic | Metadata | Produce(acks=all, pid, seq) | Fetch(offset, max_wait)' },
      { index: '05', text: 'JoinGroup / Heartbeat | CommitOffset | ListOffsets(timestamp)' },
    ],
    boeIntro:
      'Keep arithmetic concise and tied directly to sizing decisions—here it determines NIC-bound broker counts and why we cannot keep 7 days on NVMe:',
    boeBullets: [
      {
        title: 'Ingress bandwidth',
        detail: '2M msg/s × 1 KB ≈ 2 GB/s at peak (~600 MB/s daily average).',
      },
      {
        title: 'Cluster wire multiplier',
        detail:
          'Every byte enters once (2 GB/s), crosses NICs twice per follower copy (4 GB/s send + 4 GB/s receive for RF=3), and egresses 3x to consumer groups (6 GB/s) = ~16 GB/s total cluster network traffic.',
      },
      {
        title: 'Storage math',
        detail:
          '52 TB/day raw × 3 copies ≈ 160 TB/day replicated. Keeping 7 full days on fast NVMe would demand >1.1 PB of expensive SSD.',
      },
      {
        title: 'Broker & Partition count',
        detail:
          'At ~600 MB/s comfortable I/O per 25 Gbps broker, 16 GB/s ÷ 0.6 ≈ 27 → round to 30 brokers (10 per AZ, 6 TB NVMe each). A topic peaking at 300K msg/s (~300 MB/s) with 5 MB/s per consumer needs ~64 partitions.',
      },
    ],
    boeDiagramId: 'kafka-fig3-boe',
    boeFigureTitle: 'Back of the envelope: traffic multiplication & storage tiering',
    boeCaption:
      'Network—not CPU—sets the broker count. Replication and fan-out multiply 2 GB/s ingress into ~16 GB/s cluster wire traffic, while 7-day retention drives tiered object storage.',
    boeInsight:
      'Two immediate architectural decisions fall right out of these numbers: size brokers by NIC + NVMe throughput rather than CPU, and keep only 24h hot on local NVMe while offloading older closed segments to S3/GCS.',
    boeSimulatorId: 'kafka-capacity',
  },
  section3: {
    intro:
      'We build the architecture one requirement at a time. On each progressive board, newly introduced components appear in Signal Orange while earlier foundations remain visible in monochrome.',
    steps: [
      {
        stepNumber: 1,
        title: 'Create a topic, split into replicated partitions',
        intro:
          'No single machine can absorb 2 GB/s, and a single disk dies. Before any event flows, the cluster must split orders.events into 64 independent append-only partitions spread evenly across 3 availability zones.',
        bullets: [
          {
            title: 'Partitions (64)',
            detail:
              'Each partition is an independent ordered log hosted on a leader broker, giving one topic the aggregate write bandwidth of 30 machines.',
          },
          {
            title: 'Brokers (30 across 3 AZs)',
            detail:
              'Identical NVMe-backed servers (10 per zone). Brokers serve the partitions assigned to them; they do not elect cluster state independently.',
          },
          {
            title: 'KRaft Controller Quorum (3 nodes)',
            detail:
              'A small Raft consensus quorum storing cluster metadata (topics, leaders, ISR lists) in an internal log—replacing legacy ZooKeeper.',
          },
        ],
        diagramId: 'kafka-hld-step1',
        figureNumber: 'Fig. 4',
        figureTitle: 'Step 1: Topic creation & rack-aware partition placement',
        figureCaption:
          'Operator creates orders.events (1); active KRaft controller commits partition map via Raft majority (2); brokers watch the metadata log and initialize local partition directories across AZ-1, AZ-2, and AZ-3 (3).',
        walkthroughSteps: [
          'Operator sends CreateTopic("orders.events", partitions=64, rf=3) to the KRaft controller quorum.',
          'Active controller appends the assignment to the metadata log, spreading leaders evenly and ensuring the 3 replicas of every partition sit in 3 different AZs.',
          'Brokers tail the metadata log asynchronously, create local segment directories, and begin serving.',
        ],
        transitionLine:
          'We now have 64 replicated logs ready across 3 zones—next, producers need to route, batch, and append safely.',
      },
      {
        stepNumber: 2,
        title: 'Producers route by key, batch, and replicate via ISR',
        intro:
          'Checkout cannot make a blocking network round-trip per 1 KB order event. Producers buffer events briefly, compress batches, and stream directly to partition leaders.',
        bullets: [
          {
            title: 'Deterministic Key Hashing',
            detail:
              'Murmur2(order_id) % 64 guarantees every lifecycle event for order_99 lands in the exact same partition in strict order.',
          },
          {
            title: 'Micro-Batching & Compression',
            detail:
              'Producer accumulates records for linger.ms=5ms or batch.size=64KB and compresses with LZ4, cutting network & disk volume by ~3–4x.',
          },
          {
            title: 'ISR Replication & acks=all',
            detail:
              'Leader appends to OS page cache; in-sync followers fetch and append; once min.insync.replicas=2 have the batch, High Watermark advances and leader acks.',
          },
        ],
        diagramId: 'kafka-hld-step2',
        figureNumber: 'Fig. 5',
        figureTitle: 'Step 2: Keyed batching, leader append, and ISR replication',
        figureCaption:
          'Producer caches Metadata leader map (4), hashes key and sends compressed batch directly to Leader (5), Leader writes to page cache while Followers replicate; once ISR confirms, High Watermark advances and ack returns (6).',
        walkthroughSteps: [
          'Producer fetches Metadata once and routes batches directly to each partition leader (zero proxy overhead).',
          'Leader validates (pid, epoch, seq) to drop duplicate network retries, then appends sequentially to the active segment.',
          'Followers pull from the leader continuously. When all ISR followers reach the new offset, High Watermark advances and ack=OK returns to Checkout.',
        ],
        transitionLine:
          'Messages are now durably replicated across zones. Next, multiple downstream teams need to read them in parallel without stepping on each other.',
      },
      {
        stepNumber: 3,
        title: 'Consumer groups coordinate ownership and commit offsets',
        intro:
          'Notify Service wants each order processed by exactly one worker, while Analytics wants a complete independent copy of every order. Consumer groups solve both patterns with one abstraction.',
        bullets: [
          {
            title: 'Group Coordinator',
            detail:
              'One broker acts as coordinator for a consumer group, tracking heartbeats and managing partition ownership assignments.',
          },
          {
            title: '1 Partition → 1 Consumer per Group',
            detail:
              'With 64 partitions and 16 workers in Notify Group, each worker owns 4 partitions exclusively—preserving per-key ordering with zero locking.',
          },
          {
            title: '__consumer_offsets Topic',
            detail:
              'Workers periodically commit their last processed offset to a compacted internal topic so a restarted worker resumes cleanly.',
          },
        ],
        diagramId: 'kafka-hld-step3',
        figureNumber: 'Fig. 6',
        figureTitle: 'Step 3: Consumer group coordination, zero-copy fetch & offset tracking',
        figureCaption:
          'Workers JoinGroup with Coordinator (7), pull committed batches up to High Watermark via sendfile() zero-copy (8), and commit progress to __consumer_offsets while Analytics reads independently (9).',
        walkthroughSteps: [
          'Consumers send JoinGroup + periodic Heartbeats to the Group Coordinator; leader consumer computes balanced partition assignments.',
          'Each consumer calls Fetch(offset) directly against its assigned partition leaders, capped at the High Watermark.',
          'After processing a batch idempotently, the consumer commits its offset; if a worker crashes, its replacement starts at the last committed offset.',
        ],
        transitionLine:
          'Real-time delivery works—now we need 7 days of affordable history, replay after bugs, and poison-pill isolation.',
      },
      {
        stepNumber: 4,
        title: 'Tier old segments to object storage and isolate poison pills',
        intro:
          'Holding 1.1 PB on local NVMe is wasteful when 95% of reads hit the last 10 minutes. Meanwhile, one malformed order payload must never wedge an entire partition.',
        bullets: [
          {
            title: 'Tiered Storage (NVMe + S3)',
            detail:
              'Closed 1 GB segments older than 24h are asynchronously uploaded to object storage while keeping the logical offset index intact.',
          },
          {
            title: 'Timestamp Replay (ListOffsets)',
            detail:
              'To replay yesterday’s traffic after a bug fix, an operator resets the group offset using ListOffsets(timestamp) and consumers seamlessly read from S3.',
          },
          {
            title: 'Retry Topics & DLQ',
            detail:
              'Deserialization errors or persistent downstream failures route to exponential retry topics (1m, 10m) and finally a Dead Letter Queue so healthy traffic keeps flowing.',
          },
        ],
        diagramId: 'kafka-hld-step4',
        figureNumber: 'Fig. 7',
        figureTitle: 'Step 4: Tiered 7-day retention, offset rewind, and DLQ safety net',
        figureCaption:
          'Closed segments ship asynchronously to Object Storage (10); consumers rewind via ListOffsets for historical replay (11); unprocessable poison records move to retry topics and DLQ (12).',
        walkthroughSteps: [
          'When a 1 GB segment rolls over, a background broker thread uploads it to Object Storage; local NVMe reclaims space after 24 hours.',
          'Normal consumers read straight from hot OS page cache; historical backfill consumers transparently fetch cold segments from S3.',
          'Any message failing processing past retry budgets is published to orders.dlq with error headers, allowing the main partition offset to advance.',
        ],
        transitionLine:
          'Our high-level design satisfies all four functional requirements. Now comes the part that separates senior and staff engineers: the deep dives.',
      },
    ],
  },
  section4: {
    intro:
      'Every box on the high-level diagram hides a classic distributed-systems failure mode. Below are the five deep dives interviewers probe most aggressively—complete with interactive simulations so you can watch each invariant hold or break.',
    deepDives: [
      {
        id: 'dd-disk-zerocopy',
        number: '01',
        title: 'Why writing to disk beats RAM queues: Page Cache, Sequential I/O & Zero-Copy',
        coreQuestion: 'If Kafka writes every message to disk, why can it push 2 GB/s with <20 ms latency?',
        keyTakeaway:
          'Modern OS sequential disk I/O + page cache + sendfile() eliminates JVM GC pauses and bypasses user-space memory copies.',
        paragraphs: [
          'Most engineers carry an outdated mental model: "memory is fast, disk is slow." That intuition applies to random disk seeks (moving a mechanical arm or updating B-tree pages scattered across blocks), NOT sequential appends. On modern NVMe SSDs—and even spinning disks—sequential append throughput easily saturates a 10–25 Gbps network interface.',
          'Even more importantly, brokers do NOT maintain huge in-memory message caches inside application (JVM) heap. Storing 32 GB of message objects in Java heap triggers devastating Stop-The-World garbage collection pauses of several seconds. Instead, Kafka hands writes directly to the Linux OS Page Cache. Producers write raw sequential bytes to the page cache, and caught-up consumers read those exact bytes straight back out of RAM without ever touching physical disk platters.',
          'On the read path, a traditional server wastes CPU copying bytes four times across kernel/user boundaries: Disk → Kernel Page Cache → User App Buffer → Kernel Socket Buffer → NIC. Using Linux sendfile(), the broker instructs the kernel to transfer bytes directly from the Page Cache to the NIC DMA engine—cutting context switches in half and keeping CPU usage near zero.',
        ],
        bullets: [
          {
            title: 'Sequential Append + OS Page Cache',
            detail:
              'Zero random I/O, zero GC overhead, and hot consumer reads are served at RAM speed directly from kernel page cache.',
          },
          {
            title: 'Producer Batching + LZ4 Compression',
            detail:
              'Amortizes network syscalls across hundreds of messages and keeps compressed bytes compact through memory, disk, and replication.',
          },
          {
            title: 'Zero-Copy sendfile()',
            detail:
              'Bypasses user-space buffers completely during Fetch responses (note: requires disabling broker-level TLS termination or using kTLS offloading).',
          },
        ],
        simulatorId: 'kafka-zerocopy',
        watchOut:
          'If you enable TLS at the broker process, user-space encryption normally forces bytes out of the kernel and breaks sendfile(). Modern Linux kTLS or terminating TLS at an L4 sidecar/envoy proxy restores zero-copy efficiency.',
      },
      {
        id: 'dd-isr-hw',
        number: '02',
        title: 'Replication, ISR, acks=all, and the High Watermark',
        coreQuestion: 'How do we guarantee zero lost messages on a sudden broker crash without waiting for slow stragglers?',
        keyTakeaway:
          'Pair acks=all with min.insync.replicas=2, replication.factor=3, and unclean.leader.election.enable=false—bounded by the High Watermark.',
        paragraphs: [
          'Wait-for-all replication sounds fragile: if 1 of 3 replicas freezes for 30 seconds, does the whole topic stall? No—because Kafka tracks a dynamic In-Sync Replicas (ISR) set. As long as a follower fetches within replica.lag.time.max.ms (e.g., 30s), it stays in the ISR. If it falls behind or dies, the leader removes it from ISR and keeps moving with the remaining healthy replicas.',
          'Each replica tracks its Log End Offset (LEO)—the newest message written locally—while the leader maintains the High Watermark (HW): the minimum LEO across every broker in the ISR. Consumers can NEVER read past the High Watermark. Why? Suppose the leader wrote offset 105 locally with acks=1 and immediately crashed before followers fetched it. When a follower becomes leader, offset 105 disappears. By hiding offsets above HW until replicated, consumers never act on phantom data that later vanishes.',
          'To make acked messages truly survive a crash, two settings must work together: acks=all tells the leader to wait for the current ISR, and min.insync.replicas=2 guarantees the ISR has at least 2 independent machines (in 2 different AZs) before accepting a write. If 2 out of 3 brokers die simultaneously, writes fail fast with NotEnoughReplicasException rather than silently dropping durability.',
        ],
        comparisonHeaders: ['Setting', 'How It Works', 'Crash Behavior', 'Latency', 'When to Use'],
        comparisonRows: [
          {
            option: 'acks=0',
            howItWorks: 'Fire-and-forget; producer never waits for broker reply.',
            pros: 'Highest raw throughput, lowest latency.',
            cons: 'Drops messages silently on network blips or broker restarts.',
            verdict: 'Clickstream / non-critical telemetry only',
          },
          {
            option: 'acks=1',
            howItWorks: 'Leader writes locally and acks before followers copy.',
            pros: 'Fast single-hop ack (~2 ms).',
            cons: 'Loses acked messages if leader crashes before follower replication.',
            verdict: 'Avoid for orders, payments, or state changes',
          },
          {
            option: 'acks=all + min.isr=2',
            howItWorks: 'Leader waits until ≥2 ISR replicas across AZs hold the batch.',
            pros: 'Zero data loss on any single broker or full AZ failure.',
            cons: 'Adds 1 cross-AZ replication RTT (~3–8 ms); rejects writes if <2 ISR alive.',
            verdict: 'Default production standard for critical events',
          },
        ],
        simulatorId: 'kafka-isr',
        watchOut:
          'Never enable unclean.leader.election.enable=true on financial or order topics. Allowing an out-of-sync follower to become leader trades data integrity for availability and silently overwrites committed history.',
      },
      {
        id: 'dd-rebalance',
        number: '03',
        title: 'Consumer Groups, Partition Ownership & Cooperative Rebalancing',
        coreQuestion: 'What happens when a consumer crashes, deploys, or autoscales—and why do naive rebalances stall traffic?',
        keyTakeaway:
          'Max group parallelism equals partition count, and CooperativeStickyAssignor eliminates Stop-The-World rebalance pauses.',
        paragraphs: [
          'Inside a consumer group, every partition is owned by strictly one consumer instance at a time. That 1:1 rule is what preserves per-key ordering without distributed locks—and it immediately gives you a hard scaling ceiling: if orders.events has 64 partitions and you spin up 80 consumer pods, 16 pods sit completely idle.',
          'When a pod restarts during a rolling deploy or crashes without sending a heartbeat within session.timeout.ms, the Group Coordinator triggers a rebalance. Under legacy Eager Rebalancing, EVERY consumer in the group revokes all its partitions simultaneously ("Stop-The-World"), waits for everyone to rejoin, and receives a brand-new map. On a 200-partition service, that creates a painful 10–30 second processing pause and a lag spike across the entire fleet.',
          'Modern queues fix this in two ways: (1) Incremental Cooperative Rebalancing revokes ONLY the partitions that actually need to move (e.g., transferring 1 partition from C1 and C2 to a newly added C3) while all other partitions keep processing uninterrupted; (2) Static Group Membership (group.instance.id) lets a pod restart within session.timeout.ms and reclaim its exact previous partitions with zero rebalance at all.',
        ],
        simulatorId: 'kafka-rebalance',
        watchOut:
          'Watch out for the "slow processing rebalance loop": if a consumer takes longer than max.poll.interval.ms (default 5 min) to process one fetched batch, the coordinator assumes it is deadlocked and kicks it out—causing endless rebalances and duplicate processing. Keep fetch batch sizes bounded (max.poll.records) or offload heavy work.',
      },
      {
        id: 'dd-delivery-dlq',
        number: '04',
        title: 'Delivery Semantics, Idempotency & Poison Pills (Retry Topics + DLQ)',
        coreQuestion: 'Can a distributed message queue really promise "Exactly-Once" delivery end-to-end?',
        keyTakeaway:
          'Default to At-Least-Once + Idempotent Consumers, be honest about where Kafka EOS stops, and park poison messages off the main partition.',
        paragraphs: [
          'Be brutally honest in an interview: "Exactly-once delivery over an unreliable network between independent services is impossible—packets get acked after execution, and responses get lost." Instead, break the pipeline into two halves: Producer→Broker and Broker→Consumer.',
          'On the Producer→Broker hop, Kafka achieves deduplicated writes using Idempotent Producers: each producer receives a Producer ID (PID) and attaches a monotonically increasing sequence number per batch. If a network timeout causes the producer to retry batch seq=42, the leader sees seq=42 is already written and quietly returns OK without appending a duplicate.',
          'On the Broker→Consumer hop, consumers default to At-Least-Once: if a worker sends an email or updates Postgres and crashes 1 ms before calling CommitOffset(), the next worker re-reads that message. Therefore, consumers MUST be idempotent (e.g., storing event_id in a unique constraint table or Redis deduplication key). Kafka’s own "Exactly-Once Semantics (EOS)" only covers Kafka→Transform→Kafka transactional loops—not external HTTP calls or external databases.',
          'Finally, never block a partition forever on a "poison pill" (a corrupted JSON event or downstream 400 error). Retrying in-place blocks all 10,000 healthy orders behind it! Instead, commit the offset and route the failing record with exponential backoff through retry topics (orders.retry.1m → orders.retry.10m) before parking permanently broken records in orders.dlq for inspection and replay.',
        ],
        diagramId: 'kafka-fig-dlq',
        figureNumber: 'Fig. 8',
        figureTitle: 'Non-blocking retry ladder & Dead Letter Queue (DLQ)',
        figureCaption:
          'Main consumer commits offset immediately on failure and forwards to orders.retry.1m (1), then orders.retry.10m (2), and finally orders.dlq (3) so healthy orders in the same partition never stall.',
        watchOut:
          'Moving a failing message to a retry topic breaks strict per-key ordering for that specific order while it is in retry. For rare workflows where strict ordering even across errors is mandatory, pause that partition or use key-level locking instead.',
      },
      {
        id: 'dd-hotkeys-lag',
        number: '05',
        title: 'Partition Keys, Hot Partitions & Slow Consumer Isolation',
        coreQuestion: 'What happens when one merchant generates 40% of all events, or one analytics team falls 2 hours behind?',
        keyTakeaway:
          'Never key by a low-cardinality field like merchant_id at high skew; salt keys when strict order is unnecessary, and protect the cluster with pull-based backpressure and quotas.',
        paragraphs: [
          'If you partition orders.events by merchant_id and a mega-seller launches a flash sale, 40% of your 2M msg/s hits a single partition on a single broker! That broker’s NIC saturates while the other 29 brokers sit 95% idle. Choose the finest-grained key that satisfies your ordering scope—usually order_id or user_id, never country or merchant_id.',
          'What if a single key truly exceeds one partition’s capacity? If strict order isn’t needed, append a small random salt (merchant_id + "_" + (rand % 8)) to spread load across 8 partitions—trading total merchant ordering for 8x write/read parallelism. Alternatively, isolate VIP mega-tenants onto dedicated topics.',
          'When a slow consumer falls hours behind, it no longer hits the hot OS Page Cache; its Fetch calls start triggering cold physical disk reads (or S3 reads), threatening latency for healthy producers on that same broker. Protect the cluster with three layers: (1) alert on consumer_lag_seconds (time behind head, not raw offset count), (2) autoscale consumer pods up to partition count, and (3) enforce broker-level byte-rate quotas per client_id so a runaway backfill never starves Checkout.',
        ],
      },
    ],
  },
  section5: {
    intro:
      'Putting all four HLD steps and five deep dives together yields a resilient, multi-AZ distributed event bus capable of 2M msg/s peak with <20 ms publish p99 and zero committed data loss.',
    diagramId: 'kafka-fig-final',
    figureTitle: 'The final architecture: end-to-end distributed message queue',
    figureCaption:
      'Full production topology: Keyed Idempotent Producers → Multi-AZ Brokers (Leader + ISR Followers in OS Page Cache) → KRaft Controller Quorum → Tiered Object Storage → Cooperative Consumer Groups → Retry/DLQ + Lag Telemetry.',
    stackLayers: [
      {
        layer: 'Producer Tier',
        component: 'Idempotent Client SDK (Murmur2 + LZ4)',
        responsibility: 'Key hashing, 5ms micro-batching, compression, PID+seq deduplication.',
        failureModeHandling: 'Retries transient leader switches with exponential backoff; routes direct to cached leader.',
      },
      {
        layer: 'Control Plane',
        component: 'KRaft 3-Node Controller Quorum',
        responsibility: 'Raft consensus metadata log: topic schemas, partition leaders, ISR membership.',
        failureModeHandling: 'Survives 1 controller failure; deterministic fast failover without external ZooKeeper.',
      },
      {
        layer: 'Storage & Replication',
        component: '30 Brokers (10/AZ) · NVMe + Page Cache',
        responsibility: '1 GB log segments, sparse .index, ISR pull replication, High Watermark tracking.',
        failureModeHandling: 'acks=all + min.insync.replicas=2 survives 1 broker or entire AZ loss with zero data loss.',
      },
      {
        layer: 'Cold Tiering',
        component: 'Object Store (S3 / GCS)',
        responsibility: 'Stores closed segments past 24h for 7-day retention and historical timestamp replay.',
        failureModeHandling: 'Decouples retention cost from broker local NVMe; byte-rate quotas protect hot path.',
      },
      {
        layer: 'Consumption & Recovery',
        component: 'Cooperative Consumer Groups + DLQ',
        responsibility: '1:1 partition ownership, sendfile() pull Fetch, __consumer_offsets, Retry/DLQ.',
        failureModeHandling: 'CooperativeStickyAssignor avoids stop-the-world pauses; DLQ prevents poison-pill stalls.',
      },
    ],
    finalChecklist: [
      '64+ partitions on orders.events spread across 30 brokers in 3 AZs (RF=3)',
      'acks=all, min.insync.replicas=2, unclean.leader.election.enable=false',
      'Idempotent producer (PID + epoch + seq) + Idempotent consumer DB constraints',
      'CooperativeStickyAssignor + Static membership for zero-downtime deploys',
      'mTLS/SASL + per-topic ACLs + per-client byte-rate quotas + lag alerting',
    ],
  },
  section6: {
    intro:
      'Interviewers grade the exact same question differently depending on your target level. Here is the concrete rubric they use behind closed doors:',
    levels: [
      {
        level: 'Mid-Level',
        roleTag: 'L4 · SWE II',
        focus: 'Correct Mental Model & Core Mechanics',
        mustCover: [
          'Distinguish topics, partitions, and consumer groups clearly (point-to-point within group, pub/sub across groups)',
          'Explain why partition count caps consumer parallelism',
          'Describe offset tracking externally rather than deleting messages on read',
          'Show basic leader-follower replication and at-least-once semantics',
        ],
        differentiator:
          'Does not confuse Kafka with an in-memory push queue; explains partition key ordering clearly.',
      },
      {
        level: 'Senior',
        roleTag: 'L5 · Senior SWE',
        focus: 'Durability Math, Disk Performance & Failure Modes',
        mustCover: [
          'Back-of-envelope sizing showing why NIC bandwidth (16 GB/s) and storage (160 TB/day) drive broker count and tiering',
          'Explain sequential I/O, OS Page Cache, and zero-copy sendfile()',
          'Specify acks=all + min.insync.replicas=2 + High Watermark + clean leader election',
          'Design idempotent consumers + non-blocking Retry Topics and Dead Letter Queue',
        ],
        differentiator:
          'Resolves publish latency vs durability tension cleanly on the spot and catches the poison-pill problem proactively.',
      },
      {
        level: 'Staff / Principal',
        roleTag: 'L6+ · Staff SWE',
        focus: 'Operational Edge Cases, Rebalance Dynamics & Organizational Trade-offs',
        mustCover: [
          'Compare Eager vs CooperativeSticky rebalancing and Static Membership under rolling deploys',
          'Address hot partitions (salting vs ordering trade-off, dedicated topics) and cold-read isolation via quotas',
          'Explain exactly where EOS (transactions) works and why external side effects still require Outbox/idempotency',
          'Contrast KRaft vs ZooKeeper and tiered storage vs local NVMe economics',
        ],
        differentiator:
          'Reasons quantitatively about tail latency under partial failures, multi-tenant noisy neighbors, and when NOT to use Kafka.',
      },
    ],
  },
  section7: {
    intro:
      'Once your core architecture is solid, interviewers pivot to curveballs. Practice these five high-probability follow-ups:',
    followUps: [
      {
        question: 'What if one hot partition key generates 40% of all cluster traffic?',
        whyAsked: 'Tests whether you blindly trust consistent hashing when real-world Zipfian skew hits.',
        answer:
          'Hashing routes every event for that key to one leader broker, saturating its single NIC while 29 brokers idle. First, ensure you picked the narrowest valid key (order_id rather than merchant_id). If a single key still melts a partition and strict ordering isn’t required, salt the key (key + "_" + (rand % K)) across K sub-partitions, or isolate the noisy tenant onto its own dedicated high-partition topic.',
        keyTradeOff: 'Key salting unlocks horizontal write scale at the cost of per-key strict ordering.',
      },
      {
        question: 'How would you support multi-region active-active replication, and what breaks?',
        whyAsked: 'Tests understanding of cross-WAN latency, consensus limits, and offset divergence.',
        answer:
          'Never stretch a synchronous Raft/ISR cluster across continents—150 ms cross-ocean RTT destroys the <20 ms publish p99 and availability. Instead, run independent regional clusters and replicate asynchronously via MirrorMaker 2 / Cluster Linking. Note carefully: physical offsets are NOT identical across regions! Failover tools must translate consumer group offsets using periodic checkpoint mapping records, and brief async lag means recent messages may duplicate or lag during failover.',
        keyTradeOff: 'Independent clusters keep local writes fast (<20 ms), trading strict global RPO=0 for regional availability.',
      },
      {
        question: 'Why did Kafka replace ZooKeeper with KRaft?',
        whyAsked: 'Tests architectural awareness of metadata bottlenecks at scale.',
        answer:
          'Dual-system operations were painful (two security models, two deployments), and ZooKeeper watches scaled poorly past ~200,000 partitions—forcing controller failovers to reload massive metadata trees over the network for minutes. KRaft embeds Raft directly inside a 3-node controller quorum storing metadata as an event log; brokers tail snapshots incrementally, cutting failover time from minutes to milliseconds and scaling to millions of partitions.',
        keyTradeOff: 'Single operational binary and sub-second controller failover.',
      },
      {
        question: 'How do you handle delayed delivery (e.g., "retry in 30 minutes") or priorities?',
        whyAsked: 'Logs are strictly FIFO append-only—you cannot insert into the middle of a file.',
        answer:
          'Use tiered delay/retry topics (retry.1m, retry.5m, retry.30m). A consumer on retry.30m peeks at the next message timestamp; if trigger_at > now, it pauses that partition via pause() until trigger_at arrives without busy-waiting. For priorities (VIP vs bulk), use separate topics (orders.high, orders.low) and configure consumer poll weights (e.g., poll high 80% of cycles) rather than scanning inside one log.',
        keyTradeOff: 'Fixed delay buckets stay O(1) append-only; arbitrary second-level scheduling belongs to a timing wheel or DB job scheduler.',
      },
      {
        question: 'When would you NOT pick Kafka—and choose RabbitMQ or SQS instead?',
        whyAsked: 'Separates dogmatic tool fans from pragmatic architects.',
        answer:
          'Pick SQS or RabbitMQ when: (1) you need complex per-message routing rules or individual message TTL/priority queues, (2) you have millions of ephemeral per-user reply queues (Kafka struggles with millions of tiny topics), (3) you want zero broker ops and simple per-message ack/nack where messages take minutes of unpredictable worker compute (avoiding head-of-line offset blocking), or (4) you never need replay.',
        keyTradeOff: 'Kafka shines for high-throughput durable streams and multi-consumer replay; SQS/RabbitMQ shine for flexible per-task routing and ack/delete work queues.',
      },
    ],
  },
  section8: {
    intro:
      'Knowledge only counts if you can pace it inside a 45-minute interview without getting trapped in syntax. Use this exact clock plan:',
    timePlan: [
      {
        window: '00–05 min',
        phase: 'Scope & Tension',
        whatToSay:
          '"Let’s align on 4 FRs: topics/partitions, keyed publish, independent consumer groups with offsets, and 7-day replay. At 2M msg/s peak and <20 ms publish p99, our core tension is speed vs durability—which we solve by replicating to 3 AZs in OS page cache rather than synchronous fsync."',
      },
      {
        window: '05–12 min',
        phase: 'Entities, API & Sizing',
        whatToSay:
          '"Notice messages have no delivered flag—progress is just an integer offset per group. At 2 GB/s ingress, 3x replication and 3 consumer groups create ~16 GB/s wire traffic, giving us ~30 NIC-bound brokers across 3 AZs and tiered S3 storage past 24 hours."',
      },
      {
        window: '12–25 min',
        phase: 'Progressive HLD',
        whatToSay:
          '"Let’s draw this step by step: (1) KRaft controller assigns 64 partitions across 3 zones; (2) Producers hash key and batch directly to leaders; (3) Consumer groups map 1 partition to 1 worker and commit offsets; (4) Closed segments tier to object storage."',
      },
      {
        window: '25–40 min',
        phase: 'Deep Dives (Lead the Room)',
        whatToSay:
          'Offer the top two probes proactively: "I’d like to dive into how sequential page cache + sendfile() hits 2 GB/s, and how ISR + acks=all + High Watermark prevents split-brain loss on broker crash—then cover cooperative rebalancing and DLQs."',
      },
      {
        window: '40–45 min',
        phase: 'Failure & Trade-offs',
        whatToSay:
          'Close strong: "To keep multi-tenant buses healthy, we enforce mTLS/ACLs, per-client byte-rate quotas against lagging readers, and alert on consumer lag seconds."',
      },
    ],
    whiteboardChecklist: [
      { index: '01', label: 'CORE', text: 'Append-only partitioned log; no delete-on-read; progress = external offset' },
      { index: '02', label: 'MATH', text: '2 GB/s in -> ~16 GB/s wire -> 30 brokers (25Gbps) + S3 tiering past 24h' },
      { index: '03', label: 'DISK', text: 'Sequential I/O + OS Page Cache (no JVM GC) + sendfile() zero-copy' },
      { index: '04', label: 'REPLICATION', text: 'acks=all + min.insync.replicas=2 + RF=3 across 3 AZs + clean leader election' },
      { index: '05', label: 'CONSENSUS', text: 'KRaft 3-node controller quorum replaces ZooKeeper for partition metadata' },
      { index: '06', label: 'READERS', text: '1 partition -> 1 consumer per group; pull-based Fetch gives natural backpressure' },
      { index: '07', label: 'REBALANCE', text: 'CooperativeStickyAssignor + Static Membership avoids stop-the-world stalls' },
      { index: '08', label: 'DELIVERY', text: 'Idempotent producer (PID+seq) + Idempotent consumer DB keys (truth on EOS)' },
      { index: '09', label: 'POISON', text: 'Commit offset + exponential retry topics + DLQ so healthy keys keep moving' },
      { index: '10', label: 'SCALE', text: 'Fine-grained key (order_id); salt hot keys if order optional; quotas for slow readers' },
    ],
  },
  section9: {
    intro:
      'Eight scenario questions testing every major architectural decision in this design. Answer each one and state the reasoning out loud before checking the explanation.',
    questions: [
      {
        id: 'kq-1',
        prompt:
          'Why does a Kafka-style broker avoid storing hot messages in a large Java heap cache and rely on the Linux OS Page Cache instead?',
        options: [
          { label: 'A', text: 'Java objects cannot store binary payloads larger than 1 KB' },
          {
            label: 'B',
            text: 'Avoids massive GC pauses and object overhead, while letting sendfile() transfer bytes directly from kernel page cache to the NIC',
          },
          { label: 'C', text: 'OS Page Cache automatically replicates data across availability zones' },
          { label: 'D', text: 'Disk storage is faster than RAM for random key lookups' },
        ],
        correctIndex: 1,
        explanation:
          'Putting tens of gigabytes of message objects in application heap causes multi-second stop-the-world GC pauses and ~2x memory bloat. The OS Page Cache keeps raw sequential pages warm in RAM, survives a broker process restart, and pairs directly with zero-copy sendfile().',
      },
      {
        id: 'kq-2',
        prompt:
          'A topic has replication.factor=3, min.insync.replicas=2, and a producer sends acks=all. Two of the three replicas lose network connectivity. What happens to new writes?',
        options: [
          { label: 'A', text: 'The surviving leader accepts writes locally to preserve 100% availability' },
          {
            label: 'B',
            text: 'The leader rejects writes with NotEnoughReplicasException because ISR size (1) < min.insync.replicas (2)',
          },
          { label: 'C', text: 'The KRaft controller promotes a consumer to act as a temporary follower' },
          { label: 'D', text: 'Messages are written directly to S3 object storage instead' },
        ],
        correctIndex: 1,
        explanation:
          'This is CAP theorem in action: with acks=all and min.insync.replicas=2, you explicitly chose durability over accepting unsafe single-copy writes. With only 1 replica reachable, the broker refuses writes rather than risking silent data loss if that lone machine dies.',
      },
      {
        id: 'kq-3',
        prompt:
          'Why are consumers strictly prevented from reading messages beyond the High Watermark (HW)?',
        options: [
          { label: 'A', text: 'To compress messages in 1 GB batches before delivery' },
          { label: 'B', text: 'Because messages above HW have not yet been copied to every ISR replica and could disappear on leader failover' },
          { label: 'C', text: 'To force all consumer groups to read at the exact same speed' },
          { label: 'D', text: 'Because the sparse .index file only indexes offsets below HW' },
        ],
        correctIndex: 1,
        explanation:
          'If a consumer read an uncommitted offset above HW (say offset 9805) and triggered a payment, and then the leader crashed before followers copied 9805, the newly elected leader would not have offset 9805—leaving the system permanently inconsistent.',
      },
      {
        id: 'kq-4',
        prompt:
          'Your orders.events topic has 32 partitions. During Big Billion Days, you scale the Notification consumer group from 32 pods to 64 pods. What happens to throughput?',
        options: [
          { label: 'A', text: 'Throughput doubles because 64 pods share the 32 partitions concurrently' },
          {
            label: 'B',
            text: 'Throughput stays unchanged because 32 pods sit completely idle—a partition can only be owned by 1 consumer per group',
          },
          { label: 'C', text: 'Each partition automatically splits into two sub-partitions' },
          { label: 'D', text: 'The Group Coordinator switches the group to push-based delivery' },
        ],
        correctIndex: 1,
        explanation:
          'Within a single consumer group, one partition is assigned to at most one consumer instance to preserve ordering. Partition count is the hard ceiling on group parallelism—always over-partition slightly upfront (e.g., 64 partitions) to leave headroom.',
      },
      {
        id: 'kq-5',
        prompt:
          'A rolling deployment restarts 1 pod in a 30-pod consumer group. Under Eager Rebalancing, what goes wrong—and what fixes it?',
        options: [
          {
            label: 'A',
            text: 'All 30 pods revoke all partitions simultaneously (stop-the-world lag spike); CooperativeStickyAssignor + Static Membership fixes it',
          },
          { label: 'B', text: 'The KRaft controller loses all committed offsets; ZooKeeper fixes it' },
          { label: 'C', text: 'The producer stops batching messages; setting acks=0 fixes it' },
          { label: 'D', text: 'All partitions reset to offset 0; increasing retention to 14 days fixes it' },
        ],
        correctIndex: 0,
        explanation:
          'Eager rebalancing halts the entire consumer group during membership changes. CooperativeStickyAssignor moves only the subset of partitions needed, and Static Membership (group.instance.id) prevents rebalances altogether across brief rolling restarts.',
      },
      {
        id: 'kq-6',
        prompt:
          'An order event has a malformed JSON field and throws an exception every time it is read. If your consumer simply refuses to commit the offset and retries forever, what happens?',
        options: [
          { label: 'A', text: 'Only that single order waits; other orders in the same partition pass around it' },
          {
            label: 'B',
            text: 'Head-of-line blocking: the entire partition stalls behind that poison pill while consumer lag climbs indefinitely',
          },
          { label: 'C', text: 'The broker automatically moves the message to object storage' },
          { label: 'D', text: 'The producer automatically re-sends a corrected JSON payload' },
        ],
        correctIndex: 1,
        explanation:
          'Because offsets are sequential per partition, refusing to advance past a poison pill blocks every valid order behind it. Route unrecoverable or max-retried failures to an exponential retry topic and finally a Dead Letter Queue (DLQ), then commit the main offset.',
      },
      {
        id: 'kq-7',
        prompt:
          'Why does enabling Producer Idempotence (PID + epoch + seq) NOT give you end-to-end "Exactly-Once" when your consumer calls an external Stripe payment API?',
        options: [
          { label: 'A', text: 'Because PID only works when replication.factor=1' },
          {
            label: 'B',
            text: 'Producer idempotence only deduplicates writes into the Kafka log; if a consumer charges Stripe and crashes before CommitOffset(), the next consumer sees the event again',
          },
          { label: 'C', text: 'Because sequence numbers reset every 500 milliseconds' },
          { label: 'D', text: 'Because Stripe requires HTTP/1.1 instead of binary TCP' },
        ],
        correctIndex: 1,
        explanation:
          'Kafka’s transactional EOS cannot span an external side-effect boundary like Stripe or an external database commit. Consumer code must pair at-least-once delivery with an idempotency key (e.g., passing order_id as Stripe’s Idempotency-Key).',
      },
      {
        id: 'kq-8',
        prompt:
          'Why do we size the 30-broker cluster around ~16 GB/s of network bandwidth rather than the 2 GB/s incoming write rate?',
        options: [
          { label: 'A', text: 'Because TCP headers add 8x overhead to every message' },
          {
            label: 'B',
            text: 'Because every 1x byte entering a leader is replicated to 2 followers (counting both send & receive NICs) and read independently by 3 consumer groups',
          },
          { label: 'C', text: 'Because KRaft metadata heartbeats consume 14 GB/s' },
          { label: 'D', text: 'Because LZ4 compression expands 1 KB messages to 8 KB' },
        ],
        correctIndex: 1,
        explanation:
          'Ingress (2 GB/s) multiplies across follower replication and fan-out consumer groups. Even with batch compression helping raw size, network NIC bandwidth and NVMe write throughput—not CPU—govern cluster sizing.',
      },
    ],
  },
  conceptsUsed: [
    'Append-Only Logs & Page Cache',
    'Raft Consensus (KRaft)',
    'ISR & High Watermark',
    'Idempotency & Fencing',
    'Backpressure & Quotas',
  ],
};
