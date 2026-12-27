import { courseQuarters } from './coursework.js';

// Color always means the area, on the chart, its buttons and its subject labels.
// Subjects have names, not colors, so a new subject needs no new color. Status is a
// shape (filled or hollow) and the year is a position.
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

export const courseSubjects = [
  ['mechanics', 'Mechanics'],
  ['em', 'E&M'],
  ['quantum', 'Quantum'],
  ['astro', 'Astrophysics & relativity'],
  ['thermal', 'Thermal & statistical physics'],
  ['lab', 'Laboratory & data'],
  ['research', 'Research & communication'],
  ['learning', 'Machine learning'],
  ['agents', 'Agents & decisions'],
  ['algebra', 'Algebra'],
  ['analysis', 'Calculus & analysis'],
  ['geometry', 'Topology & geometry'],
  ['probability', 'Probability & information'],
  ['systems', 'Programming & systems'],
  ['security', 'Security & blockchain'],
  ['theory', 'Computation theory'],
  ['music', 'Music'],
  ['language', 'Language'],
  ['humanities', 'Humanities & society'],
  ['athletics', 'Athletics'],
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
