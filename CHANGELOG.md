# Changelog

## 2026-12-16 -- Grouped Step 3 insights by actionability

- Split selection insights into "Needs review" and "Looks fine" sections using explicit per-insight classifications.
- Renamed Step 3 to "Review Metrics," changed the Step 2 navigation label to "Review," clarified the step subtitle, and removed the unused Step 3 export controls and their implementation.
- Extracted the roadmap PDF exporter into its own script while preserving its existing rendering and pagination logic.
- Unified peer adoption calculations across the metric detail modal, Step 2 comparisons, and roadmap cards.
- Centralized profile question labels across cohort summaries, ranking explanations, roadmap gate messages, and Step 3 insights; display wizard answer labels in exclusion reasons.
- Added roadmap-style effort, duration, and provenance pills to metric recipes, clarified prerequisite and gate messages, and shortened peer-adoption labels on roadmap slots.

## 2026-12-14 -- Made Step 3 selection insights profile-aware

- Replaced catalogue-only advice with insights for roadmap capacity and type balance, profile-goal alignment, bandwidth and effort, gate overrides, and peer adoption; clarified catalogue mentions versus peer tracking.

## 2026-12-14 -- Added profile-ranked suggestions to Step 1

- Added a collapsible, scrollable panel of profile-ranked metrics, styled like the roadmap's ranking cards with ranks and inline score breakdowns.
- Added Q6-specific AI focus suggestions to Step 1 in a tab alongside profile-ranked recommendations.
- Unified shortlist highlighting across every metric list, and restored it in Step 2's peer-adoption rows where the benchmark rewrite had dropped it.
- Reworked Step 2 into side-by-side columns: what peers track, and how your own shortlist compares, including metrics no peer tracks.
- Grouped the benchmark filters into cohort and optional narrowing, with labels and choices matching the wizard.
- Added a "Show all peers" action, inline peer counts on every row, and a prominent matching-peer count.

## 2026-12-13 -- Rebalanced mock cohort benchmarks

- Generate 2,000 reproducible profiles with weighted wizard answers, real metric IDs, and popularity ranked by company counts.
- Use release frequency, bandwidth and goal as the base cohort; technical capacity, team participation and friction become optional narrowing filters.
- Remove the unsupported organization-size filter.
- Show peer counts with the percentages, shorten the tooltips, and identify the figures as seeded synthetic profiles.

## 2026-12-13 -- Simplified the newcomer journey


- One linear journey, one role. Removed the Practitioner and Researcher entry paths, Skip wizard, Change role, the quick-question flow, the classic
comparison and its saved comparisons, the step 3 Compass PDF export, and
compareMode. The Newcomer card now leads directly into mandatory profiling.
- Redesigned the profile around outcome goal, friction, time available, setup willingness, developer participation, AI focus and release frequency, each with a "Not sure" option that never excludes metrics.
- Replaced the double-counted gate notice with full-catalogue totals, a
per-reason breakdown and a link back to the profile answers.
- Increased goal scoring, ranked up to three friction priorities, and kept zero-score metrics in recommendations.
- Added live remaining-metric counts to the setup and developer-participation gate options.

## 2026-12-09 -- Unified the newcomer journey

- Moved context profiling before the four-step journey and removed the newcomer shortcuts to the roadmap.
- Require a confirmed, nonempty shortlist before generating a roadmap, with profile-based capability gates in Explore.
- Apply newcomer profile answers to Compare benchmarks automatically, with a reset action after manual filter changes.
- Keep all four journey steps visible throughout, including the role and profile screens, and let the roadmap be previewed before confirmation.
- Reset newcomer shortlist state when a new profile starts or on reload, returning to role selection; shared shortlists are restored after profiling and labelled in Explore.

Deleted:
- the fast track from profiling straight to the roadmap
- the shortlist bypass and setShortlistRankingResults(), including its
  fabricated all-zero score breakdown
- the "Profile my context" role card and the newcomer "Answer a few
  questions" survey, with its intermediate choice screen
- the "Randomize & Skip" control
- roadmapHasContextRanking and contextProfilingState.shortlistOnly
- the roadmap-embedded profiling transition view and its styles

## 2026-11-29 -- Context ranking and roadmap improvements

- Added ordered technical-capacity and team-participation gates to context rankings, with explicit exclusions and notices when a collection type is fully gated.
- Refined roadmap cards and Ranking Results with consistent collection-type chips, focused score breakdowns, and aligned score badges.
- Added accessible score explanations and a shared ranking-help modal with guidance on filters, scoring, tie-breakers, and roadmap placement, available from Backlog, Ranking Results, and My Answers.
- Moved the collection-type chip to the end of Backlog card metadata.
- Replaced the user-facing “Step 0” reference with the visible context-profile wizard name.

## 2026-11-27 -- Prevented metrics from being dropped for optional blanks

- Added AI-generated Implementation Recipes to each metric for testing.
- Preserved metrics with empty synonyms and limited row filtering to required fields in both Excel sheets.
- Added per-row drop details and an implementation/provenance summary to parser output.
- Clarified shortlist-only roadmap labels and intro copy, and hid uncomputed ranking scores and breakdowns when no context profile was completed.
- Hid assumed capacity budgets and capacity indicators from shortlist-only roadmaps.
- Resolved Cardsort group labels for shortlist-only Ranking Results cards.
- Resolved chart-selected shortlist metrics' Cardsort groups from the catalog by metric ID.
- Added the Actionable Roadmap as a fourth welcome-screen step and clarified the preceding shortlist-review step.

## 2026-11-23 -- Added My Answers tab and fixed roadmap profiling inconsistencies

- Added a read-only "My Answers" tab to Step 4 so completed context-profile answers can be reviewed without restarting the wizard, styled to match the profiling wizard and sized for the narrow side panel.
- Removed the duplicate custom tooltip on the disabled "Use my context" button, leaving only the native browser tooltip.
- Standardized Moderate bandwidth to 24h/month across the wizard, roadmap capacity and cohort matching, via a shared bandwidth-tier definition.
- Added distinct roadmap-profiling interstitial copy for the shortlist-based and catalogue-based flows, using the live shortlist count.
- Updated the dataset parser to emit nested implementation recipes from the Excel implementation columns.
- Added implementation provenance validation and warnings for incomplete recipe fields.
- Added provenance badges to Implementation Recipe tabs, with a warmer warning style for unreviewed AI-generated recipes.
- Added an explicit empty state for metrics without an implementation recipe.

## 2026-11-16 -- Benchmarking Feature Improvements
- Added an explicit “Use my context” action to apply completed Step 0 profile answers to Benchmark Comparison filters without changing their default “Any” state.
- Clarified adoption percentages as figures from the DevEx Compass dataset rather than claims about engineering teams generally.
- Kept “Use my context” clickable before profiling and added an inline explanation when no completed context profile exists.
- Reset Compare Metrics to a consistent empty state on every Step 2 entry and kept benchmark controls synchronized with that state.
- Made “Clear all filters” restore usable Quick and Custom comparison controls instead of forcing benchmark mode.

## 2026-11-15 -- Added Benchmark Comparison to Step 2

- Added cohort filters (org size, product context, goal, tech capacity, team participation, bandwidth, friction) with peer metric frequency rankings in Compare Metrics.
- Prefilled filters from completed profiling-wizard answers via a shared wizard-to-cohort field mapping; added a single "Any" friction option and one-click filter reset.
- Made Benchmark Comparison and Quick/Custom comparisons mutually exclusive, with reliable state clearing when switching between modes.
- Fixed Quick comparison deselection and full-cohort matching after clearing all filters.
- Highlighted metrics already in the user's shortlist within benchmark results.
- Reworked mock cohort data generation to use stable weighted (long-tail) metric popularity with goal/product-context boosts, plus a generator sanity summary of top adoption rates.
- Improved results readability: adoption bars, tracking tiers (highly/commonly/rarely tracked) with a collapsed rarely-tracked section, widened layout, and increased row/bar sizing.

## 2026-11-09 -- UX Work on Roadmap and Wizard Screens
Enabled excluded metric details

    Made excluded Ranking Results cards open the metric detail pop-up while keeping them outside the editable backlog and roadmap.

Clarified ranking exclusions and score semantics

    Made exclusion explanations visible in Ranking Results and added distinct semantic colors for difficulty, collection type, category, and active or zero subscores.

Harmonized ranking results interactions

    Renamed the roadmap ranking tab to Ranking Results, made ranked metric cards open their details, and aligned ranking pills with the roadmap chip design.

Added excluded metrics to ranking transparency

    Added muted Ranking tab entries for metrics excluded by tracking preferences, missing tracking metadata, or zero contextual match without adding them to the editable roadmap backlog.

Harmonized adoption benchmark styling

    Matched the metric details modal adoption benchmark pill to roadmap cards and moved cohort context into its hover tooltip.

Improved roadmap cards and profiling flow

    Reworked roadmap card metadata into readable recommendation, collection difficulty, adoption, and time-estimate pills with explanatory tooltips.

    Removed title truncation from roadmap cards and made single-select profiling questions advance automatically while retaining the friction multi-select step.

## 2026-11-08 — Added benchmark details to metric pop-ups

- Added the adoption percentage and cohort description to the metric detail pop-up when mock cohort data is available.

## 2026-11-08 — Added adoption benchmark badges

- Loaded mock cohort data during app initialization and added benchmark badges with native tooltips to roadmap metric cards.
- Added graceful fallback behavior so badges remain hidden when cohort data is unavailable.

## 2026-11-04 — Added roadmap implementation playbook export

- Added phase-grouped implementation recipes below the roadmap statistics and included them as readable appendix pages in roadmap PDF exports.
- Resolved implementation recipes from the canonical metric records when roadmap ranking copies omit recipe data.
- Matched the playbook styling to the roadmap statistics widget and tightened PDF pagination around metric cards.

## 2026-11-04 — Added tabbed metric detail recipes

- Split metric detail pop-ups into Context & Evidence and Implementation Recipe tabs, with stage-aware defaulting and scrollable recipe content.

## 2026-11-02 — Added roadmap context profile entry point

- Added a direct context-profile action to the roadmap empty state.

## 2026-11-02 — Exposed roadmap step navigation

- Made Step 4 visible in the titlebar, connected it to shortlist-based generation, and added guidance when no roadmap data is available.

## 2026-11-02 — Fixed roadmap profiling transition layout

- Hid the transition message outside profiling, restored scrolling for longer profiling questions, and kept the Roadmap step active.

## 2026-11-02 — Decoupled roadmap profiling transition

- Kept Step 3-to-Step 4 profiling on the Roadmap step while replacing the chart with a clean transition state and removing the Step 1 blur.

## 2026-11-02 — Connected shortlist review to roadmap generation

- Added conditional roadmap generation from Step 3, scoped context ranking to shortlisted metrics, and routed remaining shortlisted metrics into the roadmap backlog.

## 2026-11-02

**User Flow & Onboarding**

* Added a choice for newcomers between guided metric questions and the 6-question context wizard.
* Streamlined the wizard to generate the roadmap instantly, moving the full ranking list to a new sidebar tab.
* Added a guided introductory overlay before revealing the generated roadmap.

**Roadmap UI & State Management**

* Relocated all roadmap actions (Export, Reset, Redo) to a unified top bar and refined overall layout spacing.
* Upgraded phase and metric "Owner" fields to a shared, single-click dropdown that syncs across the roadmap.
* Reconciled the global shortlist state to strictly mirror active roadmap slots during initial generation, drag-and-drop, and page refreshes.

**PDF Export Enhancements**

* Implemented a dedicated 1-page landscape export for the roadmap view.
* Fixed canvas rendering bugs: corrected squished text, preserved title ellipses, hid empty placeholders, and used DOM clone-swapping to prevent owner input text from clipping at the baseline.

## 2026-10-30 — Added wizard-generated 90-day roadmap

- Added a gated fourth step that turns context-profile ranking results into a three-phase roadmap with time budgets, phase owners, fixed qualitative and quantitative slots, backlog handling, and drag-and-drop placement.
- Added backlog filters, visual capacity tracking with overflow warnings, global balance alerts, and reliable cleanup when returning to Explore metrics.
- Refined roadmap statistics with stacked capacity segments, clearer balance warnings, and slot-only metric owner fields.
- Polished warning spacing and bounded capacity overflow visualization.
- Rounded warning cards and restored absolute capacity scaling against the full roadmap budget.
- Added dynamic capacity scaling with a budget-limit marker and crossover green/red metric segments.
- Fixed the budget marker overlay so it no longer obscures capacity segments.

## 2026-10-19 — Added context profiling and ranked metric candidates

- Added a six-question context profiling option to onboarding, scoring eligible metrics against goals, friction area, collection preference, bandwidth, and consensus.
- Added AI-metric exclusion when AI tools are not being tracked, plus a ranked results view with score breakdowns and metadata.

## 2026-07-27 — Repo folders renamed: `compass/` and `dataset/`

- Renamed `dashboard/` to `compass/` and `metrics and parser/` to `dataset/` (no more space in the path). Purely a repo-layout change: the deployed site is unaffected, since `compass/`'s contents are uploaded to the web root as before.
- Updated `generate_seo_pages.py` (its `COMPASS_DIR` path constant), `.gitignore`, `CLAUDE.md`, and both READMEs to match. Entries below this one refer to the old folder names.

## 2026-07-13 — Usable on tablets and small laptops; graceful phone message

- Below 768px (phones), the app now shows a short "best viewed on a larger screen" message instead of a broken layout, since the sunburst and side-by-side comparison need a wider screen. All iPads and larger pass through to the full app.
- On tablets and small laptops (up to 1100px), the layout adapts: the sidebar narrows, the 3-step bar wraps and condenses, the metric detail popup becomes fluid (no more forced horizontal scrolling), and the footer/shortlist pills reflow to avoid overlap.
- On narrower tablets, the Step 3 "Already tracking" and "Plan to track" columns stack vertically so each list stays readable.
- The desktop layout (above 1100px) is unchanged.

## 2026-07-10 — SEO: static landing pages and homepage meta tags

- Added `metrics and parser/generate_seo_pages.py`, a stdlib-only generator that reads the app's `data.json`/`source_ids.json` and emits static, crawlable landing pages into `dashboard/seo/` — one per research framework (SPACE, DORA, DX Core 4, …), one per company above a metric threshold (Microsoft, Google, …), one per top-10% (most-referenced) metric, diff-style comparison pages matching the app's Compare presets (Google vs Microsoft, SPACE vs DORA, …), and an index.
- Landing pages match the Compass design language (brand color, compass logo, footer) and show the same company favicons and research chips as the app (labelled as the other companies applying / research recommending each metric), plus a trimmed set of detail pills (outcome goal, AI category, and a top-5%/top-10% "most-referenced" badge). Comparison pages are a name-only diff (shared / unique to each side), mirroring the app's Step 2 diff view.
- Each page carries real metric content plus a CTA that opens the live app pre-filtered via deep-link URL state; metric links include their filter context, and a bare `?metric=<id>` link now dismisses the welcome overlay too, so shared/landing links land on the intended view instead of the blank start screen.
- Generated `dashboard/sitemap.xml` and `dashboard/robots.txt`.
- Added meta description, Open Graph/Twitter tags, canonical URL, and `WebApplication` JSON-LD to `dashboard/index.html`; fixed the favicon MIME type. Regenerate the SEO pages after each `parser.py` run and upload the `seo/` folder, `sitemap.xml`, and `robots.txt`.

## 2026-07-08 — Broadened reporting: metrics, companies, and research/frameworks

- Renamed "Report a missing metric" to "Report something missing" and generalized the report form: a subject picker lets people report a missing metric, a missing company, or a missing research publication/framework, each with tailored wording and reference prompts.
- Added report entry points where gaps surface: a "Report a missing company" item at the bottom of the company filter dropdown, a "Report a missing publication / framework" item in the research framework dropdown, a link in the Step 1 "no metrics match" empty state, and an in-app link in the About page.
- Reporting an issue with an existing metric (from the metric detail popup) is unchanged.

## 2026-07-08 — Shareable URL state for filters, role, step, compare, and metrics

- Step 1 filters/role, Step 2 compare selection, the current step, and the open metric popup now live-sync to the URL via `history.replaceState`, so the address bar is always a valid link to the current view.
- Added "Copy shareable link" (Step 3) to share just the shortlist (split into `shortlist_current`/`shortlist_planned` to preserve tracking status), and "Copy link to this metric" inside the metric detail popup — both scoped to just their own data, not the ambient live state.
- Opening a shared shortlist link merges into the recipient's existing shortlist (confirm to proceed, cancel to do nothing); loads directly with no prompt if their shortlist is empty.
- Renamed "Clear selection" to "Clear shortlist" for consistency with existing terminology; reworked the Step 3 export-row button layout and added hover tooltips.
- Removed dead `MODE`/`currentMode` state (superseded by role-based onboarding and step-based navigation).

## 2026-07-06 — Refined the per-role onboarding questions

- Newcomers are now asked their outcome goal before the data-collection question, so the wizard leads with intent rather than mechanics.
- The Practitioner "quick questions" path is down to three questions (measurement maturity, outcome goal, AI interest); the data-collection question is no longer asked of practitioners, who already have measurement in place.
- Reworded the data-collection question ("How would you like to collect metrics?") and its options to read as a collection preference rather than a passive "what do you have access to".

## 2026-07-03 — Company size added as a Step 2 comparison dimension

- The Step 2 "Custom comparison" dropdowns now include "Company size" alongside Company, Framework, Maturity, and Outcome goals, so users can compare e.g. Enterprise-tracked metrics vs Mid-size-tracked metrics.

## 2026-07-03 — AI impact metric, Outcome goal, and Company size filters are now multi-select

- These filters no longer restrict to a single value at a time. Each option is now an independent toggle, so users can combine any subset (e.g. "AI impact" + "AI cost", or "Enterprise" + "Large") and see exact matches only.
- Selecting every option in a group automatically collapses back to "All"; deselecting the last active option also reverts to "All" rather than showing zero results — same behavior already shipped for the "Collection maturity" filter.

## 2026-07-02 — Collection maturity filter is now multi-select

- The "Collection maturity" filter (Easy / Moderate / Complex) no longer works cumulatively (e.g. "Moderate" used to also include "Easy" results). Each tier is now an independent toggle, so users can combine any subset (e.g. Easy + Complex) and see exact matches only.
- Selecting all three tiers automatically collapses back to "All"; deselecting the last active tier also reverts to "All" rather than showing zero results.

## 2026-07-02 — Fixed incorrect "all planned metrics" collection-effort insight

- The "All planned metrics require significant collection effort" insight chip could fire even when only some planned metrics were actually rated "Complex" (as long as none were rated "Easy"). It now only appears when every planned metric is "Complex"; the existing "Most planned metrics..." chip still covers the 60%+ case.

## 2026-07-02 — First-time hint pointing at a clickable metric

- Added a one-time hint (curved arrow + "click for details" note) pointing at the most-mentioned metric in the current view, to teach that individual metrics in the outer ring are clickable
- Shown only until the user clicks any metric segment for the first time, then never again (persisted via localStorage)

## 2026-07-02 — Refined the role-based onboarding flow

- Grouped the filter sidepanel into titled boxes (role status, key filters with active-filter pills, advanced filters, chart coloring), tuned per-role filter visibility and quick questions, and reworded several onboarding prompts based on user feedback

## 2026-07-01 — Role-based onboarding redesigned into a single sidepanel wizard

- Replaced the flat 4-option "How would you like to start?" screen with a role-first flow: pick Newcomer/Practitioner/Researcher, then answer role-specific questions, embedded directly in the sidepanel instead of a separate modal
- Chart stays blurred but updates live behind the blur as each question is answered, then unblurs once the flow finishes
- Newcomer path shortened to 2 questions (data access, outcome goal); measurement maturity is now assumed "Getting started" automatically and hidden from the newcomer's filter panel
- Practitioner/Researcher get a shared "how would you like to get started?" menu: start from scratch, explore by filtering, answer a couple of quick questions, benchmark against a company, benchmark against a framework, or import a previous export
- Practitioner's quick questions expanded to include company size and AI-assisted development interest
- Filter panel now adapts per role: relevant filters shown by default, less relevant ones (and anything already answered via the wizard) collapse into a new "More filters" expander
- AI impact metrics filter is hidden entirely for Newcomers; the "appears in research/industry/both" filter always sorts last
- Filter group headers simplified: removed the separate blue title above each "Filter by ...:" description
- "Restart wizard" replaced by a persistent "Exploring as [Role] · Change role" indicator

## 2026-07-01 — Clearer goal messaging, shortlist indicator, feedback relocation

- Welcome overlay reordered so the problem statement is followed directly by the goal statement and a step-strip intro; step pills are no longer clickable (first-time visitors now always go through "Start exploring metrics")
- Explore step's cold-start hint reworded to "Filter to your context, then mark what you track or plan to track"; hint text made slightly larger across all steps
- Added a small brand icon next to the "DevEx Metrics Compass" title
- Shortlist summary ("My metrics shortlist") moved from the meta row into an animated pill indicator fixed top-right, with a bump animation on add/remove; hover popup preserved and now centered over the pills
- Feedback widget (thumbs up/down) moved from a fixed top-right position into the footer, appearing as a small popup above the footer bar when expanded
- Renamed "Save comparison to PDF" button to "Save comparison to PDF Report"

## 2026-06-29 — Comparison legend, UI refinements, and security fix

- Comparison sidebar legend now shows "Left (type) VS Right (type)" instead of item counts, using violet/green coloring to match the compare view
- Blur effect on the chart is now limited to step 1 only (while "How would you like to start?" is shown)
- Unmapped source references are now hidden in metric popups and next-steps cards
- Security: replaced substring-based `check_origin()` host check with `parse_url()` exact match to prevent CSRF bypass (e.g. `evil-hasel.dev` no longer passes when the server host is `hasel.dev`)

## 2026-06-19 — Anonymized telemetry logging

- Added server-side telemetry logger (`api/telemetry.php`) that records anonymized events (IP last octet zeroed, no cookies, ephemeral session ID)
- Logs 28 event types: page load, step navigation, filter changes, keyword search, metric opens/adds/removes, wizard flow, predefined list usage, compare interactions, PDF/JSON exports, feedback and metric reports
- Browser family and referrer domain detected once on page load; all events fire-and-forget with no effect on UI
- `metric_added` events include a `source` field distinguishing manual selection from company preset and JSON import
- Rate limits: telemetry 2000/hr, feedback 5/hr, metric reports 20/hr (each in separate buckets)

## 2026-06-19 — Improved metrics search and title case

- Search now supports multi-word queries regardless of word order and spacing ("deploy speed" matches "Deployment Speed")
- Added synonym/abbreviation expansion: "pr" finds pull request, merge request, diff, and code review; "docs" → documentation; "bug" also matches defect, error, fault, failure; "ship" and "release" match deployment; "debt" → technical debt; "oncall" → on-call and incident
- Added a clear (×) button on the search field to reset it in one click
- Metric names are now consistently displayed in title case throughout the app

## 2026-06-18 — Report missing or incorrect metrics

- Added a form to report missing or incorrect metrics, accessible from the footer and from each metric's detail popup
- "Report a missing metric" pre-fills nothing and requires a verifiable URL reference; "Report an issue" pre-fills the metric name
- Submissions are stored server-side; includes email validation and URL validation for the reference field
- Added "Report a missing metric" shortcut link in the thumbs-down feedback widget

## 2026-06-17 — Related metrics in popup

- Metric detail popup now shows related metrics as inline links; clicking one opens it side-by-side in a second panel

## 2026-06-17 — Predefined list wizard option and JSON export

- Added "Start with a predefined list" as a fourth way to begin: load metrics tracked by a company in the dataset (pre-selects the company filter and sets up a comparison against SPACE Framework), or import a previously saved DevEx Compass export (JSON)
- Added JSON export in Step 3 — exports the shortlist as a versioned, re-importable JSON file

## 2026-06-17 — Dataset refinement

- Unified similar metrics and added new ones to improve coverage and reduce redundancy

## 2026-06-12 — About overlay and visual refresh

- Added About overlay (accessible from footer) with background on the Compass, its creators, and methodology
- Refreshed chart colors and icons to a colorblind-accessible palette

## 2026-06-12 — Refined export options and comparison handling

- Refined export options when no metrics are selected but comparisons are present
- Refined CSS layout and visual polish

## 2026-05-01 — Comparison step and PDF export

- Added ability to compare own shortlist with other dimensions (e.g. companies)
- Added ability to include comparisons in the PDF export
- Improved visualization of metrics overlaps in the diff view
- Added steps panel to the side panel

## 2026-04-01 — Three-step workflow and PDF export

- Added three-step workflow for metrics identification: select metrics, compare with a benchmark or peer, and export results
- Added PDF export of selected metrics that are already tracked or the user plans to track

## 2026-03-01 — Redesigned getting started

- Redesigned getting started with three exploration modes: Guided selection, Browse all metrics, and Explore by filtering
- Added Guided Selection mode where the user answers questions to help filter the right metrics

## 2026-02-01 — AI metrics and filter updates

- Added AI metrics and filter
- Updated company size filter categories and labels

## 2026-01-01 — Initial release

- Initial release of the DevEx Metrics Compass dashboard
- Sunburst visualization with filtering by data type, research/industry focus, company size, and specific framework or company
