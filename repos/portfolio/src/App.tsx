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

  return (
    <div className="page">
      <header className="hero">
        <div className="hero-inner">
          <span className="eyebrow">Callem Pittard · @chips5k</span>
          <h1>Engineering Portfolio &amp; Live Showcase</h1>
          <p className="lead">
            Polyglot monorepo of interactive web demos, Go utilities, AI experiments, game engines,
            and cloud infrastructure labs.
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
              GitHub ↗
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

        <section className="grid">
          {filtered.map((item) => (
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
                  <a className="btn primary sm" href={`.${item.demoUrl}`}>
                    Live Demo ↗
                  </a>
                )}
                {item.releaseUrl && (
                  <a
                    className="btn secondary sm"
                    href={item.releaseUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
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
          ))}
        </section>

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
                  Consolidated polyglot portfolio into a moon-orchestrated monorepo with automated
                  security scanning (gitleaks, Trivy, govulncheck).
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
