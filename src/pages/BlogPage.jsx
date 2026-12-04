import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { IMAGES } from '../data/shipmateData';
import { REAL_BLOG_POSTS } from '../data/blogData';
import { ArrowIcon, ExternalIcon, SearchIcon } from '../components/Icons';
import Reveal from '../components/Reveal';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { apiUrl } from '../utils/api';

export default function BlogPage() {
  useDocumentTitle('ShipMate Blog — Dangerous Goods Training & Consulting');
  const [posts, setPosts] = useState(REAL_BLOG_POSTS);
  const [cat, setCat] = useState('all');
  const [query, setQuery] = useState('');
  const [activePost, setActivePost] = useState(null);

  // Load live Blog Posts from MySQL API (gracefully falls back to REAL_BLOG_POSTS if offline)
  useEffect(() => {
    let mounted = true;
    fetch(apiUrl('/api/blog/posts'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (mounted && data?.ok && Array.isArray(data.posts) && data.posts.length > 0) {
          setPosts([...data.posts].sort((a, b) => Number(b.id) - Number(a.id)));
        }
      })
      .catch(() => { });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setActivePost(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = activePost ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [activePost]);

  const filters = useMemo(() => {
    const count = (c) => posts.filter((p) => p.category === c).length;
    return [
      ['all', `All Posts (${posts.length})`],
      ['regulations', `Regulations (${count('regulations')})`],
      ['accident-history', `Accident History (${count('accident-history')})`],
      ['e-learning', `E-Learning (${count('e-learning')})`],
      ['covid-19', `Covid-19 (${count('covid-19')})`],
      ['company-values', `Company Values (${count('company-values')})`],
    ];
  }, [posts]);

  const visiblePosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((post) => {
      const catMatch = cat === 'all' || post.category === cat;
      const queryMatch =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.author.toLowerCase().includes(q) ||
        (post.categoryLabel || '').toLowerCase().includes(q);
      return catMatch && queryMatch;
    });
  }, [posts, cat, query]);

  return (
    <>
      <section className="page-hero">
        <div className="page-hero-bg" style={{ backgroundImage: `url('${IMAGES.modeRail}')` }} />
        <div className="container page-hero-inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> <span>/</span> <span>Blog</span>
          </div>
          <span className="eyebrow eyebrow-dark">Dangerous Goods Training &amp; Consulting</span>
          <h1>ShipMate&trade; Blog</h1>
          <p className="lead">
            ShipMate is a company that provides cost-effective compliance solutions for customers of all industries.
            Visit our blog to learn more on the newest{' '}
            <a
              href="https://www.osha.gov/hazcom"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: '#86EFAC', textDecoration: 'underline' }}
            >
              industry regulations
            </a>
            , training updates, accident history, and practical tips. Feel free to{' '}
            <Link to="/contact" style={{ color: '#86EFAC', textDecoration: 'underline' }}>
              contact us
            </Link>{' '}
            if you have any questions.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              marginBottom: 28,
            }}
          >
            <div className="filter-bar" style={{ marginBottom: 0 }}>
              {filters.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`filter-btn${cat === key ? ' active' : ''}`}
                  onClick={() => setCat(key)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div style={{ position: 'relative', minWidth: 250, flex: '0 1 300px' }}>
              <span
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                  pointerEvents: 'none',
                  display: 'inline-flex',
                }}
              >
                <SearchIcon size={15} />
              </span>
              <input
                className="form-control"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter articles by keyword..."
                style={{ paddingLeft: 36, height: 40, fontSize: '0.88rem' }}
                aria-label="Filter blog articles"
              />
            </div>
          </div>

          {visiblePosts.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 48 }}>
              <h4>No matching articles found</h4>
              <p className="text-muted">Try clearing your search filter or choosing another category.</p>
            </div>
          ) : (
            <Reveal className="grid-3">
              {visiblePosts.map((post) => (
                <article key={post.id || post.slug} className="card card-media">
                  <div
                    className="card-thumb"
                    style={
                      post.imgContain
                        ? { background: '#FFFFFF', padding: 20, display: 'flex', alignItems: 'center', justifyContent: 'center' }
                        : undefined
                    }
                  >
                    <img
                      src={post.img}
                      alt={post.imgAlt || post.title}
                      loading="lazy"
                      style={post.imgContain ? { objectFit: 'contain', maxHeight: '100%' } : undefined}
                    />
                  </div>
                  <div className="card-body">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
                      <span className="eyebrow" style={{ marginBottom: 0 }}>{post.categoryLabel}</span>
                      <span className="mono text-muted" style={{ fontSize: '0.74rem' }}>{post.date}</span>
                    </div>
                    <h3 style={{ fontSize: '1.16rem', marginBottom: 8 }}>{post.title}</h3>
                    <div className="text-muted" style={{ fontSize: '0.8rem', marginBottom: 10 }}>
                      By <strong>{post.author}</strong> &bull; {post.readTime}
                    </div>
                    <div
                      className="text-muted rich-content"
                      style={{ fontSize: '0.9rem' }}
                      dangerouslySetInnerHTML={{ __html: post.excerpt || '' }}
                    />
                    <button
                      className="card-footer-link"
                      type="button"
                      onClick={() => setActivePost(post)}
                      style={{ background: 'none', border: 'none', paddingLeft: 0, cursor: 'pointer' }}
                    >
                      Read Full Article <ArrowIcon />
                    </button>
                  </div>
                </article>
              ))}
            </Reveal>
          )}
        </div>
      </section>

      {/* Editorial Article Reader Modal */}
      <div
        className={`modal-backdrop${activePost ? ' open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Article Reader"
        onClick={(e) => {
          if (e.target === e.currentTarget) setActivePost(null);
        }}
      >
        {activePost && (
          <div className="modal-dialog modal-lg">
            <div className="modal-head">
              <div>
                <span className="mono text-green" style={{ fontSize: '0.76rem', display: 'block', marginBottom: 4 }}>
                  {activePost.categoryLabel} &bull; {activePost.date} &bull; By {activePost.author}
                </span>
                <h3 style={{ margin: 0, fontSize: '1.3rem' }}>{activePost.title}</h3>
              </div>
              <button
                className="icon-btn"
                type="button"
                onClick={() => setActivePost(null)}
                aria-label="Close article"
              >
                &times;
              </button>
            </div>

            <div className="modal-body" style={{ lineHeight: 1.75 }}>
              <div
                style={{
                  borderRadius: 'var(--radius-md)',
                  overflow: 'hidden',
                  marginBottom: 22,
                  border: '1px solid var(--border-subtle)',
                  background: activePost.imgContain ? '#FFFFFF' : 'var(--bg-subtle)',
                  padding: activePost.imgContain ? 20 : 0,
                  maxHeight: 320,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <img
                  src={activePost.img}
                  alt={activePost.imgAlt || activePost.title}
                  style={{
                    maxHeight: 280,
                    width: activePost.imgContain ? 'auto' : '100%',
                    objectFit: activePost.imgContain ? 'contain' : 'cover',
                  }}
                />
              </div>

              {(activePost.blocks || []).map((block, idx) => {
                if (block.type === 'html') {
                  return <div key={idx} className="rich-content" dangerouslySetInnerHTML={{ __html: block.html || '' }} />;
                }
                if (block.type === 'meta') {
                  return (
                    <p key={idx} className="mono text-muted" style={{ fontSize: '0.8rem', marginBottom: 16 }}>
                      {block.text}
                    </p>
                  );
                }
                if (block.type === 'h4') {
                  return (
                    <h4 key={idx} style={{ marginTop: 22, marginBottom: 10 }}>
                      {block.text}
                    </h4>
                  );
                }
                if (block.type === 'ul') {
                  return (
                    <ul key={idx} className="check-list" style={{ marginTop: 10, marginBottom: 18 }}>
                      {(block.items || []).map((item, i) => (
                        <li key={i} style={{ fontWeight: 400 }}>
                          <span className="check-icon">&bull;</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  );
                }
                if (block.type === 'img') {
                  return (
                    <div
                      key={idx}
                      style={{
                        margin: '20px 0',
                        padding: 14,
                        borderRadius: 'var(--radius-md)',
                        background: '#FFFFFF',
                        border: '1px solid var(--border-subtle)',
                        display: 'inline-block',
                        maxWidth: '100%',
                      }}
                    >
                      <img
                        src={block.src}
                        alt={block.alt}
                        style={{ maxWidth: block.maxWidth || '100%', height: 'auto', margin: '0 auto' }}
                      />
                    </div>
                  );
                }
                return <p key={idx}>{block.text}</p>;
              })}

              <div
                style={{
                  marginTop: 26,
                  paddingTop: 18,
                  borderTop: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 10,
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {(activePost.links || []).map((lnk) => (
                    <a
                      key={lnk.url}
                      className="btn btn-outline btn-sm"
                      href={lnk.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {lnk.label} <ExternalIcon />
                    </a>
                  ))}
                </div>
                <Link
                  className="btn btn-primary btn-sm"
                  to={`/blog/${activePost.slug || activePost.id}`}
                  onClick={() => setActivePost(null)}
                >
                  View Full Blog <ArrowIcon />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
