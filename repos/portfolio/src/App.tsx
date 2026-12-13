import { useEffect, useMemo, useState } from 'react';
import { marked } from 'marked';
import catalog from './generated/catalog.json';
import cvMarkdown from './cv-callem-pittard.md?raw';

interface ProjectItem {
  id: string;
  title: string;
  summary: string;
  category: string;
  stack: string[];
  demoUrl: string | null;
  releaseUrl?: string;
  repoPath: string;
  featured: boolean;
}

// Folder groupings (repos/<category>/<project>) are the site's sections;
// generate-catalog.mjs derives each item's category from that folder.
const CATEGORIES = [
  { key: 'featured', label: 'Featured' },
  { key: 'interviews', label: 'Interviews & Take-homes' },
  { key: 'kata', label: 'Kata & Practice' },
  { key: 'ai-experiments', label: 'AI Experiments' },
  { key: 'game-dev', label: 'Game Dev & Graphics' },
  { key: 'tools-and-infra', label: 'Tools & Infra' },
  { key: 'presentations', label: 'Presentations' },
  { key: 'all', label: 'All Projects' },
];

const categoryLabel = (key: string) =>
  CATEGORIES.find((c) => c.key === key)?.label ?? key.replace(/-/g, ' ');

const GITHUB_BASE = 'https://github.com/chips5k/chips5k.github.io/tree/main';

// Collapse each Experience role into a native <details> without touching the
// markdown source: reshape the rendered HTML only. Runs at module scope on a
// static string.
const collapseExperience = (html: string): string => {
  const start = html.indexOf('<h2>Experience</h2>');
  if (start === -1) return html;
  const end = html.indexOf('<h2>', start + 1);
  const sectionEnd = end === -1 ? html.length : end;
  const collapsed = html
    .slice(start, sectionEnd)
    .replace(/<h3>([\s\S]*?)<\/h3>([\s\S]*?)(?=<h[23]|\s*$)/g, (_, title: string, body: string) => {
      // Company | role Mon YYYY – Mon YYYY: three visual tiers.
      const pipe = title.indexOf(' | ');
      let heading = title;
      if (pipe !== -1) {
        const tail = title.slice(pipe);
        const dateMatch = tail.match(/ [A-Z][a-z]{2,8} \d{4} – (?:[A-Z][a-z]{2,8} \d{4}|Present)$/);
        const role = dateMatch ? tail.slice(0, dateMatch.index) : tail;
        const dates = dateMatch ? `<span class="dates">${dateMatch[0]}</span>` : '';
        heading = `${title.slice(0, pipe)}<span class="role">${role}</span>${dates}`;
      }
      return `<details><summary><h3>${heading}</h3></summary>${body}</details>`;
    });
  return html.slice(0, start) + collapsed + html.slice(sectionEnd);
};

// Own static file, not user input. Links get the same new-tab treatment
// as the rest of the site.
const cvHtml = collapseExperience(
  marked
    .parse(cvMarkdown, { async: false })
    .replace(/<a /g, '<a target="_blank" rel="noreferrer" '),
);

const GitHubIcon = () => (
  <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true">
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.05-.13-.36-.93.08-1.94 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.01.13 1.81.08 1.94.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 8.0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
  </svg>
);

const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z" />
  </svg>
);

export default function App() {
  const [category, setCategory] = useState('featured');
  const [query, setQuery] = useState('');
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 400);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const items = catalog as ProjectItem[];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (category === 'featured') {
        if (!item.featured) return false;
      } else if (category !== 'all' && item.category !== category) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.stack.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [items, category, query]);

  // Featured tab renders one flat grid. Category tabs and All render one
  // section per folder, with featured cards inline rather than split out;
  // folders added later still show up instead of vanishing.
  const sections = [
    ...CATEGORIES.filter(
      (c) =>
        c.key !== 'featured' && c.key !== 'all' && filtered.some((item) => item.category === c.key),
    ),
    ...[...new Set(filtered.map((item) => item.category))]
      .filter((key) => !CATEGORIES.some((c) => c.key === key))
      .map((key) => ({ key, label: categoryLabel(key) })),
  ];

  const renderCard = (item: ProjectItem) => (
    <article key={item.id} className={`card ${item.featured ? 'featured' : ''}`}>
      <div className="card-top">
        <span className="badge">{categoryLabel(item.category)}</span>
        {item.featured && <span className="badge star">Featured</span>}
      </div>
      <h2>{item.title}</h2>
      <p>{item.summary}</p>
      <div className="stack">
        {item.stack.map((tech) => (
          <span key={tech} className="tag">
            {tech}
          </span>
        ))}
      </div>
      <div className="card-actions">
        {item.demoUrl && (
          <a className="btn primary sm" href={`.${item.demoUrl}`} target="_blank" rel="noreferrer">
            Live Demo ↗
          </a>
        )}
        {item.releaseUrl && (
          <a className="btn secondary sm" href={item.releaseUrl} target="_blank" rel="noreferrer">
            Download Build ↗
          </a>
        )}
        <a
          className="btn ghost sm"
          href={`${GITHUB_BASE}/${item.repoPath}`}
          target="_blank"
          rel="noreferrer"
        >
          Source
        </a>
      </div>
    </article>
  );

  return (
    <div className="page" id="top">
      <header className="hero">
        <div className="hero-inner">
          <span className="eyebrow">Callem Pittard · @chips5k</span>
          <h1>Engineering Leader · Full-stack Engineer · SRE</h1>
          <p className="lead">
            15+ years across frontend, full-stack, platform and reliability engineering,
            management/leadership, and the projects, experiments, tools and demos I've built along
            the way.
          </p>
          <div className="hero-actions">
            <a className="btn primary" href="#projects">
              Explore Projects ({items.length})
            </a>
            <a className="btn secondary" href="#cv">
              Experience &amp; Skills
            </a>
            <a
              className="btn ghost"
              href="https://github.com/chips5k"
              target="_blank"
              rel="noreferrer"
            >
              <GitHubIcon /> GitHub
            </a>
            <a
              className="btn ghost"
              href="https://www.linkedin.com/in/callem-pittard/"
              target="_blank"
              rel="noreferrer"
            >
              <LinkedInIcon /> LinkedIn
            </a>
          </div>
        </div>
      </header>

      <main id="projects" className="container">
        <section className="controls">
          <div className="tabs" role="tablist">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                className={`tab ${category === c.key ? 'active' : ''}`}
                onClick={() => setCategory(c.key)}
              >
                {c.label}
              </button>
            ))}
          </div>
          <input
            type="search"
            className="search"
            placeholder="Filter by tech or name..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Filter projects"
          />
        </section>

        {category === 'featured' ? (
          <section className="grid">{filtered.map(renderCard)}</section>
        ) : (
          sections.map((section) => (
            <section key={section.key}>
              <h2 className="section-title">{section.label}</h2>
              <section className="grid">
                {filtered.filter((item) => item.category === section.key).map(renderCard)}
              </section>
            </section>
          ))
        )}

        <section id="cv" className="cv-section">
          {/* Own static file, not user input */}
          <div className="cv-content" dangerouslySetInnerHTML={{ __html: cvHtml }} />
        </section>
      </main>
      {showTop && (
        <a className="back-to-top" href="#top" aria-label="Back to top">
          ↑ Top
        </a>
      )}
    </div>
  );
}
