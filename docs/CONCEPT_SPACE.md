# Concept Space

The default reader at [/learning/space/](https://josephrbailey.com/learning/space/) uses one static resource, `learning/data/record.public.json`. A concept ID is shared across the map, index and timeline. Links such as `?c=fatou_lemma` still work. Globe opens on the most frequently documented concept, using node degree to break ties. Space shows the full volume. Drag to rotate, zoom to resolve crowded regions, or shift-drag to pan. Selecting a point brings up its dated work and every direct connection. The index orders concepts by how often they appear in the record.

## Reading the graph

Each distinct reviewed neighbor contributes one spring in 3D. Space uses sampled repulsion to keep each iteration linear in nodes plus edges. Globe starts with the same embedding, moves the points onto a sphere and relaxes the springs with short-range repulsion. A sweep skips distant pairs. Both layouts are deterministic for the same graph. Edits can move existing points.

Globe projects the front hemisphere orthographically, so spacing contracts toward the horizon. Connections between visible endpoints follow great-circle arcs. The renderer tests clicks against the same segments it draws. Each drag rotates the sphere from the grabbed surface point to the pointer. Space keeps the original volume projection.

Selecting a point or course that is in view changes emphasis only. One on the far side of the globe is turned to the front first, gradually, or at once on load and with reduced motion. The inspector floats on the opposite side of the selected point and the canvas keeps its size. A direction hint helps locate a selection that is later dragged to the far side or out of the view. Selecting never zooms or switches layouts.

Color comes from the 3D coordinates averaged with neighbors over three passes. It suggests local proximity. Distant regions can share a color, and disconnected components have no meaningful relative distance. Isolated points are gray. No discipline palette is required.

Dot area increases with the number of dated entries. An open circle indicates encounters, a larger solid point indicates use, and an extra ring indicates independent evidence. The detail view distinguishes delayed retention checks. These marks describe the available record. Frequency alone cannot establish proficiency.

## Data contract

Version 1 contains a dictionary of concepts keyed by permanent ID, reviewed links, and dated entries. **Course coverage** indicates a curricular association. **Encountered** (shown as “Studied”) and **Applied** describe documented occasions, possibly guided or collaborative. **Demonstrated independently** and **Retained** require specific assessments, with retention tested again later. Absence of a record leaves ability unknown.

A solid connection carries a typed claim and any conditions. Select the connection for its original direction and explanation. Path search minimizes the number of reviewed links, traversing either direction. A path is a reading route. It does not prove that the endpoints imply each other. Dashed lines join topics in the same work and are excluded from path search. Layout, colors and search indexes are computed here. Other readers can use the JSON directly.

### Quarter navigation

The optional `offerings` array groups existing topic and work IDs by term and course code. Course context and dated evidence are separate. The reader derives membership by taking the union of curriculum topics and topics from associated visible entries. It never uses course membership for proximity, color, dot size or shortest paths. A course can recur across quarters. Older snapshots without offerings keep their existing timeline.

Choose a quarter or course in Timeline, or type a course code in Search. The highlighted group uses the existing graph coordinates. The side panel reports local evidence while the marks retain lifetime counts. Links such as `?course=2025-Autumn-CS224W` select an offering when available. The offline review file uses hash fragments for the same parameters. Any course description based on the Stanford Bulletin links to the general catalog, which can differ from the specific past offering.

## Refresh

Run `python3 scripts/sync-record.py /path/to/private-checkout` from this repository, then `npm test` and `npm run build`. This command only accepts the public export. No ledger is required on the hosting service. Use `node scripts/record-preview.mjs /path/to/private-checkout` for a standalone private review after staging in the ledger. It never writes the preview into the site. The checked-in curriculum snapshot is independent of the personal entry release list.

### Descriptions

Each concept opens with a short description. Where the ledger has none, `v4/content/concept-descriptions.json` supplies one, and the sync command writes it into the released file. The ledger's own summary always wins. After editing a description, run `python3 scripts/sync-record.py` with no path to refill the current file. The command lists any concept that still has none. Keep them to about 150 characters of plain words, so a phone shows the whole description.

## Retired study atlas

The four-course study atlas (`atlas.html`) was removed in December 2026. Its address now redirects here. The code, data and layout evaluation are in git history before that change.
