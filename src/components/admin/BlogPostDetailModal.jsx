import { Link } from 'react-router-dom';
import { CancelIcon, EditIcon, ExternalIcon } from '../Icons';
import { BLOG_CAT_MAP, prettifyCategorySlug } from './adminConstants';

export default function BlogPostDetailModal({
  selectedPost,
  categoryLabelMap = BLOG_CAT_MAP,
  canEdit = true,
  onClose,
  onEdit,
}) {
  const catLabel = selectedPost
    ? selectedPost.categoryLabel || categoryLabelMap[selectedPost.category] || prettifyCategorySlug(selectedPost.category)
    : '';
  return (
    <div
      className={`modal-backdrop${selectedPost ? ' open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Blog Post Preview"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {selectedPost && (
        <div className="modal-dialog modal-lg">
          <div className="modal-head">
            <div>
              <span className="mono text-green" style={{ fontSize: '0.74rem', display: 'block', marginBottom: 4 }}>
                BLOG POST #{selectedPost.id} &bull; {catLabel} &bull; {selectedPost.date || selectedPost.published_date} &bull; By {selectedPost.author}
              </span>
              <h3 style={{ margin: 0, fontSize: '1.25rem' }}>{selectedPost.title}</h3>
            </div>
            <button className="icon-btn" type="button" onClick={onClose} aria-label="Close modal">
              &times;
            </button>
          </div>

          <div className="modal-body" style={{ lineHeight: 1.75 }}>
            {(selectedPost.img || selectedPost.image_url) && (
              <div
                style={{
                  borderRadius: 'var(--radius-md)',
                  overflow: 'hidden',
                  marginBottom: 20,
                  border: '1px solid var(--border-subtle)',
                  background: selectedPost.imgContain ? '#FFFFFF' : 'var(--bg-subtle)',
                  padding: selectedPost.imgContain ? 20 : 0,
                  maxHeight: 320,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <img
                  src={selectedPost.img || selectedPost.image_url}
                  alt={selectedPost.imgAlt || selectedPost.title}
                  style={{
                    maxHeight: 280,
                    width: selectedPost.imgContain ? 'auto' : '100%',
                    objectFit: selectedPost.imgContain ? 'contain' : 'cover',
                  }}
                />
              </div>
            )}

            <div className="card-subtle-tile" style={{ marginBottom: 18, display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: '0.84rem' }}>
              <span><strong>Author:</strong> {selectedPost.author}</span>
              <span><strong>Published:</strong> {selectedPost.date || selectedPost.published_date}</span>
              <span><strong>Read Time:</strong> {selectedPost.readTime || selectedPost.read_time || '4 min read'}</span>
              <span>
                <strong>Category:</strong>{' '}
                <span className="search-badge">{catLabel}</span>
              </span>
            </div>

            {selectedPost.excerpt && (
              <div style={{ marginBottom: 18 }}>
                <label className="form-label" style={{ marginBottom: 6 }}>Short Excerpt</label>
                <div
                  className="rich-content text-muted"
                  style={{
                    padding: '12px 16px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-alt)',
                    fontSize: '0.92rem',
                  }}
                  dangerouslySetInnerHTML={{ __html: selectedPost.excerpt }}
                />
              </div>
            )}

            <div style={{ marginBottom: 20 }}>
              <label className="form-label" style={{ marginBottom: 8 }}>Article Content</label>
              {(selectedPost.blocks || []).length > 0 ? (
                <div>
                  {selectedPost.blocks.map((block, idx) => {
                    if (block.type === 'html') {
                      return <div key={idx} className="rich-content" dangerouslySetInnerHTML={{ __html: block.html || '' }} />;
                    }
                    if (block.type === 'meta') {
                      return (
                        <p key={idx} className="mono text-muted" style={{ fontSize: '0.8rem', marginBottom: 14 }}>
                          {block.text}
                        </p>
                      );
                    }
                    if (block.type === 'h4') {
                      return (
                        <h4 key={idx} style={{ marginTop: 20, marginBottom: 8 }}>
                          {block.text}
                        </h4>
                      );
                    }
                    if (block.type === 'ul') {
                      return (
                        <ul key={idx} className="check-list" style={{ marginTop: 10, marginBottom: 16 }}>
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
                            margin: '16px 0',
                            padding: 12,
                            borderRadius: 'var(--radius-md)',
                            background: '#FFFFFF',
                            border: '1px solid var(--border-subtle)',
                            display: 'inline-block',
                            maxWidth: '100%',
                          }}
                        >
                          <img
                            src={block.src}
                            alt={block.alt || ''}
                            style={{ maxWidth: block.maxWidth || '100%', height: 'auto', margin: '0 auto' }}
                          />
                        </div>
                      );
                    }
                    return <p key={idx}>{block.text}</p>;
                  })}
                </div>
              ) : selectedPost.content_text ? (
                <div className="rich-content" dangerouslySetInnerHTML={{ __html: selectedPost.content_text }} />
              ) : (
                <p className="text-muted">(No additional article body content.)</p>
              )}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Link
                  className="btn btn-primary btn-sm"
                  to={`/blog/${selectedPost.slug || selectedPost.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open Public Post <ExternalIcon />
                </Link>
                {selectedPost.sourceUrl && (
                  <a
                    className="btn btn-outline btn-sm"
                    href={selectedPost.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Original Source <ExternalIcon />
                  </a>
                )}
                {canEdit && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => onEdit(selectedPost)}
                  >
                    <EditIcon /> Edit
                  </button>
                )}
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
                <CancelIcon /> Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
