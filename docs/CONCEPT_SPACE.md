# Concept Space

The default reader at [/learning/space/](https://josephrbailey.com/learning/space/) uses one static resource, `learning/data/record.public.json`. A concept ID is shared across the map, index and timeline. Links such as `?c=fatou_lemma` still work. The planet opens on the most frequently documented concept with at least three connections, using node degree to break ties. Drag to rotate, zoom to resolve crowded regions, or shift-drag to pan. Selecting a point brings up what it is, what Joseph did with it and what it connects to.

## Lands

Seen whole, the planet names only its lands, and a press anywhere on one opens it (`?land=physics`). The planet turns that stretch to the front, the other lands dim, and a card shows up to three projects as pictures, then its courses. A course belongs to the subject most of its ideas are in, so each one counts once. `js/concept-space/works.js` lists the projects by their entry in the record, so a project only shows on a land when that entry used an idea that lives there. Pressing an idea inside a land opens the idea, and closing it steps back to the land. Search offers subjects too, which is the way in from a keyboard.

Left alone, the planet turns slowly by itself. A touch, scroll or key stops the turning, closing a card or resetting the view starts it again, and it stays still with reduced motion.

### One idea at a time

There is no web of lines on the globe. Seen whole, one idea is lit, with links to up to three others (two on a phone) and all their names. After seven seconds the light goes along one of those links to the next idea (`light` and `begin` in `constellation.js`). The names and their sides are chosen once, when the light arrives, so that none covers a dot, a land's name or another name by the end of the stay either. An idea whose names find no room is left out. When someone turns the planet and the lit idea no longer faces them, it goes out and one near the middle lights up. Pressing a lit dot or name opens the idea.

After 90 seconds with no sign of a visitor, or while the page is out of sight, the planet and the light stop and nothing is repainted. A moving mouse, a touch or a key wakes them. With reduced motion, one still example shows.

Everywhere else, lines show only for the idea that is picked or under the mouse. Every link can be reached by picking its idea.

A subject with no project gets a small drawing of one of its ideas instead: a cube's turns, a square wave built from sines, a machine reading a word. They are in `pictures.js`, play once when the card opens and rest on their last frame, which is all that shows with reduced motion.

### Fair ground

Some quarters are written down much more finely than others. So that a subject's land shows how much of it was studied and not how finely it was noted, every course has ground for about 28 ideas (`GROUND` in `globe.js`). A course with more ideas than that shares the same ground out among them: each one takes less room, sits closer to its neighbors and raises less land. An idea in several courses takes the largest of its shares. The rule reads the record as it is, so filling in an earlier quarter needs no change here. Only the 420 most telling ideas are placed against each other; the rest settle beside the ideas they link to, which keeps the page quick when the record grows.

Every subject has its name at least once on the whole planet. One with no stretch wide enough gets it on its highest ground.

## An idea's card

It opens with one plain sentence that needs no background. Under it is what Joseph did with the idea, in their words (the latest entry that starts with "I" or "My"), and the course where they met it. Then come three linked ideas, each with the reason for the link, and the rest is folded. The plainest reasons come first (`heavy` in `explore.js` counts long words and symbols), and one of the three reaches another subject whenever there is one. Pressing one goes straight to that idea. **In detail** holds the exact wording.

## Reading the graph

Every pair of linked-up points moves toward an angle set by the number of links between them, so a direct connection never spans the globe. Separate pieces only keep clear of each other, and short-range repulsion then evens out crowded spots. Most points have two or three connections but about six neighbors, so some close points are still unlinked. The layout is the same every time for the same record. Edits can move existing points. Working it out takes a phone a second or more, so `scripts/arrange-record.mjs` does it ahead and saves the places in `learning/data/places.json`. If that file doesn't fit the record, the page works the places out itself, without the next step.

### Short lines

That script then runs `untangle` (`js/concept-space/untangle.js`), which aims for short lines: what an idea links to should sit beside it. It works from coarse to fine.

1. Every two ideas push each other away, and linked ones pull together (`gather`).
2. Ideas trade places whenever that makes their lines shorter. Long lines count extra (`trade`).
3. Each idea tries 16 spots nearby and moves only if its score drops: the lines its own lines cross, how long they are, and how much it crowds its neighbors (`nudge`).

Steps 2 and 3 take four turns. For 64 of 100 ideas the nearest dot is then one they link to. No link is dropped, and the result is the same every time. The weights are at the top of the file. The guide on the page explains steps 2 and 3, so change both together. Some lines stay long: an idea has room for about six neighbors, some have sixteen links, and links between subjects can't all be short.

While the map grows, a longer line is a fainter one (`hush` in `constellation.js`), since the longest ones cross the most.

Globe shows the front of the sphere through a lens 3.6 radii away (`lens` in `globe.js`), so the middle stands nearer than the edge. The outline stays exactly on the circle. Connections between visible endpoints follow great-circle arcs, and those between two subjects rise a little off the ground. The renderer tests clicks against the same segments it draws. Each drag rotates the sphere from the grabbed surface point to the pointer, and a flick carries the turn on for a moment unless the visitor prefers reduced motion.

The whole planet shows about 260 ideas, fewer on a phone: the ones with the most work and links, the same share from every subject (`ranks` and `shown` in `constellation.js`). The rest come up while zooming in. An open land shows its main ideas first and the rest as you come closer. A course, a search or a neighbor shows every idea it holds, whatever the zoom.

A picked idea comes to the middle of the space beside its card, close enough for the ideas around it to spread out, and the one you came from keeps its name. This is gradual, or at once on load and with reduced motion. A course is shown on the whole planet, turned to the side that holds most of it. A direction hint helps locate a selection that is later dragged to the far side or out of the view.

Color is the subject. `subjects.js` gathers the record's subject labels into eight groups whose colors stay apart for common kinds of color blindness. A new label joins the last group until it is listed there, and a test fails to say so. The picture on the homepage (`img/home/concept-space-planet-4.webp`) is a still of the planet, so take it again when the planet has changed much.

Land shows where a subject holds together. `terrain` in `planet.js` spreads each concept's color over the ground around it, weighted by how many links it has inside its own subject, and lowers places where other subjects crowd in. What rises above the shore is land, with contour lines. Sea between two subjects means mixed or loosely linked ideas, not missing ones. `places` in `marks.js` writes each subject's name on every stretch of its land that is wide enough. In the replay, land rises as its concepts arrive.

The globe's body is painted by WebGL 2 on its own canvas under the marks, only when the view changes. Without WebGL 2 a plain shaded sphere stands in.

Dot area increases with the number of dated entries. An open circle indicates encounters, a larger solid point indicates use, and an extra ring indicates independent evidence. The detail view distinguishes delayed retention checks. These marks describe the available record. Frequency alone cannot establish proficiency.

## Watch it grow

The map replays the record quarter by quarter. A 12-second version with only the year on screen plays once by itself, the first time someone opens the map without a link to something in it, and any touch, click, scroll or key ends it. **Watch it grow** on the map plays the full one with pause and a slider. `growth.js` works out the order and timing, and the map draws any moment of it, so the slider can move both ways. A concept appears in the first quarter with a course or a dated piece of work that covers it. An exact date counts toward its Stanford quarter. A bare year is ignored, because it can't be placed. Dots grow with the work recorded up to that quarter.

Every line that attaches is a reviewed link, drawn from the concept that was there first. One link per quarter is named on screen. The pairs are listed at the top of `growth.js`, and a pair that leaves the record is replaced by the best-connected one. The replay ends by tracing one concept from the last quarter back through its prerequisites.

Most courses are recorded from their own files, idea by idea. A few are known only from the catalog, so they hold far fewer ideas for the same amount of study. The ideas a course covered with no recorded work arrive smaller and fainter, and no running total is shown.

With reduced motion it never starts by itself, and the replay shows one still picture per quarter.

## Where the ideas come from

Each offering says what its topics rest on. `atlas` and `materials` courses were read idea by idea, from course maps or from the course's own problem sets, papers and notes. `catalog` and `title` courses only have what the catalog or the title says, and `research` groups work by date. In the ledger, `record/detail/README.md` holds the rules: one idea has one ID in every course, its bar is its evidence, and a link leaves only after someone who didn't write it confirmed it. Coverage never counts as use, so an idea without a dated entry says only that a course held it.

## Data contract

Version 1 contains a dictionary of concepts keyed by permanent ID, reviewed links, and dated entries. **Course coverage** indicates a curricular association. **Encountered** (shown as “Studied”) and **Applied** describe documented occasions, possibly guided or collaborative. **Demonstrated independently** and **Retained** require specific assessments, with retention tested again later. Absence of a record leaves ability unknown.

A solid connection carries a typed claim and any conditions. Select the connection for its original direction and explanation. Topics from the same work are listed on an idea’s card, without a line. Layout, colors and search indexes are computed here. Other readers can use the JSON directly.

### Quarter navigation

The optional `offerings` array groups existing topic and work IDs by term and course code. Course context and dated evidence are separate. The reader derives membership by taking the union of curriculum topics and topics from associated visible entries. Course membership never pulls ideas together or sets a color. It only decides how much ground an idea takes (Fair ground, above). A course can recur across quarters. Older snapshots without offerings keep their existing timeline.

Choose a quarter or course in Courses, or type a course code in Search. The highlighted group uses the existing graph coordinates. The side panel reports local evidence while the marks retain lifetime counts. Links such as `?course=2025-Autumn-CS224W` select an offering when available. The offline review file uses hash fragments for the same parameters. Any course description based on the Stanford Bulletin links to the general catalog, which can differ from the specific past offering.

## Refresh

Run `python3 scripts/sync-record.py /path/to/private-checkout` from this repository, then `npm test` and `npm run build`. This command only accepts the public export, and works out the places too. After changing `arrange` in `globe.js` or anything in `untangle.js`, run `node scripts/arrange-record.mjs`, which takes about a minute. No ledger is required on the hosting service. Use `node scripts/record-preview.mjs /path/to/private-checkout` for a standalone private review after staging in the ledger. It never writes the preview into the site. The checked-in curriculum snapshot is independent of the personal entry release list.

### Plain sentences

`v4/content/concept-plain.json` has one plain sentence for each idea whose description is long, technical or full of symbols, and for the ones people open most. The sync command writes it into the released file as `plain`. An idea without one opens with its description. Write them the way the game talks: everyday words, no symbols, under about 130 characters.

### Descriptions

Each concept has a short description. Where the ledger has none, `v4/content/concept-descriptions.json` supplies one, and the sync command writes it into the released file. The ledger's own summary always wins. After editing a description, run `python3 scripts/sync-record.py` with no path to refill the current file. The command lists any concept that still has none. Keep them to about 150 characters of plain words, so it reads at a glance.

## Where does it live?

`?play=1`, or the "Play a game" button, shows five words, one at a time. The visitor turns the globe and taps the subject each belongs to. A pin drops, a line runs to the idea's real place and one line says what it means. Code: `v4/js/concept-space/game.js`, with the drawing in `constellation.js`. The words are in `v4/content/where-words.js`: one easy word opens each round, and no subject comes up twice. A tap counts for the subject that colors the ground there, summed the same way as `terrain`. In the game every subject's land carries its name, and links step aside. Nothing is saved or sent.

## Retired study atlas

The four-course study atlas (`atlas.html`) was removed in December 2026. Its address now redirects here. The code, data and layout evaluation are in git history before that change.
