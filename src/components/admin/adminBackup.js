function escapeSqlValue(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'boolean') return val ? '1' : '0';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : 'NULL';
  const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
  return `'${str.replace(/'/g, "''")}'`;
}

export function buildLocalBackupSql({ forms, posts, users, inquiries, emailSettings }) {
  const now = new Date();
  const lines = [
    '-- ============================================================================',
    '-- ShipMate, Inc. Database Backup (shipmate_db)',
    `-- Generated at: ${now.toISOString()}`,
    '-- ============================================================================',
    '',
  ];

  lines.push(`-- Table: library_forms (${forms.length} rows)`);
  forms.forEach((f) => {
    lines.push(
      `INSERT INTO library_forms (id, title, category, meta, image_url, pdf_url, sort_order) VALUES (${escapeSqlValue(f.id)}, ${escapeSqlValue(f.title)}, ${escapeSqlValue(f.category)}, ${escapeSqlValue(f.meta)}, ${escapeSqlValue(f.image_url || f.src || '')}, ${escapeSqlValue(f.pdf_url || f.pdf || '')}, ${escapeSqlValue(f.sort_order ?? 0)});`
    );
  });
  lines.push('');

  lines.push(`-- Table: blog_posts (${posts.length} rows)`);
  posts.forEach((p) => {
    lines.push(
      `INSERT INTO blog_posts (id, slug, title, published_date, author, category, category_label, read_time, image_url, source_url, excerpt, blocks_json) VALUES (${escapeSqlValue(p.id)}, ${escapeSqlValue(p.slug || '')}, ${escapeSqlValue(p.title)}, ${escapeSqlValue(p.published_date || p.date || '')}, ${escapeSqlValue(p.author || '')}, ${escapeSqlValue(p.category || 'regulations')}, ${escapeSqlValue(p.categoryLabel || p.category_label || '')}, ${escapeSqlValue(p.readTime || p.read_time || '4 min read')}, ${escapeSqlValue(p.image_url || p.img || '')}, ${escapeSqlValue(p.sourceUrl || p.source_url || '')}, ${escapeSqlValue(p.excerpt || '')}, ${escapeSqlValue(p.blocks ? JSON.stringify(p.blocks) : p.blocks_json || '[]')});`
    );
  });
  lines.push('');

  lines.push(`-- Table: admin_users (${users.length} rows)`);
  users.forEach((u) => {
    lines.push(
      `INSERT INTO admin_users (id, full_name, username, email, role, status) VALUES (${escapeSqlValue(u.id)}, ${escapeSqlValue(u.full_name)}, ${escapeSqlValue(u.username)}, ${escapeSqlValue(u.email)}, ${escapeSqlValue(u.role)}, ${escapeSqlValue(u.status)});`
    );
  });
  lines.push('');

  lines.push(`-- Table: hazdox_inquiries (${inquiries.length} rows)`);
  inquiries.forEach((inq) => {
    lines.push(
      `INSERT INTO hazdox_inquiries (id, inquiry_type, full_name, sender_email, recipient_email, subject, transport_modes_json, product_tier, message, status) VALUES (${escapeSqlValue(inq.id)}, ${escapeSqlValue(inq.inquiry_type || 'hazdox')}, ${escapeSqlValue(inq.full_name)}, ${escapeSqlValue(inq.sender_email)}, ${escapeSqlValue(inq.recipient_email || '')}, ${escapeSqlValue(inq.subject || '')}, ${escapeSqlValue(JSON.stringify(inq.transport_modes || []))}, ${escapeSqlValue(inq.product_tier || '')}, ${escapeSqlValue(inq.message || '')}, ${escapeSqlValue(inq.status || 'New')});`
    );
  });
  lines.push('');

  lines.push('-- Table: email_settings (1 row)');
  lines.push(
    `INSERT INTO email_settings (id, recipient_email, provider, smtp_host, smtp_port, smtp_secure, smtp_user, from_email, auto_redirect) VALUES (1, ${escapeSqlValue(emailSettings.recipient_email)}, ${escapeSqlValue(emailSettings.provider)}, ${escapeSqlValue(emailSettings.smtp_host)}, ${escapeSqlValue(emailSettings.smtp_port)}, ${escapeSqlValue(emailSettings.smtp_secure)}, ${escapeSqlValue(emailSettings.smtp_user)}, ${escapeSqlValue(emailSettings.from_email)}, ${escapeSqlValue(emailSettings.auto_redirect)});`
  );
  lines.push('');
  return lines.join('\n');
}

export function triggerSqlDownload(sqlText, filename) {
  const blob = new Blob([sqlText], { type: 'application/sql;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
