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

// One colour per area. Dots wear their area colour until a visitor picks an
// area; then that area's dots take their finer subject colours.
// Picked so all five stay apart for red-green and blue-yellow color blindness.
const areaColors = {
  ai: '#007b73',
  physics: '#8c81c4',
  math: '#054b7a',
  systems: '#7b2815',
  beyond: '#b48226',
};
// Darker shades of the same hues for words and numbers, 4.5:1 or more on the buttons.
const areaTextColors = {
  ai: '#006b64',
  physics: '#685c9c',
  math: '#054b7a',
  systems: '#7b2815',
  beyond: '#85591a',
};

function renderCourse(course) {
  const subject = courseSubjects.find(([id]) => id === course.subject);
  const status = courseStatus(course);
  const quarters = course.offerings.map(({ quarter }) => courseQuarters[quarter].label);
  const when =
    status.id === 'upcoming'
      ? quarters[0]
      : quarters.length > 2
        ? `${quarters.length} quarters, ${quarters[0]} to ${quarters.at(-1)}`
        : quarters.join(' and ');
  const link = conceptLink(course);
  const id = `course-${course.code.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return `<li class="course-dot" data-course-code="${escape(course.code)}" data-status="${status.id}" data-area="${course.area}" data-subject="${course.subject}" style="${courseColorStyle(course)};--area-color:${areaColors[course.area]}">
    <button type="button" class="course-dot-mark" aria-describedby="${id}" aria-label="${escape(course.code)}: ${escape(course.title)}"><span aria-hidden="true"></span></button>
    <div class="course-card" id="${id}" role="tooltip">
      <p class="course-card-meta"><span class="course-card-code">${escape(course.code)}</span><span class="course-card-subject"><span class="atlas-swatch" aria-hidden="true"></span>${escape(subject[1])}</span></p>
      <p class="course-card-title">${escape(course.title)}</p>
      <p class="course-card-when">${escape(when)}</p>
      ${course.related.map(({ label, href }) => `<a class="course-card-related" href="${escape(href)}">${escape(label)}</a>`).join('')}
      ${link ? `<a class="course-card-map" href="./learning/space/?course=${escape(link.key)}">See in Concept Space <span aria-hidden="true">→</span></a>` : ''}
    </div>
  </li>`;
}

export function renderCourseAtlas() {
  const upcoming = courses.filter((course) => courseStatus(course).id === 'upcoming').length;
  const areaOrder = courseAreas.map(({ id }) => id);
  const subjectOrder = courseSubjects.map(([id]) => id);
  // Each course sits in the quarter it was first taken, stacked by area then subject.
  const byQuarter = courseQuarters.map((quarter, index) =>
    courses
      .filter((course) => course.offerings[0].quarter === index)
      .sort(
        (a, b) =>
          areaOrder.indexOf(a.area) - areaOrder.indexOf(b.area) ||
          subjectOrder.indexOf(a.subject) - subjectOrder.indexOf(b.subject),
      ),
  );
  const years = [];
  for (const { year } of courseQuarters) {
    if (years.at(-1)?.year === year) years.at(-1).span += 1;
    else years.push({ year, span: 1 });
  }
  return `<div class="course-atlas" data-course-atlas>
    <div class="atlas-heading"><h3>Courses</h3><p>${courses.length - upcoming} taken · ${upcoming} in ${escape(courseQuarters.at(-1).label)}</p></div>
    <div class="atlas-filters" role="group" aria-label="Highlight courses by area">${courseAreas
      .map((area) => {
        const count = courses.filter((course) => course.area === area.id).length;
        return `<button type="button" class="atlas-filter" data-area="${area.id}" aria-pressed="false" style="--area-color:${areaColors[area.id]};--area-text:${areaTextColors[area.id]}"><span class="atlas-filter-count">${count}</span>${escape(area.label)}</button>`;
      })
      .join('')}</div>
    <div class="atlas-body">
      <div class="atlas-chart" style="--quarters:${courseQuarters.length}">
        <ol class="atlas-quarters">${byQuarter
          .map(
            (group, index) =>
              `<li class="atlas-quarter"><ul class="atlas-dots" aria-label="${escape(courseQuarters[index].label)}">${group.map(renderCourse).join('')}</ul></li>`,
          )
          .join('')}</ol>
        <div class="atlas-years" aria-hidden="true">${years
          .map(({ year, span }) => `<span style="grid-column:span ${span}">${escape(year)}</span>`)
          .join('')}</div>
      </div>
      <div class="atlas-subjects">${courseAreas
        .map((area) => {
          const group = courses.filter((course) => course.area === area.id);
          const subjects = courseSubjects.filter(([id]) =>
            group.some((course) => course.subject === id),
          );
          return `<ul class="atlas-legend" data-area="${area.id}" aria-label="${escape(area.label)} subjects">${subjects
            .map(
              ([id, label, color]) =>
                `<li><button type="button" class="atlas-subject" data-subject="${id}" aria-pressed="false"><span class="atlas-swatch" style="background-color:${color}" aria-hidden="true"></span>${escape(label)}<span class="atlas-subject-count">${group.filter((course) => course.subject === id).length}</span></button></li>`,
            )
            .join('')}</ul>`;
        })
        .join('')}</div>
    </div>
    <p class="atlas-key"><span><span class="atlas-key-dot" aria-hidden="true"></span>Taken</span><span><span class="atlas-key-dot is-upcoming" aria-hidden="true"></span>${escape(courseQuarters.at(-1).label)}</span><span class="atlas-hint" aria-hidden="true">Arrow keys move between courses</span></p>
  </div>`;
}
