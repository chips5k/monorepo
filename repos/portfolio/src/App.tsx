import { useMemo, useState } from 'react';
import catalog from './generated/catalog.json';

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

const CATEGORIES = [
  { key: 'all', label: 'All Projects' },
  { key: 'web-demo', label: 'Web Demos' },
  { key: 'game-dev', label: 'Game Dev' },
  { key: 'ai', label: 'AI / ML' },
  { key: 'native', label: 'Native / Go' },
  { key: 'infra', label: 'Infra & Cloud' },
  { key: 'assessment', label: 'Assessments' },
];

const GITHUB_BASE = 'https://github.com/chips5k/chips5k.github.io/tree/main';

const GitHubIcon = () => (
  <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true">
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.05-.13-.36-.93.08-1.94 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.01.13 1.81.08 1.94.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
  </svg>
);

const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z" />
  </svg>
);

export default function App() {
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');

  const items = catalog as ProjectItem[];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.stack.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [items, category, query]);

  const featured = filtered.filter((item) => item.featured);
  const rest = filtered.filter((item) => !item.featured);

  const renderCard = (item: ProjectItem) => (
    <article key={item.id} className={`card ${item.featured ? 'featured' : ''}`}>
      <div className="card-top">
        <span className="badge">{item.category}</span>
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
    <div className="page">
      <header className="hero">
        <div className="hero-inner">
          <span className="eyebrow">Callem Pittard · @chips5k</span>
          <h1>Engineering Portfolio &amp; Live Showcase</h1>
          <p className="lead">
            Monorepo of portfolio projects, web demos, Go tools, AI experiments, game engines, and
            systems labs.
          </p>
          <div className="hero-actions">
            <a className="btn primary" href="#projects">
              Explore Projects ({items.length})
            </a>
            <a className="btn secondary" href="#cv">
              View CV / Skills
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

        {featured.length > 0 && (
          <>
            <h2 className="section-title">Featured</h2>
            <section className="grid">{featured.map(renderCard)}</section>
            <hr className="divider" />
          </>
        )}
        <section className="grid">{rest.map(renderCard)}</section>

        <section id="cv" className="cv-section">
          <div className="cv-header">
            <h2>Curriculum Vitae</h2>
            <button type="button" className="btn secondary sm" onClick={() => window.print()}>
              Print / Save PDF
            </button>
          </div>
          <div className="cv-grid">
            <div className="cv-block">
              <h3>Core Stack</h3>
              <p>
                <strong>Languages:</strong> TypeScript, JavaScript, Go, Python, C++, GDScript
              </p>
              <p>
                <strong>Frontend &amp; Graphics:</strong> React, Vite, HTML5 Canvas, Web Workers,
                OpenGL, Godot 4
              </p>
              <p>
                <strong>Infra &amp; Tooling:</strong> AWS (EC2, SSM, Lambda, SAM), Docker, Linux,
                moon, pnpm, GitHub Actions
              </p>
            </div>
            <div className="cv-block">
              <h3>Highlights</h3>
              <ul>
                <li>
                  Consolidated portfolio into a moon-orchestrated monorepo with automated security
                  scanning (gitleaks, Trivy, govulncheck).
                </li>
                <li>
                  Built interactive in-browser genetic programming (Imagene), orbital physics, and
                  AST/RPN evaluators.
                </li>
                <li>
                  Engineered Windows desktop utilities in Go + Fyne (go-hdr) and AWS ChatOps
                  automation.
                </li>
              </ul>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
