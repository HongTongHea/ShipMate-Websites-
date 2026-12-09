import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { IMAGES } from '../data/shipmateData';
import { REAL_BLOG_POSTS } from '../data/blogData';
import { BLOG_CATEGORY_OPTIONS, mergeCategories } from '../components/admin/adminConstants';
import { ArrowIcon, SearchIcon } from '../components/Icons';
import Reveal from '../components/Reveal';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { apiUrl } from '../utils/api';

export default function BlogPage() {
  useDocumentTitle('ShipMate Blog — Dangerous Goods Training & Consulting');
  const [posts, setPosts] = useState(REAL_BLOG_POSTS);
  const [apiCategories, setApiCategories] = useState([]);
  const [cat, setCat] = useState('all');
  const [query, setQuery] = useState('');

  // Load live Blog Posts & Categories from API (gracefully falls back to REAL_BLOG_POSTS if offline)
  useEffect(() => {
    let mounted = true;
    Promise.all([
      fetch(apiUrl('/api/blog/posts')).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch(apiUrl('/api/categories?scope=blog')).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([postsData, catsData]) => {
      if (!mounted) return;
      if (postsData?.ok && Array.isArray(postsData.posts) && postsData.posts.length > 0) {
        setPosts([...postsData.posts].sort((a, b) => Number(b.id) - Number(a.id)));
      }
      if (catsData?.ok && Array.isArray(catsData.blog)) {
        setApiCategories([...catsData.blog].sort((a, b) => Number(b.id) - Number(a.id)));
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const filters = useMemo(() => {
    const merged = mergeCategories(BLOG_CATEGORY_OPTIONS, apiCategories, posts);
    const count = (c) => posts.filter((p) => p.category === c).length;
    return [
      ['all', `All Posts (${posts.length})`],
      ...merged.map((c) => [c.value, `${c.label} (${count(c.value)})`]),
    ];
  }, [posts, apiCategories]);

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
        <div className="page-hero-bg" style={{ backgroundImage: `url('${IMAGES.bgBlogNewsroom}')`, backgroundPosition: 'center 55%' }} />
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

            <div style={{ position: 'relative', minWidth: 0, width: '100%', flex: '1 1 240px', maxWidth: 340 }}>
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
                    <Link
                      className="card-footer-link"
                      to={`/blog/${post.slug || post.id}`}
                    >
                      View Full Blog <ArrowIcon />
                    </Link>
                  </div>
                </article>
              ))}
            </Reveal>
          )}
        </div>
      </section>
    </>
  );
}
