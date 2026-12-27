import { courseQuarters } from './coursework.js';

// The whole chart is colored by area. Once a visitor picks an area and the others fade,
// its dots and its subject labels take the subject colors below. Status is a shape
// (filled or hollow) and the year is a position.
//
// The hues are the site's own (--c-teal, --c-violet, --c-ocean, --c-coral, --c-sand),
// made lighter or darker so all five stay apart for red-green and blue-yellow color
// blindness, and stand out from the page (3:1 or more). Change one, check them all.
export const areaColors = Object.freeze({
  ai: '#007d75',
  physics: '#8a7fc0',
  math: '#1c4a73',
  systems: '#87382a',
  beyond: '#b17f38',
});

// Subject colors only have to differ within their area, because they show only while the
// other areas are faded. Each set starts from the area's own color, on its largest or
// first subject, and stays near it.
export const courseSubjects = [
  ['mechanics', 'Mechanics', '#583540'],
  ['em', 'E&M', '#457994'],
  ['quantum', 'Quantum', '#8a7fc0'],
  ['astro', 'Astrophysics & relativity', '#3a3c5b'],
  ['thermal', 'Thermal & statistical physics', '#9d476c'],
  ['lab', 'Laboratory & data', '#565ba7'],
  ['research', 'Research & communication', '#a37e8c'],
  ['learning', 'Machine learning', '#007d75'],
  ['agents', 'Agents & decisions', '#3f6b1f'],
  ['algebra', 'Algebra', '#4f96cd'],
  ['analysis', 'Calculus & analysis', '#1c4a73'],
  ['geometry', 'Topology & geometry', '#3b757e'],
  ['probability', 'Probability & information', '#676caf'],
  ['systems', 'Programming & systems', '#87382a'],
  ['security', 'Security & blockchain', '#cf6a80'],
  ['theory', 'Computation theory', '#966d42'],
  ['music', 'Music', '#7a5150'],
  ['language', 'Language', '#34561c'],
  ['humanities', 'Humanities & society', '#b17f38'],
  ['athletics', 'Athletics', '#819070'],
];

export const courseYears = [...new Set(courseQuarters.map(({ year }) => year))];
export const courseStatuses = [
  { id: 'completed', label: 'Completed', symbol: '✓' },
  { id: 'in-progress', label: 'In progress', symbol: '◷' },
  { id: 'upcoming', label: 'Not started', symbol: '○' },
];

export function courseYearKeys(course) {
  return [...new Set(course.offerings.map(({ quarter }) => courseQuarters[quarter].year))];
}

export function courseStatus(course) {
  const statuses = course.offerings.map(({ quarter }) => courseQuarters[quarter].status);
  const id = statuses.includes('in-progress')
    ? 'in-progress'
    : statuses.every((status) => status === 'upcoming')
      ? 'upcoming'
      : 'completed';
  return courseStatuses.find((status) => status.id === id);
}
