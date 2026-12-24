# NPCinator shared-release evidence

## Published shared release — 24 December 2026

- Release: [NPCinator v0.2.0 — Shared release](https://github.com/rolandneilands/NPCinator/releases/tag/v0.2.0).
- Tagged source: [`fcf91df49b1aa508e13860971218b28637187bc2`](https://github.com/rolandneilands/NPCinator/commit/fcf91df49b1aa508e13860971218b28637187bc2).
- Deployment: [npcinator.com](https://npcinator.com/) served build `fcf91df` from the [published Netlify deploy](https://app.netlify.com/projects/npcinator/deploys/6b2cdbb8794c2967611e4f56) when the tag was verified. The tag points to the merge of the [acceptance and credits PR](https://github.com/rolandneilands/NPCinator/pull/28).
- Verification: [Build and Chromium](https://github.com/rolandneilands/NPCinator/actions/runs/51547415029/job/159310872918) and the Netlify Deploy Preview passed for the acceptance PR. A local production build of the tagged source passed 347 unit tests and found zero dataset duplicates. The iPad Safari and VoiceOver check and the performance comparison used the revisions recorded below.
- Build and verification commands: see the [development workflow](../../AGENTS.md) and [README](../../README.md). The [case study](case-study.md) preserves the engineering and delivery history.

### Tagged release captures

The following captures were produced from a local build of the tagged source
using the seeded Chromium capture script. All three viewports showed three
cards and reported no horizontal overflow. Physical iPad checks are recorded
separately below.

- [Mobile portrait, 390 × 844](screenshots/v0-2-0-fcf91df/mobile-portrait-cards.webp)
- [Tablet landscape, 1366 × 1024](screenshots/v0-2-0-fcf91df/tablet-landscape-cards.webp)
- [Desktop, 1440 × 900](screenshots/v0-2-0-fcf91df/desktop-cards.webp)
- [Capture metadata](screenshots/v0-2-0-fcf91df/metrics.json)

## Fork release baseline — 23 December 2026

- Application version: `0.2.0`
- Source revision: [`820f80b` on the fork](https://github.com/rolandneilands/NPCinator/commit/820f80b5f2ea60b6aba7479ad19aa227f63df1de)
- Production: verified that [npcinator.com](https://npcinator.com/) served the `820f80b` build on 23 December 2026.
- Scope: the refreshed mask and responsive header, owned-sourcebook filtering for ancestry, class, and rules-dependent challenges, the free 2014 SRD preset, and numbered card references.
- [Footnotes PR verification](https://github.com/rolandneilands/NPCinator/actions/runs/51291650230) passed with 322 unit and 48 Chromium tests. A local run of `npm run test:pwa:build` using the same application source passed all 20 PWA lifecycle tests in Chromium 158.
- The build still reports Vite's `inlineDynamicImports` deprecation warning.

### Fork visual captures

These seeded Chromium captures use the production build from the fork baseline.
No horizontal overflow was measured in the three viewports. The capture metadata
records the browser, viewport sizes, seed, and displayed build identifier.

- [Mobile portrait, 390 × 844](screenshots/fork-820f80b/mobile-portrait-cards.webp)
- [Tablet landscape, 1366 × 1024](screenshots/fork-820f80b/tablet-landscape-cards.webp)
- [Desktop, 1440 × 900](screenshots/fork-820f80b/desktop-cards.webp)
- [Capture metadata](screenshots/fork-820f80b/metrics.json)

### Fork performance follow-up

The next merged revision, [`77c7a1a`](https://github.com/rolandneilands/NPCinator/commit/77c7a1afa589a15d3e7ff5d9635d75eacf00fb87),
was verified on production on 23 December 2026. In the local Chromium
benchmark, median First Contentful Paint was 96 ms. The slowest Scry and
re-roll samples were 34.1 ms and 32.5 ms, respectively, across collections
of up to 100 NPCs. [Performance baseline and raw results](../ux/performance-history.md#fork-baseline-at-77c7a1a)

### Production iPad Safari and VoiceOver acceptance — 24 December 2026

The maintainer confirmed that the following checks passed on a physical iPad
using Safari and VoiceOver against [npcinator.com](https://npcinator.com/).
Production was verified at [`a527aa2`](https://github.com/rolandneilands/NPCinator/commit/a527aa2b2f4eaac95f6c8b24ee7379fac18554ab),
the merge of [PR #25](https://github.com/rolandneilands/NPCinator/pull/25).

- Added a nickname and title to an existing card, heard the control labels,
  and verified focus followed the control after adding. The name survived
  a refresh.
- Applied **Free rules only**, generated a card, and verified that the
  superscript numbers were readable and matched the references in the
  copied text.

VoiceOver links from superscripts to references remain deferred.

### Shared-release candidate performance

The candidate at `49175ed` was measured alongside a rerun of the earlier
fork baseline on the same runner. Median first paint was 100 ms. With up
to 100 NPCs, the slowest measured Scry and goal re-roll took 34.3 ms and
48.4 ms respectively, below the 100 ms investigation threshold. Median
cold-load transfer grew by 3,447 bytes. [Results and raw measurements](../ux/performance-history.md#shared-release-candidate-at-49175ed)

### Shared-release acceptance review — 24 December 2026

- **Scope.** The 2014 NPC generator, sourcebook selection, numbered references
  and optional name parts are implemented. The [roadmap](../product/roadmap.md#b9--import-and-export)
  records the decision to defer structured interchange and continue using
  clipboard text and browser collection recovery.
- **Verification.** Production served build
  [`da024ce`](https://github.com/rolandneilands/NPCinator/commit/da024cee7eba85b60b1fc374d38236fee0bb4852).
  [PR #27 verification](https://github.com/rolandneilands/NPCinator/actions/runs/51543987949)
  passed after correcting the completeness test for intentionally missing
  name parts. The iPad Safari and VoiceOver pass and the candidate performance
  comparison are recorded above. The visual captures above identify the earlier
  build they represent.
- **Credits and notices.** The production credits name both contributors,
  acknowledge Wizards, identify SRD 5.1 and its Creative Commons licence, and
  credit Character and Marwan Aridi. The five shipped font notice and credit
  files matched the repository copies. The
  [attribution inventory](../attribution.md) now includes nicknames and titles.
  The credits link to the active fork and its attribution inventory. Existing
  contributor copyright and third-party notices continue to apply.
- **Recorded exceptions.** VoiceOver links from superscripts to references
  remain deferred. The Vite service-worker build still emits its existing
  `inlineDynamicImports` deprecation warning. The performance comparison is
  a local Chromium measurement. The published tag and deployment are recorded above.

## Historical portfolio candidate verification

- Application version: `0.2.0`
- Candidate revision: [`fa64a3c7137ee8b6613bfa11004df8cb8a8ccce5`](https://github.com/Wraith908/personal-website/commit/fa64a3c7137ee8b6613bfa11004df8cb8a8ccce5)
- Production: [npcinator.com](https://npcinator.com/) displayed build `fa64a3c` on 8 December 2026.
- Verification: `npm run verify` in Codespaces on 8 December 2026. All 10 stages passed in 150.4 seconds.
- Tests: 314 unit, 46 Chromium browser, and 20 PWA lifecycle. All 380 passed.
- Dataset validation: zero duplicates.
- Build: the production build and both PWA test builds passed. Vite reported an `inlineDynamicImports` deprecation warning.

The automated accessibility audit reported zero violations across
five tested views. Manual colour-contrast checks remain open.
The Chromium run provides automated coverage. Physical iPad Safari
and VoiceOver results are tracked separately.

## Performance verification

Measured on 8 December 2026 at clean revision
[`61a02d9`](https://github.com/Wraith908/personal-website/commit/61a02d9cc6681004c0be9fbd47b4c85a7124a670)
using `npm run performance:baseline`. Compared with the
[5 December benchmark](../ux/performance-history.md#64e3c4b--final-pwa-performance-verification)
at `61210a2`.

| Metric                          |    5 December |    8 December |
| ------------------------------- | ------------: | ------------: |
| Raw production assets           |    644.34 KiB |    648.34 KiB |
| Gzip production assets          |    377.35 KiB |    378.09 KiB |
| Brotli production assets        |    362.39 KiB |    362.86 KiB |
| Cold-load resource transfer     | 277,619 bytes | 278,376 bytes |
| First contentful paint, median  |        212 ms |        188 ms |
| First contentful paint, maximum |        232 ms |        320 ms |
| Slowest generation sample       |       85.7 ms |       60.4 ms |
| Slowest re-roll sample          |       49.6 ms |       35.3 ms |

No material regression was observed in the local benchmark.
All sampled interactions stayed below 100 ms. The cold-load
median improved, with one slower sample.

Both runs used Chromium 159.0.8154.6, a 1440×900 viewport,
seed 604 and five samples, on different Codespaces CPU models.
These are synthetic local measurements with service workers blocked
and reduced motion enabled. Production Lighthouse and physical-device
performance remain separate checks.

## Visual and iPad Safari verification

[Release screenshots](screenshots/release-0-2-0/) show the empty
mobile view and populated mobile, tablet and desktop layouts.
[Capture metadata](screenshots/release-0-2-0/metrics.json)
identifies Chromium build `1a85105` and records no horizontal
overflow across the five tested viewports.

The Revivify check passed on a physical iPad in Safari on build
`5947908`. The [Revivify screenshot](screenshots/release-0-2-0/ipad-safari-revivify.jpg)
records the state before restoration. The manual check confirmed
that Revivify returned the deleted NPC to its original position.

### VoiceOver on iPad Safari

Character type selection, Scry, first-name re-roll and deletion
passed on a physical iPad. Revivify initially restored the NPC
and moved focus correctly, but VoiceOver missed the confirmation.
The [follow-up change](https://github.com/Wraith908/personal-website/commit/e38323e7219c0eda4bc36dc864ee2888850dab0b)
adds the confirmation to the focused Delete button's accessible
name until focus leaves it. The iPad retest passed.

### Verification after the VoiceOver fix

`npm run verify` passed all 10 stages in Codespaces on revision
`3e4fcde384fa953a84484748b751c390693e2a84`, including the build,
Chromium regression tests and PWA lifecycle tests.

### Contrast and pointer verification

NPC body text and metadata were checked against both card
background gradient endpoints. Banish All hover text contrast
improved from 4.25:1 to 6.56:1 by using ivory text on blue.
Scry and Banish All hover feedback passed a manual check on
iPad Safari.

### Final candidate verification

`npm run verify` passed all 10 stages in Codespaces on revision
`4bdcdd9776fa54e1125c2d3a1ce42a492257cd44`, including the production
build, Chromium regression tests and PWA lifecycle tests.

### Monthly production compatibility

[GitHub Actions run 48543792823](https://github.com/Wraith908/personal-website/actions/runs/48543792823)
used the test suite from `4bdcdd9` against `npcinator.com` in
Chromium, Firefox and WebKit. The run passed with 136 tests
passed, 2 skipped and 0 failed. The production build ID was
not recorded in the run log.

### Repository handover scope

The [NPCinator fork](https://github.com/rolandneilands/NPCinator)
is the active development repository. Both contributors have
write access. [npcinator.com](https://npcinator.com/) serves
production builds from the fork's `main` branch.

The [original repository](https://github.com/Wraith908/personal-website)
holds the shared portfolio reference. The
[portfolio demo](https://npcinator-v1.netlify.app/) serves version
`0.2.0` from revision
[`9d5bfa5`](https://github.com/Wraith908/personal-website/commit/9d5bfa5053b7658ab112db7c862249e00edefdc6).

Preserve the existing copyright, licence notices and attribution.
