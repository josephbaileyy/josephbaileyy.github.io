# Concept Space

The default reader at [/learning/space/](https://josephrbailey.com/learning/space/) uses one static resource, `learning/data/record.public.json`. A concept ID is shared across the map, index and timeline. Links such as `?c=fatou_lemma` still work. The planet opens on the most frequently documented concept with at least three connections, using node degree to break ties. Drag to rotate, zoom to resolve crowded regions, or shift-drag to pan. Selecting a point brings up its dated work and every direct connection.

## Lands

Seen whole, the planet names only its lands, and a press anywhere on one opens it (`?land=physics`). The planet turns that stretch to the front, the other lands dim, and a card shows up to three projects as pictures, then the four courses that cover the most of its ideas. `js/concept-space/works.js` lists the projects by their entry in the record, so a project only shows on a land when that entry used an idea that lives there. Pressing an idea inside a land opens the idea, and closing it steps back to the land. Search offers subjects too, which is the way in from a keyboard.

Left alone, the planet turns slowly by itself, twice round at most. A touch, scroll or key stops it, closing a card or resetting the view starts it again, and it stays still with reduced motion.

The layout called Space, a volume of dots, has no button since December 2026. Its code is still in `constellation.js` (`globeMode`).

## Reading the graph

Each distinct reviewed neighbor contributes one spring in 3D. Space uses sampled repulsion to keep each iteration linear in nodes plus edges. Globe has its own layout. Every pair of linked-up points moves toward an angle set by the number of links between them, so a direct connection never spans the globe. Separate pieces only keep clear of each other, and short-range repulsion then evens out crowded spots. Most points have two or three connections but about six neighbors, so some close points are still unlinked. Both layouts are deterministic for the same graph. Edits can move existing points.

Globe shows the front of the sphere through a lens 3.6 radii away (`lens` in `globe.js`), so the middle stands nearer than the edge. The outline stays exactly on the circle. Connections between visible endpoints follow great-circle arcs, and those between two subjects rise a little off the ground. The renderer tests clicks against the same segments it draws. Each drag rotates the sphere from the grabbed surface point to the pointer, and a flick carries the turn on for a moment unless the visitor prefers reduced motion. Space keeps the original volume projection.

Selecting a point or course that is in view changes emphasis only. One on the far side of the globe is turned to the front first, gradually, or at once on load and with reduced motion. The inspector floats on the opposite side of the selected point and the canvas keeps its size. A direction hint helps locate a selection that is later dragged to the far side or out of the view. Selecting a point never zooms. Opening a land does.

Color is the subject. `subjects.js` gathers the record's subject labels into eight groups whose colors stay apart for common kinds of color blindness. A new label joins the last group until it is listed there, and a test fails to say so. The small globe on the homepage uses the same ground and colors.

Land shows where a subject holds together. `terrain` in `planet.js` spreads each concept's color over the ground around it, weighted by how many links it has inside its own subject, and lowers places where other subjects crowd in. What rises above the shore is land, with contour lines. Sea between two subjects means mixed or loosely linked ideas, not missing ones. `places` in `marks.js` writes each subject's name on every stretch of its land that is wide enough. In the replay, land rises as its concepts arrive.

The globe's body is painted by WebGL 2 on its own canvas under the marks, only when the view changes. Without WebGL 2 a plain shaded sphere stands in.

Dot area increases with the number of dated entries. An open circle indicates encounters, a larger solid point indicates use, and an extra ring indicates independent evidence. The detail view distinguishes delayed retention checks. These marks describe the available record. Frequency alone cannot establish proficiency.

## Watch it grow

The map replays the record quarter by quarter. A 12-second version with only the year on screen plays once by itself, the first time someone opens the map without a link to something in it, and any touch, click, scroll or key ends it. **Watch it grow** on the map plays the full one with pause and a slider. `growth.js` works out the order and timing, and the map draws any moment of it, so the slider can move both ways. A concept appears in the first quarter with a course or a dated piece of work that covers it. An exact date counts toward its Stanford quarter. A bare year is ignored, because it can't be placed. Dots grow with the work recorded up to that quarter.

Every line that attaches is a reviewed link, drawn from the concept that was there first. One link per quarter is named on screen. The pairs are listed at the top of `growth.js`, and a pair that leaves the record is replaced by the best-connected one. The replay ends by tracing one concept from the last quarter back through its prerequisites.

Autumn 2026 has about ten times as many concepts as other quarters because four of its courses were recorded topic by topic. Those extra concepts arrive smaller and fainter, a line on screen says that quarter has finer detail, and no running total is shown.

With reduced motion it never starts by itself, and the replay shows one still picture per quarter.

## Data contract

Version 1 contains a dictionary of concepts keyed by permanent ID, reviewed links, and dated entries. **Course coverage** indicates a curricular association. **Encountered** (shown as “Studied”) and **Applied** describe documented occasions, possibly guided or collaborative. **Demonstrated independently** and **Retained** require specific assessments, with retention tested again later. Absence of a record leaves ability unknown.

A solid connection carries a typed claim and any conditions. Select the connection for its original direction and explanation. Path search minimizes the number of reviewed links, traversing either direction. A path is a reading route. It does not prove that the endpoints imply each other. Dashed lines join topics in the same work and are excluded from path search. Layout, colors and search indexes are computed here. Other readers can use the JSON directly.

### Quarter navigation

The optional `offerings` array groups existing topic and work IDs by term and course code. Course context and dated evidence are separate. The reader derives membership by taking the union of curriculum topics and topics from associated visible entries. It never uses course membership for proximity, color, dot size or shortest paths. A course can recur across quarters. Older snapshots without offerings keep their existing timeline.

Choose a quarter or course in Courses, or type a course code in Search. The highlighted group uses the existing graph coordinates. The side panel reports local evidence while the marks retain lifetime counts. Links such as `?course=2025-Autumn-CS224W` select an offering when available. The offline review file uses hash fragments for the same parameters. Any course description based on the Stanford Bulletin links to the general catalog, which can differ from the specific past offering.

## Refresh

Run `python3 scripts/sync-record.py /path/to/private-checkout` from this repository, then `npm test` and `npm run build`. This command only accepts the public export. No ledger is required on the hosting service. Use `node scripts/record-preview.mjs /path/to/private-checkout` for a standalone private review after staging in the ledger. It never writes the preview into the site. The checked-in curriculum snapshot is independent of the personal entry release list.

### Descriptions

Each concept opens with a short description. Where the ledger has none, `v4/content/concept-descriptions.json` supplies one, and the sync command writes it into the released file. The ledger's own summary always wins. After editing a description, run `python3 scripts/sync-record.py` with no path to refill the current file. The command lists any concept that still has none. Keep them to about 150 characters of plain words, so a phone shows the whole description.

## Path game

`?play=1`, or the Path game button, asks about five pairs of concepts. Every pair opens with the same question: is the connection real? Code: `v4/js/concept-space/pairs.js` picks the pairs and `game.js` draws them. The globe stays unmarked until the answer, because close points would give a link away.

- **Linked:** two directly linked concepts. The player recalls why, then checks the link's own explanation.
- **Path:** two concepts from different subjects, two to four links apart, where a shortest path runs one way throughout, so one leads to the other. The player finds a way across, choosing from at most five next steps, and then sees the shortest path.
- **New:** a real connection the record lacks. Saying yes keeps it in a list to copy.
- **Lookalike:** two concepts that only sound related.

The last two come from `v4/content/concept-game.js`. They were written for the game, aren't reviewed links and never enter the record. A pair stops being offered once the record joins it within four links.

Concepts last seen longer ago come up more often. A forgotten pair returns the next day. A remembered one rests for 6 days, then 18, then 54. Opening a description before answering counts as needing a refresh. Answers and kept links stay in the browser's local storage and are never sent anywhere.

## Retired study atlas

The four-course study atlas (`atlas.html`) was removed in December 2026. Its address now redirects here. The code, data and layout evaluation are in git history before that change.
