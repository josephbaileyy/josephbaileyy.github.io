// Marks the section in view. Above the first section nothing is marked, so the row never
// names a section the reader hasn't reached yet or has already left.
export default function mountNav(nav, sections, { onChange } = {}) {
  if (!nav) return { destroy() {} };

  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const sectionList = [...sections];
  const linksById = new Map(links.map((link) => [decodeURIComponent(link.hash.slice(1)), link]));
  const visible = new Map();

  function setCurrent(id) {
    links.forEach((link) => link.removeAttribute('aria-current'));
    const active = linksById.get(id);
    active?.setAttribute('aria-current', 'location');
    onChange?.(active ?? null);
  }

  if (!('IntersectionObserver' in window)) return { destroy() {} };

  const first = sectionList.find((section) => linksById.has(section.id));
  // The sections' reading band sits between 12% and 30% of the window's height.
  const aboveFirst = () => first && first.getBoundingClientRect().top > innerHeight * 0.3;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visible.set(entry.target.id, entry);
        else visible.delete(entry.target.id);
      });
      const active = [...visible.values()]
        .filter((entry) => linksById.has(entry.target.id))
        .sort((a, b) => Math.abs(a.boundingClientRect.top) - Math.abs(b.boundingClientRect.top))[0];
      if (active) setCurrent(active.target.id);
      else if (aboveFirst()) setCurrent(null);
    },
    {
      rootMargin: '-12% 0px -70% 0px',
      threshold: [0, 0.25, 0.5, 0.75],
    },
  );

  sectionList.forEach((section) => observer.observe(section));

  return {
    destroy() {
      observer.disconnect();
      links.forEach((link) => link.removeAttribute('aria-current'));
    },
  };
}
