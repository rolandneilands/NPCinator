# Performance regression history

Reference baseline: performance-baseline.md

## 6.4e.3a — Collection session preservation

Date: 4 December 2026

Source commit: 70a76b1 (modified working tree).

### Production assets

| Metric       | Baseline KiB | Current KiB |
| ------------ | -----------: | ----------: |
| Raw total    |       630.37 |      633.66 |
| JavaScript   |       324.71 |      327.69 |
| CSS          |        16.64 |       16.95 |
| Fonts        |       261.97 |      261.97 |
| Gzip total   |       374.42 |      375.49 |
| Brotli total |       359.74 |      360.69 |

### Loading performance

| Metric         | Median ms | Min ms | Max ms |
| -------------- | --------: | -----: | -----: |
| DOM ready      |      53.1 |     50 |   82.1 |
| Page load      |      53.2 |     50 |   82.2 |
| FCP            |       164 |    152 |    256 |
| Font readiness |     148.8 |  140.9 |  231.8 |

Resource transfer: 275995 bytes.

### Collection performance

| NPCs | Generate ms | Re-roll ms | Elements | Heap MiB |
| ---: | ----------: | ---------: | -------: | -------: |
|    1 |        32.2 |       32.1 |      131 |     4.18 |
|   10 |        31.9 |       32.0 |      626 |     4.09 |
|   50 |        32.2 |       28.8 |     2826 |    10.34 |
|  100 |        33.1 |       22.4 |     5576 |    17.03 |

Maximum generation sample: 50.9 ms.
Maximum re-roll sample: 32.3 ms.

### Outcome

Accepted against the performance baseline.

- Production asset growth is approximately 0.52%.
- Interaction performance remains consistent
  across tested collection sizes.
- DOM element counts remain unchanged.
- Increased heap usage at 100 NPCs warrants
  monitoring but not immediate optimisation.
- Synchronous session saving is retained.
- No additional performance optimisation required.

Measurements are synthetic and subject to runtime
variability. Restoring a populated collection and
real-device storage performance were not separately
benchmarked.

## 6.4e.3c.4b — Final PWA performance verification

Date: 5 December 2026

Source commit: 61210a2 (clean working tree).
Production deployment: main@61210a2.

Environment: Chromium 159.0.8154.6, Node 24.22.2,
Linux x64, AMD EPYC 9V74, two logical CPUs,
1440x900 viewport, seed 604, five samples.

### Production Lighthouse

| Metric                   | Original | Current |
| ------------------------ | -------: | ------: |
| Performance              |       98 |      97 |
| Accessibility            |      100 |     100 |
| Best Practices           |      100 |     100 |
| SEO                      |      100 |     100 |
| PWA                      |      100 |     100 |
| First Contentful Paint   |    1.4 s |   1.4 s |
| Largest Contentful Paint |    2.3 s |   2.3 s |
| Speed Index              |    1.5 s |   1.6 s |
| Time to Interactive      |    2.3 s |   2.4 s |
| Total Blocking Time      |    60 ms |   70 ms |
| Cumulative Layout Shift  |    0.004 |   0.004 |
| Total deployment time    |     58 s |    62 s |

Current build time: 63 seconds.

### Production assets

| Metric       | Previous KiB | Current KiB |
| ------------ | -----------: | ----------: |
| Raw total    |       633.66 |      644.34 |
| JavaScript   |       327.69 |      335.55 |
| CSS          |        16.95 |       19.76 |
| Fonts        |       261.97 |      261.97 |
| Gzip total   |       375.49 |      377.35 |
| Brotli total |       360.69 |      362.39 |

Raw production assets increased by 1.69%
since the previous benchmark and 2.22%
since the original baseline.

### Loading performance

| Metric         | Median ms | Min ms | Max ms |
| -------------- | --------: | -----: | -----: |
| DOM ready      |      84.2 |   76.1 |   91.9 |
| Page load      |      84.2 |   76.1 |   91.9 |
| FCP            |       212 |    200 |    232 |
| Font readiness |     188.1 |  177.3 |  198.8 |

Resource transfer: 277619 bytes.

### Collection performance

| NPCs | Generate ms | Re-roll ms | Elements | Heap MiB |
| ---: | ----------: | ---------: | -------: | -------: |
|    1 |        32.0 |       32.1 |      145 |     3.00 |
|   10 |        32.2 |       32.1 |      641 |     6.22 |
|   50 |        32.4 |       17.6 |     2841 |    11.38 |
|  100 |        29.0 |       28.4 |     5591 |    18.89 |

Maximum generation sample: 85.7 ms.
Maximum re-roll sample: 49.6 ms.

### Outcome

Accepted against the established performance
baseline and investigation thresholds.

- Durable backup, recovery, diagnostics and conflict
  management have not introduced material measured
  interaction regressions.
- All measured interactions remain below 100 ms.
- DOM growth remains linear with a small fixed
  increase in application-level elements.
- Production FCP, LCP and layout shift are unchanged.
- Heap usage at 100 NPCs has increased by 1.86 MiB
  since the previous benchmark.
- Retain synchronous collection persistence.
- No additional performance optimisation required.
- Retain milestone-based performance monitoring.

### Limitations

Local measurements remain synthetic and
environment-dependent.

Service workers and animations are excluded
from local interaction measurements.

Populated collection restoration and real-device
storage performance are not separately benchmarked.

Heap samples do not establish retained memory
consumption or the presence of memory leaks.

Production Lighthouse results are synthetic
measurements rather than field Core Web Vitals.

### Verification baseline

- 293 unit tests.
- 46 Chromium browser tests.
- 20 PWA lifecycle tests.
- 359 functional tests in total.
- 60 repeated PWA lifecycle test executions.
- Offline acceptance completed on iPad and iPhone.

PWA development is accepted for closure.

## Fork baseline at 77c7a1a

Measured on 23 December 2026 from the verified source tree at
[`77c7a1a`](https://github.com/rolandneilands/NPCinator/commit/77c7a1afa589a15d3e7ff5d9635d75eacf00fb87).
The production JavaScript bundle at npcinator.com also reported build `77c7a1a`.

The existing performance harness ran against a local production build in
Chromium 158.0.8127.0 and Node 24.24.0 on Linux x64. It used seed 604,
five samples, a 1440 × 900 viewport, reduced motion, and blocked service
workers. The archive runner supplied the verified revision to the harness.
[Raw measurements and environment](performance/fork-77c7a1a.json)

| Metric                                  |     Result |
| --------------------------------------- | ---------: |
| Production assets, raw                  | 696.68 KiB |
| Production assets, gzip estimate        | 420.40 KiB |
| Production assets, Brotli estimate      | 404.27 KiB |
| Cold-load resource transfer             |  295,258 B |
| Cold-load First Contentful Paint median |      96 ms |
| Cold-load First Contentful Paint range  |  76–160 ms |
| Slowest Scry sample                     |    34.1 ms |
| Slowest re-roll sample                  |    32.5 ms |

| NPCs | Median Scry | Median re-roll | DOM elements | JS heap sample |
| ---: | ----------: | -------------: | -----------: | -------------: |
|    1 |     31.7 ms |        32.0 ms |          160 |       3.48 MiB |
|   10 |     31.9 ms |        32.0 ms |          699 |       4.85 MiB |
|   50 |     32.2 ms |        30.8 ms |        3,121 |      18.13 MiB |
|  100 |     32.0 ms |        28.2 ms |        6,142 |      32.72 MiB |

All measured interactions stayed below the 100 ms investigation threshold.
Compared with the 8 December candidate figures, the raw production asset set
grew by 48.34 KiB and the local cold-load transfer by 17,659 bytes.
The historical browser and runner differ, so treat the timing and heap figures
as a new comparison baseline. These measurements do not establish iPad
performance, field Core Web Vitals, or retained memory.

## Shared-release candidate at 49175ed

Measured on 24 December 2026. The candidate
[`49175ed`](https://github.com/rolandneilands/NPCinator/commit/49175ed4f804cf710eab5ccd36e0cabf26c6367c)
adds the iPad acceptance record to the application source tested on production
at `a527aa2`. The earlier fork baseline `77c7a1a` was rebuilt and measured
immediately before the candidate on the same Linux x64 runner, using
Chromium 158.0.8127.0 and Node 24.24.0.

The existing harness used seed 604, five samples, a 1440 × 900 viewport,
reduced motion and blocked service workers. For this archive-based run,
the harness used the verified Git revisions and an explicit Chromium
executable. The measurement logic was identical for both revisions.
[Baseline rerun raw results](performance/fork-77c7a1a-repeat.json) ·
[Candidate raw results](performance/fork-49175ed.json)

| Metric                                  | Baseline rerun |  Candidate |
| --------------------------------------- | -------------: | ---------: |
| Production assets, raw                  |     696.68 KiB | 711.16 KiB |
| Production assets, gzip estimate        |     420.40 KiB | 423.77 KiB |
| Production assets, Brotli estimate      |     404.34 KiB | 406.97 KiB |
| Cold-load resource transfer             |      295,259 B |  298,706 B |
| Cold-load First Contentful Paint median |         108 ms |     100 ms |
| Cold-load First Contentful Paint range  |      92–136 ms | 100–120 ms |
| Slowest Scry sample                     |        32.9 ms |    34.3 ms |
| Slowest goal re-roll sample             |        32.0 ms |    48.4 ms |
| DOM elements with 100 NPCs              |          6,142 |      6,563 |

Cold-load transfer rose by 3,447 bytes (1.2%). First-paint ranges overlapped.
The slowest goal re-roll was at 50 NPCs, and all measured interactions stayed
below the 100 ms investigation threshold. At 100 NPCs, candidate median
Scry and goal re-roll were 32.5 ms and 19.7 ms respectively. The DOM had
421 more elements at that size. These local synthetic results cover Scry and
goal re-roll responsiveness. Physical iPad acceptance is recorded separately,
and field Core Web Vitals require field data.
