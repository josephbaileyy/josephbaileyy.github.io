import { readFileSync } from 'node:fs';
import { courseAreas, courseQuarters, courses } from './coursework.js';
import { courseColorStyle, courseSubjects, courseStatus } from './course-colors.js';

const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[character],
  );

// Concept Space highlights a course with ?course=<when>-<CODE>. Link only the
// offerings that the public record knows, so a dot never opens an empty map.
const recordPath = new URL('../public/learning/data/record.public.json', import.meta.url);
function readOfferings() {
  try {
    const record = JSON.parse(readFileSync(recordPath, 'utf8'));
    const entries = new Map(record.entries.map((entry) => [entry.id, entry]));
    return new Map(
      record.offerings.map((offering) => {
        const concepts = new Set([
          ...offering.topics,
          ...offering.work.flatMap((id) => entries.get(id)?.concepts ?? []),
        ]);
        return [`${offering.when}-${offering.code.replaceAll(' ', '')}`, concepts.size];
      }),
    );
  } catch {
    return new Map();
  }
}
const recordOfferings = readOfferings();

function conceptLink(course) {
  const latest = [...course.offerings]
    .map(({ quarter }) => courseQuarters[quarter])
    .filter(({ status }) => status !== 'upcoming')
    .reverse()
    .map(({ label }) => {
      const [season, year] = label.split(' ');
      return `${year}-${season}-${course.code.replaceAll(' ', '')}`;
    })
    .find((key) => recordOfferings.get(key));
  return latest ? { key: latest, count: recordOfferings.get(latest) } : null;
}

function renderCourse(course) {
  const subject = courseSubjects.find(([id]) => id === course.subject);
  const status = courseStatus(course);
  const quarters = course.offerings.map(({ quarter }) => courseQuarters[quarter].label);
  const when =
    status.id === 'upcoming'
      ? `Starts ${quarters[0]}`
      : quarters.length > 2
        ? `${quarters.length} quarters, ${quarters[0]} to ${quarters.at(-1)}`
        : quarters.join(' and ');
  const link = conceptLink(course);
  const id = `course-${course.code.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return `<li class="course-dot" data-course-code="${escape(course.code)}" data-status="${status.id}" style="${courseColorStyle(course)}">
    <button type="button" class="course-dot-mark" aria-describedby="${id}" aria-label="${escape(course.code)}: ${escape(course.title)}"><span aria-hidden="true"></span></button>
    <div class="course-card" id="${id}" role="tooltip">
      <p class="course-card-meta"><span class="course-card-code">${escape(course.code)}</span><span class="course-card-subject"><span class="atlas-swatch" aria-hidden="true"></span>${escape(subject[1])}</span></p>
      <p class="course-card-title">${escape(course.title)}</p>
      <p class="course-card-when">${escape(when)}${status.id === 'upcoming' ? '<span class="course-card-note">Not started yet</span>' : ''}</p>
      ${course.related.map(({ label, href }) => `<a class="course-card-related" href="${escape(href)}">${escape(label)}</a>`).join('')}
      ${link ? `<a class="course-card-map" href="./learning/space/?course=${escape(link.key)}">Show ${link.count} ${link.count === 1 ? 'concept' : 'concepts'} in Concept Space <span aria-hidden="true">→</span></a>` : ''}
    </div>
  </li>`;
}

export function renderCourseAtlas() {
  const upcoming = courses.filter((course) => courseStatus(course).id === 'upcoming').length;
  return `<div class="course-atlas" data-course-atlas>
    <div class="atlas-heading"><h3>Courses</h3><p>${courses.length - upcoming} taken · ${upcoming} starting ${escape(courseQuarters.at(-1).label)}</p></div>
    <p class="atlas-intro">Each dot is a course, colored by subject. Hover or tap a dot for details and to see it in the <a href="./learning/space/">Concept Space</a>.</p>
    <div class="atlas-columns">${courseAreas
      .map((area) => {
        const group = courses.filter((course) => course.area === area.id);
        const subjects = courseSubjects.filter(([id]) =>
          group.some((course) => course.subject === id),
        );
        // Cluster by subject so colours read as blocks; keep course order inside each.
        const ordered = subjects.flatMap(([id]) => group.filter((course) => course.subject === id));
        return `<div role="group" class="atlas-column" data-atlas-group="${area.id}" aria-labelledby="atlas-${area.id}">
          <h4 id="atlas-${area.id}"><span class="atlas-count">${group.length}</span>${escape(area.label)}</h4>
          <ul class="atlas-dots" aria-label="${escape(area.label)} courses">${ordered.map(renderCourse).join('')}</ul>
          <ul class="atlas-legend" aria-label="${escape(area.label)} subjects">${subjects.map(([, label, color]) => `<li><span class="atlas-swatch" style="background-color:${color}" aria-hidden="true"></span>${escape(label)}</li>`).join('')}</ul>
        </div>`;
      })
      .join('')}</div>
    <p class="atlas-key"><span><span class="atlas-key-dot" aria-hidden="true"></span>Taken</span><span><span class="atlas-key-dot is-upcoming" aria-hidden="true"></span>${escape(courseQuarters.at(-1).label)}, not started</span></p>
  </div>`;
}
