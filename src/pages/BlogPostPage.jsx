import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { REAL_BLOG_POSTS } from '../data/blogData';
import { ArrowIcon, ExternalIcon } from '../components/Icons';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { apiUrl } from '../utils/api';

export default function BlogPostPage() {
  const { slug } = useParams();
  const [posts, setPosts] = useState(REAL_BLOG_POSTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetch(apiUrl('/api/blog/posts'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (mounted && data?.ok && Array.isArray(data.posts) && data.posts.length > 0) {
          setPosts([...data.posts].sort((a, b) => Number(b.id) - Number(a.id)));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const post = useMemo(() => {
    return posts.find((p) => String(p.slug || p.id) === String(slug) || String(p.id) === String(slug));
  }, [posts, slug]);

  const relatedPosts = useMemo(() => {
    if (!post) return [];
    const sameCat = posts.filter((p) => (p.slug || p.id) !== (post.slug || post.id) && p.category === post.category);
    const others = posts.filter((p) => (p.slug || p.id) !== (post.slug || post.id) && p.category !== post.category);
    return [...sameCat, ...others].slice(0, 3);
  }, [posts, post]);

  useDocumentTitle(post ? `${post.title} — ShipMate Blog` : 'Article Not Found — ShipMate Blog');

  if (!post && loaded) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 720, textAlign: 'center' }}>
          <span className="eyebrow eyebrow-crimson">404</span>
          <h1>Blog Article Not Found</h1>
          <p className="lead" style={{ marginBottom: 24 }}>
            The article you are looking for may have been moved or deleted.
          </p>
          <Link className="btn btn-primary" to="/blog">
            &larr; Back to All Blog Posts
          </Link>
        </div>
      </section>
    );
  }

  if (!post) return null;

  return (
    <>
      {/* Full Article Hero */}
      <section className="page-hero">
        <div
          className="page-hero-bg"
          style={{ backgroundImage: `url('${post.img}')`, opacity: 0.25 }}
        />
        <div className="container page-hero-inner" style={{ maxWidth: 920 }}>
          <div className="breadcrumb">
            <Link to="/">Home</Link> <span>/</span> <Link to="/blog">Blog</Link> <span>/</span>{' '}
            <span>{post.categoryLabel}</span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <span className="eyebrow eyebrow-dark" style={{ marginBottom: 0 }}>
              {post.categoryLabel}
            </span>
            <span className="mono" style={{ fontSize: '0.82rem', color: '#CBD5E1' }}>
              {post.date} &bull; By {post.author} &bull; {post.readTime}
            </span>
          </div>
          <h1>{post.title}</h1>
          <div className="lead rich-content" dangerouslySetInnerHTML={{ __html: post.excerpt || '' }} />
        </div>
      </section>

      {/* Full Editorial Content */}
      <section className="section">
        <div className="container" style={{ maxWidth: 880 }}>
          <div style={{ marginBottom: 24 }}>
            <Link className="btn btn-outline btn-sm" to="/blog">
              &larr; Back to ShipMate Blog
            </Link>
          </div>

          <article className="card" style={{ padding: '36px 40px' }}>
            {/* Featured Image */}
            <div
              style={{
                borderRadius: 'var(--radius-lg)',
                overflow: 'hidden',
                marginBottom: 28,
                border: '1px solid var(--border-subtle)',
                background: post.imgContain ? '#FFFFFF' : 'var(--bg-subtle)',
                padding: post.imgContain ? 28 : 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <img
                src={post.img}
                alt={post.imgAlt || post.title}
                style={{
                  maxHeight: 420,
                  width: post.imgContain ? 'auto' : '100%',
                  objectFit: post.imgContain ? 'contain' : 'cover',
                }}
              />
            </div>

            {/* Article Blocks */}
            <div style={{ fontSize: '1.03rem', lineHeight: 1.8 }}>
              {(post.blocks || []).map((block, idx) => {
                if (block.type === 'html') {
                  return <div key={idx} className="rich-content" dangerouslySetInnerHTML={{ __html: block.html || '' }} />;
                }
                if (block.type === 'meta') {
                  return (
                    <p key={idx} className="mono text-muted" style={{ fontSize: '0.82rem', marginBottom: 18 }}>
                      {block.text}
                    </p>
                  );
                }
                if (block.type === 'h4') {
                  return (
                    <h3 key={idx} style={{ marginTop: 28, marginBottom: 12, fontSize: '1.32rem' }}>
                      {block.text}
                    </h3>
                  );
                }
                if (block.type === 'ul') {
                  return (
                    <ul key={idx} className="check-list" style={{ marginTop: 12, marginBottom: 22 }}>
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
                        margin: '24px 0',
                        padding: 16,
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
            </div>

            {/* Official Regulatory Reference Links (if any) */}
            {(post.links || []).length > 0 && (
              <div
                style={{
                  marginTop: 32,
                  paddingTop: 22,
                  borderTop: '1px solid var(--border-subtle)',
                }}
              >
                <span className="mono text-muted" style={{ fontSize: '0.76rem', display: 'block', marginBottom: 12 }}>
                  REFERENCED RESOURCES
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {post.links.map((lnk) => (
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
              </div>
            )}

            {/* Footer CTA inside Article */}
            <div
              style={{
                marginTop: 32,
                paddingTop: 22,
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 14,
              }}
            >
              <Link className="btn btn-outline" to="/blog">
                &larr; All Blog Articles
              </Link>
              <Link className="btn btn-primary" to="/contact">
                Questions? Contact ShipMate <ArrowIcon />
              </Link>
            </div>
          </article>
        </div>
      </section>

      {/* Related Articles */}
      {relatedPosts.length > 0 && (
        <section className="section section-alt">
          <div className="container">
            <div className="section-header" style={{ marginBottom: 32 }}>
              <span className="eyebrow eyebrow-navy">Continue Reading</span>
              <h2>More from ShipMate&trade; Blog</h2>
            </div>
            <div className="grid-3">
              {relatedPosts.map((rel) => {
                const relSlug = rel.slug || rel.id;
                return (
                  <article key={relSlug} className="card card-media">
                    <div
                      className="card-thumb"
                      style={
                        rel.imgContain
                          ? { background: '#FFFFFF', padding: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }
                          : undefined
                      }
                    >
                      <img
                        src={rel.img}
                        alt={rel.imgAlt || rel.title}
                        loading="lazy"
                        style={rel.imgContain ? { objectFit: 'contain', maxHeight: '100%' } : undefined}
                      />
                    </div>
                    <div className="card-body">
                      <span className="eyebrow" style={{ alignSelf: 'flex-start', marginBottom: 8 }}>{rel.categoryLabel}</span>
                      <h3 style={{ fontSize: '1.08rem', marginBottom: 8 }}>{rel.title}</h3>
                      <div
                        className="text-muted rich-content"
                        style={{ fontSize: '0.88rem' }}
                        dangerouslySetInnerHTML={{ __html: rel.excerpt || '' }}
                      />
                      <Link className="card-footer-link" to={`/blog/${relSlug}`}>
                        View Full Blog <ArrowIcon />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
