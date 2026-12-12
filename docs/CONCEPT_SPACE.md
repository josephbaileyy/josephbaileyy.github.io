# Concept Space

The default reader at [/learning/space/](https://josephrbailey.com/learning/space/) uses one static resource, `learning/data/record.public.json`. A concept ID is shared across the map, index and timeline. Links such as `?c=fatou_lemma` still work. Globe opens on the most frequently documented concept, using node degree to break ties. Space shows the full volume. Drag to rotate, zoom to resolve crowded regions, or shift-drag to pan. Selecting a point brings up its dated work and every direct connection. The index orders concepts by how often they appear in the record. The original study atlas remains available through the guide.

## Reading the graph

Each distinct reviewed neighbor contributes one spring in 3D. Space uses sampled repulsion to keep each iteration linear in nodes plus edges. Globe starts with the same embedding, moves the points onto a sphere and relaxes the springs with short-range repulsion. A sweep skips distant pairs. Both layouts are deterministic for the same graph. Edits can move existing points.

Globe draws only links with both ends on the near hemisphere. An equal-area projection limits crowding at the rim. A line is a connector between its two endpoints. Its length is approximate and a crossing has no special meaning. Dragging rotates the sphere about the screen axes, including over either pole.

Selecting a point temporarily spreads its direct neighbors around it, preserving their circular order. This makes the far side reachable in one selection. Routes are arranged in traversal order. A course or quarter brings its topics onto the front cap. These arrangements show membership and order, so distances within them have no quantitative meaning. Close the details to return to the previous globe view. Reset recenters a selection.

Color comes from the 3D coordinates averaged with neighbors over three passes. It suggests local proximity. Distant regions can share a color, and disconnected components have no meaningful relative distance. Isolated points are gray. No discipline palette is required.

Dot area increases with the number of dated entries. An open circle indicates encounters, a larger solid point indicates use, and an extra ring indicates independent evidence. The detail view distinguishes delayed retention checks. These marks describe the available record. Frequency alone cannot establish proficiency.

## Data contract

Version 1 contains a dictionary of concepts keyed by permanent ID, reviewed links, and dated entries. **Course coverage** indicates a curricular association. **Encountered** and **Applied** describe documented occasions, possibly guided or collaborative. **Demonstrated independently** and **Retained** require specific assessments, with retention tested again later. Absence of a record leaves ability unknown.

A solid connection carries a typed claim and any conditions. Select the connection for its original direction and explanation. Path search minimizes the number of reviewed links, traversing either direction. A path is a reading route. It does not prove that the endpoints imply each other. Dashed lines join topics in the same work and are excluded from path search. Layout, colors and search indexes are computed here. Other readers can use the JSON directly.

### Quarter navigation

The optional `offerings` array groups existing topic and work IDs by term and course code. Course context and dated evidence are separate. The reader derives membership by taking the union of curriculum topics and topics from associated visible entries. It never uses course membership for proximity, color, dot size or shortest paths. A course can recur across quarters. Older snapshots without offerings keep their existing timeline.

Choose a quarter or course in Timeline, or type a course code in Search. The highlighted group uses the existing graph coordinates. The side panel reports local evidence while the marks retain lifetime counts. Links such as `?course=2025-Autumn-CS224W` select an offering when available. The offline review file uses hash fragments for the same parameters. Any course description based on the Stanford Bulletin links to the general catalog, which can differ from the specific past offering.

## Refresh

Run `python3 scripts/sync-record.py /path/to/private-checkout` from this repository, then `npm test` and `npm run build`. This command only accepts the public export. No ledger is required on the hosting service. Use `node scripts/record-preview.mjs /path/to/private-checkout` for a standalone private review after staging in the ledger. It never writes the preview into the site. The checked-in curriculum snapshot is independent of the personal entry release list.

## Archived study atlas

The original four-course explorer and study tools now live at [atlas.html](../v4/learning/space/atlas.html). The following sections describe the November 2026 snapshot. The dense geometry remains frozen for reproducibility. The script sync-concept-space.py is specific to this archive.

## Curriculum snapshot

The 2026-11-08 snapshot comes from the strict unified export at ledger commit `f3e7c12` (PR #12). It includes 353 concepts, 372 course occurrences, 637 agent-reviewed mathematical relations and 105 near/far review pairs. A shared concept has one ID and one position, with separate anchors in each course that uses it. The inspector groups anchors by course and records relation type, direction, conditions, rationale, review basis and available source locators. Automated citation evidence and reviewer judgments are distinct. Some standard mathematical dependencies were reviewed through mathematical reasoning and show endpoint readings where available. No edge is marked human-verified. Associations such as homonyms and analogies appear separately from mathematical links.

A gold line in the global map connects concepts with different home courses. The 35 such lines include 10 explicitly cross-course relations and 25 uses of shared concepts in another course. Filtering by course keeps its occurrences, including reused concepts, and adds only eligible one-hop external endpoints. The local view centers the selected concept and draws its visible typed connections. Search covers the whole index, and List offers keyboard access to concepts and bridge context in the current filter. Filters preserve coordinates.

The timeline distinguishes the **indexed concept scope** from **blocks whose first scheduled meeting has begun**. The date control starts at the visitor’s local date. STATS 310A has 6/9 blocks begun and MATH 120 has 7/10 as of November 8. Individual concept dates come from the earliest dated syllabus anchor for that course occurrence. Schedule colours separate material scheduled by the cutoff, material scheduled later and material without dates. MATH 116 has undated topic groupings. PHYSICS 330 has documented lectures and readings but lacks a dated lecture-by-lecture syllabus. Both show scope and explicitly mark schedule dates unavailable. Indexed scope may be incomplete and a scheduled date gives no evidence of delivery or learning.

## Study evidence

Without an overlay the practice queue uses reviewed dependency direction and prioritizes foundational concepts with downstream uses. For courses with dated syllabus blocks it uses concepts scheduled by the cutoff. Where dates are unavailable it uses the documented scope. A loaded overlay prioritizes missing independent evidence and identifies unmet prerequisite concepts, including cross-course dependencies. Counts describe linked skill evidence. Retention is shown as a distinct state when the concept is independently demonstrated and the overlay includes delayed retention evidence. Otherwise the course-level state stays provisional, difficulty recorded or untested as appropriate. Missing evidence represents unknown ability.

Generate either format **in the private ledger**, then select it under **Private evidence**. Both formats stay in memory in that tab.

```sh
# Unified overlay
python3 scripts/concept_space.py --private-overlay local/concept-overlay.private.json

# Existing probability-only overlay
python3 scripts/concept_atlas.py --private-overlay local/concept-overlay.stats310a.private.json
```

The older Learning Atlas topic export uses a separate topic schema. To use that ledger with the unified Concept Space, generate a concept overlay using the commands above. Public refreshes use only the guarded curriculum export. The picker uses `File.text()`, and no code uploads or persists its contents. The layout worker receives curriculum and layout settings only. There is no synchronization service.

## Geometry

The ledger supplies three independent similarities. Structure is cosine similarity of typed-relation profiles, weighted by relation class, confidence and review/source support. Language uses TF-IDF over course-note language with curriculum summaries as a fallback. Source proximity uses course-specific reading order, lecture headings, syllabus blocks and homework anchors. The explorer divides each channel by its mean top-five neighbor similarity and combines the scaled kernels with normalized weights. Default weights are language 0, structure 1, source 0. The schedule lens and inspector give the source channel its primary interpretive role. The advanced panel can mix channels or isolate one.

For the hybrid, double-center the combined kernel, take its three largest eigenpairs with the symmetric Jacobi solver, and scale the eigenvectors by the square roots of the eigenvalues. Fix signs by their largest-magnitude entry and fit the resulting points to the ball. These are projection axes ordered by kernel variance. The default map then relaxes the points for 360 deterministic steps, with:

- A quadratic spring potential along each node's nine strongest affinities and direct relations admitted to the structure channel. Spring weights come from the combined kernel.
- A softened inverse-distance potential over node pairs, giving inverse-square repulsion away from the softening radius. The default repulsion coefficient is 0.0012.
- Projection onto the closed unit ball after each cooled step. Interior nodes remain free to move. The surface and dependency-depth shell variants are advanced controls.

Cold starts and resets reproduce the canonical layout. Mode changes align to the previous coordinates by a proper rotation. Weight changes use a gentler warm relaxation when a layout already exists. The camera stays still until the visitor acts. Transitions respect reduced motion, and the SVG fallback uses the same layout, filters and local relationship mask. The worker isolates the dense eigensolve and pairwise forces from the UI thread.

## Evaluation and default

The tuned, structure-only hybrid with nine attraction neighbors gives the preferred balance for this snapshot. It improves mathematical-neighbor overlap from 0.357 to 0.418, lowers mean relation stretch from 0.222 to 0.174, and moves the review pass count from 81 to 83 of 105 compared with legacy forces on the same data. It leaves 99 nodes inside 0.999 R, compared with eight under the legacy forces. The twelve-neighbor variant has slightly shorter relations and one more cross-course review pass. The nine-neighbor layout has higher mathematical overlap, one more total review pass and higher projected bridge separation. Depth shells give the strongest neighbor overlap (0.469) with longer mathematical links and fewer review passes. Seeded force is faster and passes one more cross-course pair, while the hybrid gives shorter relationships and lower weight-change displacement.

[Full comparison and individual review pairs](CONCEPT_SPACE_EVALUATION.md)

- **Neighbors and rank** use mean Jaccard overlap of the top eight neighbors and Spearman correlation between 3D distance and channel dissimilarity.
- **Relation stretch** divides average relation length by average pair distance. The near/far tests expect near pairs within the 20th percentile and far pairs at or beyond the 35th percentile.
- **Bridge visibility** measures average bridge length in radius units and the percentage of endpoints at least 0.05 R apart across three orthogonal projections. This is a separation proxy and does not model occlusion or label collisions. Browser tests also verify that the filter preserves bridge context, typed inspectors remain navigable and the SVG renders and hides bridges consistently.
- **Stability and performance** compare repeat-run positions, aligned RMS displacement with five points of language weight added, and runtime at full graph size. Warm changes move the default about 0.04 R RMS. Layout timings are one local Node sample per configuration and exclude fetching, rendering and diagnostics. The default computed in 1.27 s. The larger curriculum snapshot is about 239 kB gzipped, up from 55 kB for the probability-only graph.

The three PCA components account for about 4.5% of default kernel variance. Some reviewed near pairs still land far apart, and the evaluator retains those failures. Visual proximity helps navigation. Inspect the typed links for mathematical claims.

### Quarter navigation

The optional `offerings` array groups existing topic and work IDs by term and course code. Course context and dated evidence are separate. The reader derives membership by taking the union of curriculum topics and topics from associated visible entries. It never uses course membership for proximity, color, dot size or shortest paths. A course can recur across quarters. Older snapshots without offerings keep their existing timeline.

Choose a quarter or course in Timeline, or type a course code in Search. The highlighted group uses the existing graph coordinates. The side panel reports local evidence while the marks retain lifetime counts. Links such as `?course=2025-Autumn-CS224W` select an offering when available. The offline review file uses hash fragments for the same parameters. Any course description based on the Stanford Bulletin links to the general catalog, which can differ from the specific past offering.

## Refresh and checks

```sh
python3 scripts/sync-concept-space.py /path/to/academic-learning-ledger --as-of YYYY-MM-DD
npm run --silent evaluate:concepts > docs/CONCEPT_SPACE_EVALUATION.md
npm run lint && npm test && npm run build
npm run preview
npm run test:e2e:concepts
```

The refresh script invokes strict `--public-unified` with the ledger privacy guard. It adds probability syllabus-unit IDs and reader fragments from the Dembo crosswalk and maps MATH 116 topic units from public lecture and reading anchors. The browser tests use synthetic overlay entries, verify no private network requests, and exercise keyboard search, mobile touch navigation, reduced motion and forced no-WebGL behavior. In a local Chromium run, the map was ready in 5.15 s via the legacy redirect and 2.96 s on direct navigation at a 390 px touch viewport with 4× page CPU throttling. The worker reported 1.39 s on the latter run. These are local browser samples, and page throttling may not apply to the worker. An axe-core 4.10.3 audit reported zero violations in the global and local views at 1440 px and 390 px. Screenshots are written to `test-results/concept-space/`. Set `CHROME_PATH` to run with an installed Chromium executable.

Cross-device sync would require an authenticated server and a private evidence store. The server would have to verify identity, enforce per-user authorization for every read and write, and prevent private responses from being cached publicly. The static site uses no such service.
