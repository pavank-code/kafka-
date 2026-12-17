import { Lesson } from '../types';

export const rateLimiterLesson: Lesson = {
  id: 'rate-limiter',
  slug: 'design-a-rate-limiter',
  number: '02',
  title: 'Design a rate limiter',
  shortTitle: 'Distributed Rate Limiter',
  subtitle:
    'Token bucket bursts, atomic Redis Lua scripts, hot-key shielding, fail-open vs fail-closed resilience, and multi-region quota rebalancing.',
  difficulty: 'Medium',
  readTime: '60 min read',
  levelRange: 'Beginner → Staff',
  category: 'Infrastructure · Edge & Traffic Control',
  heroDiagramId: 'rl-hero',
  heroCaption:
    'A token bucket holds 14/20 tokens refilling at +10/s. Requests for key k_live_9 pass through Gateway 1 of 50; allowed calls reach the API with quota headers, while over-limit calls return 429 + Retry-After.',
  glossary: [
    {
      term: 'Token Bucket',
      definition:
        'A rate-limiting algorithm storing a burst capacity of tokens that refill at a steady rate. Each request spends one token; empty buckets reject immediately with 429.',
    },
    {
      term: 'EVALSHA (Lua)',
      definition:
        'Executing a pre-loaded Lua script inside Redis so reading remaining tokens, lazy-refilling by Redis TIME, deciding, and writing back happen atomically with zero race conditions.',
    },
    {
      term: 'Fail-Open vs Fail-Closed',
      definition:
        'How a gateway behaves when Redis is unreachable: fail-open (or local fallback) lets read traffic through to protect availability; fail-closed rejects sensitive endpoints like /login.',
    },
  ],
  thirtySecondAnswer:
    "I'd embed the rate limiter as middleware inside our 50 API gateways backed by a shared Redis Cluster sharded by caller key. Each check runs a single atomic Lua script (EVALSHA) implementing a Token Bucket with lazy refill so 50 gateways never suffer read-modify-write race conditions. Rules live in etcd pushed via watch to gateway memory, and if Redis degrades, gateways fall back to a conservative local token bucket while failing closed on sensitive auth routes.",
  interviewRadar: {
    whatTheyProbe: [
      'Why the limiter lives in the API gateway rather than each downstream microservice',
      'Fixed window boundary 2x burst bug vs Token Bucket vs Sliding Window Counter',
      'How 50 gateways avoid race conditions on a shared counter (atomic Redis Lua)',
      'What happens when Redis slows down or crashes (tight timeouts + circuit breaker + fail policy)',
      'How rule changes roll out safely without taking down production traffic',
    ],
    whereCandidatesSlip: [
      'Implementing GET + SET in application code across 50 gateways (classic lost-update race)',
      'Using local in-memory counters only, allowing 50x the intended rate across 50 gateways',
      'Returning 429 without Retry-After + jitter, creating a thundering herd on retry',
      'Queuing rejected requests instead of shedding load fast (<10 ms)',
    ],
  },
  section1: {
    introQuestion: 'What is a rate limiter?',
    introParagraph:
      'A rate limiter decides, for every incoming request, whether a caller still has allowance left. If they do, the request proceeds. If not, it is turned away immediately with HTTP 429 Too Many Requests before wasting compute or database connections downstream. Like a metro station turnstile, it checks your remaining taps in milliseconds and blocks overflow at the gate rather than letting the platform dangerously overcrowd.',
    contextParagraph:
      'We design a distributed, server-side rate limiter sitting across 50 API gateways protecting a public developer API—enforcing rules like "10 requests/second per API key, bursts up to 20" at 1M checks/sec inside a 10 ms p99 overhead budget.',
    whatYouWillLearn: [
      'Place the limiter at the API gateway and separate data-plane checks from control-plane rule updates',
      'Compare Fixed Window, Sliding Log, Sliding Counter, and Token Bucket—and prove the 2x boundary spike',
      'Eliminate race conditions across 50 gateways with one atomic Redis Lua script and lazy refill',
      'Shield Redis from hot keys, network partitions, and bad rule deploys using shadow mode & local fallbacks',
    ],
    overviewDiagramId: 'rl-fig1-overview',
    overviewFigureTitle: 'The rate limiter at a glance',
    overviewCaption:
      'Clients pass WAF/CDN (1) and Load Balancer (2) to any of 50 Gateways (3). The gateway runs one atomic EVALSHA against Redis Cluster (4), forwards allowed calls (5), or returns 429 + Retry-After (6). Rules stream off the hot path via etcd watch.',
    overviewWalkthrough:
      'Notice the strict separation between the hot data path (<2 ms Redis check) and the control plane (etcd pushing rule edits asynchronously to gateway RAM).',
    frIntro: 'Pin down four crisp functional requirements:',
    functionalReqs: [
      { title: 'FR 1 · Identify caller & enforce allowance', detail: 'Limit by API key, user ID, or client IP (/64 for IPv6) with allow/deny decisions.' },
      { title: 'FR 2 · Fast 429 rejection + quota headers', detail: 'Return 429 Too Many Requests with Retry-After and X-RateLimit-Remaining headers.' },
      { title: 'FR 3 · Layered per-route & per-tier rules', detail: 'Different limits for /login vs /search and Free vs Enterprise API tiers.' },
      { title: 'FR 4 · Live rule updates without redeploys', detail: 'Operators update limits safely with validation and shadow mode in seconds.' },
    ],
    belowLineFR: [
      'L3/L4 volumetric DDoS SYN-flood mitigation (belongs at edge WAF/CDN before hitting gateways)',
      'Request queuing or delayed scheduling (shed excess load fast; do not hold open sockets)',
    ],
    clarifyingQuestions: [
      'Are limits global across regions or enforced per region?',
      'Do we need strict accuracy (billing/auth) or is approximate counting acceptable for flood protection?',
    ],
    tryItPrompt: 'Before reading on: why does a local in-memory map inside each of 50 gateways fail?',
    tryItHint: 'A caller round-robined across 50 gateways receives 50 × limit before any single gateway notices.',
    nfrIntro: 'Latency and availability are non-negotiable on the hot path:',
    nonFunctionalReqs: [
      { title: 'Throughput', detail: '1,000,000 rate-limit checks/sec at peak across 50 gateways.' },
      { title: 'Latency', detail: 'p99 overhead < 10 ms (target ~1–2 ms for Redis round-trip).' },
      { title: 'High availability', detail: '99.99%+ — the limiter must never become a single point of failure taking down the API.' },
      { title: 'Low memory footprint', detail: '10M active keys must fit cheaply in Redis RAM (~100 bytes per bucket).' },
    ],
    belowLineNFR: [
      'Linearizable global multi-region synchronous lock on every API call (breaks 10 ms p99)',
    ],
    tensionTipTitle: 'Name the speed vs accuracy tension early',
    tensionTipBody:
      'Every extra network hop hurts the 10 ms budget. Put the limiter directly inside the gateway process (zero extra service hop) and execute one single-round-trip Lua script in Redis rather than multiple commands.',
    whiteboardPoints: [
      { index: '01', label: 'FR', text: 'API key/user/IP | 429 + Retry-After | layered route rules | live etcd updates' },
      { index: '02', label: 'NFR', text: '1M checks/s | <10ms p99 | ~1GB RAM for 10M keys | Redis failure cannot down API' },
    ],
  },
  section2: {
    planApproach: [
      'Embed limiter inside the API Gateway (not a separate microservice hop)',
      'Store shared token buckets in sharded Redis Cluster accessed via atomic Lua',
      'Push rule configs asynchronously from Rules API → etcd → Gateway memory',
    ],
    coreEntitiesIntro: 'Three minimal entities keep the state tiny and cache-friendly:',
    coreEntities: [
      { title: 'Rule', detail: '{ id, key_type, route_pattern, rate_per_sec, burst_capacity, fail_mode, version }' },
      { title: 'Client Key', detail: 'Precedence: api_key > authenticated user_id > normalized IP (/64 for IPv6).' },
      { title: 'Bucket', detail: 'Redis hash { tokens: float, last_refill_ms: int } with TTL = time to full refill.' },
    ],
    entityInsight:
      'Lazy refill means zero background cron timers are needed: we only compute newly earned tokens when a request actually arrives, and EXPIRE deletes idle buckets automatically.',
    entityDiagramId: 'rl-fig2-entities',
    entityFigureTitle: 'Rule, Client Key, and Lazy-Refill Bucket',
    entityCaption:
      'Each (rule_id, client_key) pair maps to a single compact Redis hash (~80–120 bytes) that expires automatically once idle.',
    apiTitle: 'Gateway Limiter & Rule Control API',
    apiIntro: 'Internal gateway hook plus HTTP response contract:',
    apiCode: `// Hot-path check inside API Gateway
CheckLimit(key="k_live_9", route="POST /v1/orders", cost=1)
  -> { allowed: true, limit: 20, remaining: 14, reset_sec: 1 }

// Rejected HTTP response headers
HTTP/1.1 429 Too Many Requests
Retry-After: 2
X-RateLimit-Limit: 20
X-RateLimit-Remaining: 0`,
    apiChoices:
      'Embedding in the gateway saves an entire network serialization hop compared to a standalone Rate Limiter microservice and reuses auth context already decoded by the gateway.',
    securityWatchOut:
      'Never trust X-Forwarded-For blindly from untrusted clients—strip and overwrite from your load balancer. Use /64 prefixes for IPv6 so attackers cannot rotate billions of addresses inside a single ISP allocation.',
    whiteboardPoints: [
      { index: '01', text: 'Gateway middleware -> 1 Redis EVALSHA round-trip (~1.5 ms)' },
      { index: '02', text: 'Bucket hash { tokens, ts } with lazy refill + EXPIRE TTL' },
      { index: '03', text: 'Rules API -> etcd watch -> local gateway memory (<1s propagation)' },
    ],
    boeIntro: 'Quick numbers confirm Redis memory and shard count:',
    boeBullets: [
      { title: 'QPS', detail: '1,000,000 checks/s across 50 gateways (~20K checks/s per gateway).' },
      { title: 'Memory', detail: '10M active keys × ~100 bytes ≈ 1 GB RAM (fits easily across a small Redis Cluster).' },
      { title: 'Redis Shards', detail: 'At ~60–80K Lua scripts/s per single-threaded Redis primary, 20 primaries handle 1M+ checks/s comfortably.' },
    ],
    boeDiagramId: 'rl-fig2-entities',
    boeFigureTitle: 'Capacity summary: 1M checks/sec in ~1 GB RAM',
    boeCaption:
      '20 Redis primaries handle 1M atomic Lua evaluations/sec while holding 10M active buckets in under 2 GB total RAM.',
    boeInsight:
      'Memory is tiny; single-threaded Redis CPU per primary is what sets shard count (~20 shards) and motivates hot-key local caching.',
  },
  section3: {
    intro: 'Four progressive steps take us from a single shared counter to a multi-rule, hot-reloading fleet:',
    steps: [
      {
        stepNumber: 1,
        title: 'Identify caller and check one shared count',
        intro: 'Gateways extract the highest-precedence identity (API key > user ID > IP) and query Redis Cluster.',
        bullets: [
          { title: 'Gateway Placement', detail: 'Runs right after auth so the caller identity is verified.' },
          { title: 'Shared Redis State', detail: 'All 50 gateways read and update the same authoritative bucket.' },
        ],
        diagramId: 'rl-hld-step1',
        figureNumber: 'Fig. 3',
        figureTitle: 'Step 1: Shared Redis lookup from any gateway',
        figureCaption: 'Caller reaches any of 50 gateways (1); gateway queries shared Redis shard by key hash (2).',
        walkthroughSteps: [
          'Load balancer routes request to any healthy gateway.',
          'Gateway hashes client key to the owning Redis primary and runs one atomic check.',
        ],
        transitionLine: 'Now we need clean HTTP rejection semantics and layered rules.',
      },
      {
        stepNumber: 2,
        title: 'Return 429 fast with Retry-After and layered rules',
        intro: 'Rejections shed load immediately and tell polite SDKs when to back off, while rules stack from global to endpoint-specific.',
        bullets: [
          { title: '429 + Jittered Retry-After', detail: 'Prevents clients from retrying at the exact same millisecond.' },
          { title: 'Multi-Rule Rollback', detail: 'If IP rule passes but User rule fails, refund the IP token so NAT neighbors are not penalized.' },
        ],
        diagramId: 'rl-hld-step2',
        figureNumber: 'Fig. 4',
        figureTitle: 'Step 2: Layered rules & dynamic etcd rule distribution',
        figureCaption: 'Operators edit limits via Rules API → etcd (3); gateways receive watch updates in <1s without restarting (4).',
        walkthroughSteps: [
          'Rules API validates syntax/sanity (rejecting rate=0 on /*) and writes versioned config to etcd.',
          'All 50 gateways watch etcd and swap in-memory rule trees atomically.',
        ],
        transitionLine: 'Next, we inspect the exact counting algorithms and concurrency traps.',
      },
    ],
  },
  section4: {
    intro: 'Master the algorithmic trade-offs, atomic Redis execution, and failure modes:',
    deepDives: [
      {
        id: 'rl-algo',
        number: '01',
        title: 'Which counting algorithm? Token Bucket vs Fixed & Sliding Windows',
        coreQuestion: 'Why does Fixed Window allow 2x traffic spikes at minute boundaries?',
        keyTakeaway:
          'Token Bucket is the API default because it allows controlled bursts with O(1) memory; Sliding Window Counter smooths edges cheaply.',
        paragraphs: [
          'Fixed Window Counter divides time into rigid buckets (12:00:00–12:00:59). If the limit is 100 req/min, a caller can fire 100 requests at 12:00:59 and another 100 requests at 12:01:00—pushing 200 requests in 1 second! Sliding Window Log solves this perfectly by storing every timestamp in a sorted set, but consumes gigabytes of RAM.',
          'Token Bucket gives us the best balance: just two numbers per key (tokens, last_refill_ms). On each request, we add (now - last_refill) × rate up to burst_capacity, then subtract 1. It naturally supports short legitimate bursts (e.g., loading a dashboard) while enforcing a strict long-term average.',
        ],
        comparisonHeaders: ['Algorithm', 'Memory / Key', 'Boundary Burst', 'Burst Friendly', 'Verdict'],
        comparisonRows: [
          { option: 'Fixed Window', howItWorks: 'Counter reset per minute/second', pros: 'Tiny (1 int)', cons: 'Allows 2x spike at edges', verdict: 'Avoid for strict APIs' },
          { option: 'Sliding Log', howItWorks: 'Sorted set of timestamps', pros: '100% exact', cons: 'O(N) memory per key', verdict: 'Only low-rate sensitive routes' },
          { option: 'Sliding Counter', howItWorks: 'Weighted avg of current + prev window', pros: 'O(1) memory, smooths edges', cons: 'Approximate (~0.01% error)', verdict: 'Great for edge/CDN counters' },
          { option: 'Token Bucket', howItWorks: 'Tokens + last timestamp, lazy refill', pros: 'O(1) memory, explicit burst cap', cons: '2 fields per bucket', verdict: 'Best default for API gateways' },
        ],
        simulatorId: 'rate-limiter-bucket',
      },
      {
        id: 'rl-lua',
        number: '02',
        title: 'Atomic Execution (Redis Lua + TIME) & Degrading Gracefully',
        coreQuestion: 'Why does GET-then-SET fail under 50 gateways, and what happens when Redis goes down?',
        keyTakeaway:
          'Run one EVALSHA script using Redis server TIME; wrap Redis in a 5 ms timeout + circuit breaker that degrades to local buckets.',
        paragraphs: [
          'If Gateway 1 and Gateway 2 both read tokens=1 simultaneously, both allow the request and write tokens=0—a classic lost update. Running a Lua script via EVALSHA inside single-threaded Redis makes read + refill + decrement + TTL atomic. Always read Redis’s own TIME inside the script rather than trusting gateway wall clocks, which drift.',
          'For hot keys (a single abusive IP hammering 200K req/s), cache a short "blocked_until" flag locally inside each gateway for 1–2 seconds after receiving a 429 so abusive floods never even reach Redis.',
          'Finally, if Redis hits timeouts (>5 ms) or trips a circuit breaker, do NOT take down your entire business API: switch non-critical routes to a conservative local in-memory bucket (fail-open/degraded) while failing closed on brute-force targets like /login or /otp/verify.',
        ],
        watchOut:
          'Never read from Redis read replicas for rate limiting: async replication lag allows attackers to spend the same tokens across replicas simultaneously.',
      },
    ],
  },
  section5: {
    intro: 'A clean two-plane architecture keeping checks under 2 ms p99:',
    diagramId: 'rl-fig1-overview',
    figureTitle: 'Final Distributed Rate Limiter System Stack',
    figureCaption: '50 Gateways run atomic EVALSHA scripts against 20 sharded Redis primaries, governed by etcd watches.',
    stackLayers: [
      { layer: 'Edge', component: 'WAF / CDN', responsibility: 'Absorbs volumetric L3/L4 floods before gateways.', failureModeHandling: 'Edge anycast absorption.' },
      { layer: 'Gateway', component: 'API Gateway Middleware', responsibility: 'Identity extraction, local hot-key shield, 429 headers.', failureModeHandling: 'Circuit breaker -> local bucket fallback.' },
      { layer: 'State Store', component: 'Redis Cluster (20 Primaries)', responsibility: 'Atomic Lua token bucket + lazy refill + TTL.', failureModeHandling: 'Primary failover via Sentinel/Cluster; no replica reads.' },
      { layer: 'Control Plane', component: 'Rules API + etcd', responsibility: 'Validated, shadowed, versioned rule updates.', failureModeHandling: 'Last-known-good rules remain pinned in gateway RAM.' },
    ],
    finalChecklist: [
      'Token bucket in Redis via single atomic EVALSHA using Redis TIME',
      'Local gateway blocked-until cache stops hot-key abuse from melting Redis',
      '5 ms timeout + circuit breaker -> local fallback (fail-closed on /login)',
      '429 responses include jittered Retry-After + X-RateLimit-* headers',
    ],
  },
  section6: {
    intro: 'Expectations across engineering levels:',
    levels: [
      { level: 'Mid-Level', roleTag: 'L4', focus: 'Algorithm & Placement', mustCover: ['Gateway placement', 'Token bucket vs fixed window', '429 + Retry-After'], differentiator: 'Explains why local gateway counters fail across 50 instances.' },
      { level: 'Senior', roleTag: 'L5', focus: 'Atomicity & Resilience', mustCover: ['Redis Lua EVALSHA atomicity', 'Redis TIME vs clock skew', 'Fail-open vs fail-closed per route'], differentiator: 'Catches multi-rule token refund and hot-key local blocking.' },
      { level: 'Staff', roleTag: 'L6+', focus: 'Multi-Region & Rollout Safety', mustCover: ['Shadow mode + validation before enforcing rules', 'Regional quota splitting + 10s rebalance', 'Cost-based weighted tokens'], differentiator: 'Designs for zero-downtime rule mistakes and thundering-herd jitter.' },
    ],
  },
  section7: {
    intro: 'High-signal follow-up probes:',
    followUps: [
      {
        question: 'What if requests have wildly different costs (e.g., /ping vs /export-csv)?',
        whyAsked: 'Tests weighted rate limiting.',
        answer: 'Pass cost=N into the Lua script (1 for /ping, 25 for /export-csv). Token buckets natively support deducting arbitrary token weights with zero structural change.',
        keyTradeOff: 'Requires estimating endpoint costs upfront.',
      },
      {
        question: 'How do you handle 3 active regions without cross-ocean RTT on every request?',
        whyAsked: 'Tests geo-distributed consistency vs latency.',
        answer: 'Split the customer’s 300 req/s quota locally (100 per region) and run an async 10-second control loop that shifts unused quota toward whichever region is actually receiving traffic.',
        keyTradeOff: 'Tiny temporary overshoot during rapid regional shift, zero cross-region latency on the hot path.',
      },
    ],
  },
  section8: {
    intro: 'Pace your 45-minute walkthrough cleanly:',
    timePlan: [
      { window: '00–05 min', phase: 'Scope', whatToSay: 'Clarify identity (API key > user > IP), 1M checks/s, <10 ms p99, and global vs regional.' },
      { window: '05–15 min', phase: 'HLD', whatToSay: 'Put limiter inside API Gateway + sharded Redis Cluster + etcd watch control plane.' },
      { window: '15–35 min', phase: 'Deep Dives', whatToSay: 'Token Bucket vs Fixed Window 2x bug, atomic EVALSHA Lua, hot-key shielding, and Redis failure fallback.' },
      { window: '35–45 min', phase: 'Safety & Ops', whatToSay: 'Rule validation, shadow mode, jittered Retry-After, and monitoring limited %.' },
    ],
    whiteboardChecklist: [
      { index: '01', text: 'Gateway middleware (no extra service hop); identity = API key > User > IP/64' },
      { index: '02', text: 'Token Bucket via 1 atomic Redis EVALSHA using Redis TIME + lazy refill + TTL' },
      { index: '03', text: 'Local blocked-until cache for hot abusive keys + 5ms breaker -> local fallback' },
      { index: '04', text: 'Rules API -> etcd watch -> shadow mode before enforce; 429 + jittered Retry-After' },
    ],
  },
  section9: {
    intro: 'Test your instincts on the key rate limiter invariants:',
    questions: [
      {
        id: 'rlq-1',
        prompt: 'With a fixed 1-minute window of 100 requests, how can a client push 200 requests through in ~1 second?',
        options: [
          { label: 'A', text: 'By sending 100 requests at 12:00:59 and 100 at 12:01:00 across the window edge' },
          { label: 'B', text: 'By omitting the User-Agent header' },
          { label: 'C', text: 'By using HTTP/2 multiplexing' },
          { label: 'D', text: 'By retrying 429s immediately' },
        ],
        correctIndex: 0,
        explanation: 'Fixed windows reset cleanly at boundary ticks, allowing double the quota across two adjacent seconds.',
      },
      {
        id: 'rlq-2',
        prompt: 'Why must the token refill & decrement happen inside a Redis Lua script instead of GET followed by SET?',
        options: [
          { label: 'A', text: 'Lua compresses integers smaller than JSON' },
          { label: 'B', text: 'Two gateways reading concurrently would both see 1 token remaining and both allow the request (lost update)' },
          { label: 'C', text: 'Redis does not support GET on integer keys' },
          { label: 'D', text: 'Lua scripts replicate synchronously across regions' },
        ],
        correctIndex: 1,
        explanation: 'Redis executes a Lua script atomically without interleaving other commands, eliminating read-modify-write races across 50 gateways.',
      },
      {
        id: 'rlq-3',
        prompt: 'Redis becomes unreachable. What is the right policy for /login vs /products?',
        options: [
          { label: 'A', text: 'Fail open on both' },
          { label: 'B', text: 'Fail closed on both' },
          { label: 'C', text: 'Fail closed on /login (stop credential stuffing); fail open or use local fallback on /products' },
          { label: 'D', text: 'Queue requests in Redis until it recovers' },
        ],
        correctIndex: 2,
        explanation: 'Security-critical endpoints fail closed to stop brute-force attacks; revenue/read endpoints degrade to a local bucket so customers stay served.',
      },
    ],
  },
  conceptsUsed: ['Token Bucket', 'Atomic Lua (EVALSHA)', 'Circuit Breakers', 'Control vs Data Plane'],
};
