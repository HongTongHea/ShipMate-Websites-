import { useState } from 'react';
import { CancelIcon, SaveIcon } from '../Icons';
import RichTextEditor from '../RichTextEditor';
import { BLOG_CATEGORY_OPTIONS } from './adminConstants';

export default function BlogPostModal({
  open,
  editingPostId,
  postState,
  setPostState,
  categories = BLOG_CATEGORY_OPTIONS,
  savingCategory = false,
  onAddCategory,
  postImgMode,
  setPostImgMode,
  setPostImageFile,
  savingPost,
  onClose,
  onSubmit,
}) {
  const [addingCat, setAddingCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  const handleQuickAddCategory = async () => {
    if (!newCatName.trim() || !onAddCategory) return;
    const created = await onAddCategory('blog', newCatName.trim());
    if (created) {
      setPostState((prev) => ({ ...prev, category: created.value }));
      setNewCatName('');
      setAddingCat(false);
    }
  };
  return (
    <div
      className={`modal-backdrop${open ? ' open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={editingPostId ? 'Edit Blog Post' : 'Add Blog Post'}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {open && (
        <div className="modal-dialog modal-lg">
          <div className="modal-head">
            <div>
              <span className="mono text-green" style={{ fontSize: '0.74rem', display: 'block', marginBottom: 2 }}>
                {editingPostId ? `EDIT BLOG POST #${editingPostId}` : 'NEW BLOG POST'}
              </span>
              <h3 style={{ margin: 0, fontSize: '1.2rem' }}>
                {editingPostId ? 'Edit Blog Post' : 'Add New Blog Post'}
              </h3>
            </div>
            <button className="icon-btn" type="button" onClick={onClose} aria-label="Close modal">
              &times;
            </button>
          </div>

          <div className="modal-body">
            <form onSubmit={onSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="m-bp-title">Article Title *</label>
                <input
                  id="m-bp-title"
                  className="form-control"
                  type="text"
                  required
                  placeholder="e.g. 2026 DOT 49 CFR Lithium Battery Compliance Update"
                  value={postState.title}
                  onChange={(e) => setPostState({ ...postState, title: e.target.value })}
                />
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <label className="form-label" htmlFor="m-bp-cat">Category *</label>
                    {onAddCategory && (
                      <button
                        type="button"
                        className="adm-link-btn"
                        style={{ fontSize: '0.76rem', marginBottom: 6 }}
                        onClick={() => setAddingCat((v) => !v)}
                      >
                        {addingCat ? 'Cancel' : '+ New Category'}
                      </button>
                    )}
                  </div>
                  <select id="m-bp-cat" className="form-control" value={postState.category} onChange={(e) => setPostState({ ...postState, category: e.target.value })}>
                    {categories.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                  {addingCat && (
                    <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                      <input
                        className="form-control"
                        type="text"
                        placeholder="e.g. Training Tips"
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleQuickAddCategory();
                          }
                        }}
                        style={{ height: 36, fontSize: '0.84rem' }}
                      />
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={savingCategory || !newCatName.trim()}
                        onClick={handleQuickAddCategory}
                      >
                        {savingCategory ? '...' : 'Add'}
                      </button>
                    </div>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="m-bp-author">Author *</label>
                  <input
                    id="m-bp-author"
                    className="form-control"
                    type="text"
                    required
                    value={postState.author}
                    onChange={(e) => setPostState({ ...postState, author: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="m-bp-date">Publication Date *</label>
                  <input
                    id="m-bp-date"
                    className="form-control"
                    type="text"
                    required
                    placeholder="March 18, 2026"
                    value={postState.published_date}
                    onChange={(e) => setPostState({ ...postState, published_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="m-bp-read">Read Time</label>
                  <input
                    id="m-bp-read"
                    className="form-control"
                    type="text"
                    placeholder="4 min read"
                    value={postState.read_time}
                    onChange={(e) => setPostState({ ...postState, read_time: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label className="form-label">Featured Image *</label>
                  <div className="mode-switch">
                    <button type="button" className={postImgMode === 'url' ? 'active' : ''} onClick={() => setPostImgMode('url')}>URL</button>
                    <button type="button" className={postImgMode === 'file' ? 'active' : ''} onClick={() => setPostImgMode('file')}>Upload File</button>
                  </div>
                </div>
                {postImgMode === 'url' ? (
                  <input
                    className="form-control"
                    type="url"
                    required={!editingPostId}
                    placeholder="https://www.shipmate.com/wp-content/uploads/..."
                    value={postState.image_url}
                    onChange={(e) => setPostState({ ...postState, image_url: e.target.value })}
                  />
                ) : (
                  <input className="form-control" type="file" accept="image/*" required={!editingPostId} onChange={(e) => setPostImageFile(e.target.files?.[0] || null)} />
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="m-bp-excerpt">Short Excerpt *</label>
                <RichTextEditor
                  key={`post-excerpt-${editingPostId ?? 'new'}`}
                  id="m-bp-excerpt"
                  value={postState.excerpt}
                  onChange={(html) => setPostState((prev) => ({ ...prev, excerpt: html }))}
                  placeholder="Concise summary displayed on the blog grid card..."
                  minHeight={88}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="m-bp-body">Full Article Content</label>
                <RichTextEditor
                  key={`post-body-${editingPostId ?? 'new'}`}
                  id="m-bp-body"
                  value={postState.content_text}
                  onChange={(html) => setPostState((prev) => ({ ...prev, content_text: html }))}
                  placeholder="Write and format the full blog article content here..."
                  minHeight={190}
                  allowVideo
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="m-bp-src">Original Source URL (Optional)</label>
                <input
                  id="m-bp-src"
                  className="form-control"
                  type="url"
                  placeholder="https://www.shipmate.com/..."
                  value={postState.source_url}
                  onChange={(e) => setPostState({ ...postState, source_url: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
                <button type="button" className="btn btn-outline" onClick={onClose}>
                  <CancelIcon /> Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingPost}>
                  <SaveIcon /> {savingPost ? 'Saving...' : editingPostId ? 'Save Blog Changes' : 'Publish Blog Post'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
