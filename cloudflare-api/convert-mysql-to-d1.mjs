import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DatabaseSync } from 'node:sqlite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_TABLES = new Set([
  'admin_users',
  'blog_posts',
  'email_settings',
  'hazdox_inquiries',
  'library_forms',
]);

const inputPath = process.argv[2] || 'd:\\Downloads\\shipmate_db.sql';
const outputPath = process.argv[3] || path.join(__dirname, 'import-data.sql');

if (!fs.existsSync(inputPath)) {
  console.error(`Input SQL file not found: ${inputPath}`);
  console.error('Usage: node convert-mysql-to-d1.mjs "D:\\Downloads\\shipmate_db.sql"');
  process.exit(1);
}

const rawSql = fs.readFileSync(inputPath, 'utf8');

/**
 * Extract all INSERT INTO `table` (...) VALUES ...; statements safely,
 * respecting single-quoted MySQL strings with backslash escapes.
 */
function extractInsertStatements(sql) {
  const statements = [];
  const len = sql.length;
  let i = 0;

  while (i < len) {
    // Skip single-line comments (-- ...)
    if (sql[i] === '-' && sql[i + 1] === '-') {
      const nl = sql.indexOf('\n', i);
      i = nl === -1 ? len : nl + 1;
      continue;
    }
    // Skip block comments (/* ... */)
    if (sql[i] === '/' && sql[i + 1] === '*') {
      const end = sql.indexOf('*/', i + 2);
      i = end === -1 ? len : end + 2;
      continue;
    }

    // Check for INSERT INTO
    if (/^INSERT\s+INTO\s+/i.test(sql.slice(i, i + 20))) {
      const start = i;
      let inSingle = false;
      while (i < len) {
        const ch = sql[i];
        if (inSingle) {
          if (ch === '\\') {
            i += 2;
            continue;
          }
          if (ch === "'" && sql[i + 1] === "'") {
            i += 2;
            continue;
          }
          if (ch === "'") {
            inSingle = false;
          }
          i++;
        } else {
          if (ch === "'") {
            inSingle = true;
            i++;
          } else if (ch === ';') {
            i++;
            statements.push(sql.slice(start, i));
            break;
          } else {
            i++;
          }
        }
      }
      continue;
    }
    i++;
  }
  return statements;
}

/**
 * Convert a single MySQL INSERT statement into one or more SQLite INSERT OR REPLACE statements.
 */
function convertInsertToSqlite(stmt) {
  const headerMatch = stmt.match(/^INSERT\s+INTO\s+`?([a-zA-Z0-9_]+)`?\s*(\([^)]*\))\s*VALUES\s*/i);
  if (!headerMatch) return null;

  const table = headerMatch[1];
  if (!ALLOWED_TABLES.has(table)) return null;

  const columns = headerMatch[2].replace(/`/g, '');
  const valuesPart = stmt.slice(headerMatch[0].length, -1).trim(); // strip trailing ;

  // Split VALUES tuples "(...), (...)" and convert MySQL string literals to SQLite string literals
  const rows = [];
  let i = 0;
  const n = valuesPart.length;

  while (i < n) {
    while (i < n && (valuesPart[i] === ' ' || valuesPart[i] === '\n' || valuesPart[i] === '\r' || valuesPart[i] === '\t' || valuesPart[i] === ',')) {
      i++;
    }
    if (i >= n || valuesPart[i] !== '(') break;

    let out = '(';
    i++; // consume '('
    let depth = 1;
    let inSingle = false;

    while (i < n && depth > 0) {
      const ch = valuesPart[i];
      if (inSingle) {
        if (ch === '\\' && i + 1 < n) {
          const next = valuesPart[i + 1];
          if (next === "'") out += "''";
          else if (next === '"') out += '"';
          else if (next === '\\') out += '\\';
          else if (next === 'n') out += '\n';
          else if (next === 'r') out += '\r';
          else if (next === 't') out += '\t';
          else if (next === '0') out += '';
          else out += next;
          i += 2;
          continue;
        }
        if (ch === "'" && valuesPart[i + 1] === "'") {
          out += "''";
          i += 2;
          continue;
        }
        if (ch === "'") {
          inSingle = false;
          out += "'";
          i++;
          continue;
        }
        out += ch;
        i++;
      } else {
        if (ch === "'") {
          inSingle = true;
          out += "'";
          i++;
        } else if (ch === '(') {
          depth++;
          out += '(';
          i++;
        } else if (ch === ')') {
          depth--;
          out += ')';
          i++;
        } else {
          out += ch;
          i++;
        }
      }
    }
    rows.push(`INSERT OR REPLACE INTO ${table} ${columns} VALUES ${out};`);
  }

  return { table, rows };
}

const inserts = extractInsertStatements(rawSql);
const tablesSeen = new Set();
const allRowStatements = [];
const countsByTable = {};

for (const stmt of inserts) {
  const parsed = convertInsertToSqlite(stmt);
  if (!parsed) continue;
  tablesSeen.add(parsed.table);
  countsByTable[parsed.table] = (countsByTable[parsed.table] || 0) + parsed.rows.length;
  allRowStatements.push(...parsed.rows);
}

const outputLines = [
  '-- Auto-converted from MySQL phpMyAdmin dump for Cloudflare D1 (SQLite)',
  `-- Source: ${path.basename(inputPath)}`,
  '',
  ...[...tablesSeen].map((t) => `DELETE FROM ${t};`),
  '',
  ...allRowStatements,
  '',
];

const finalSql = outputLines.join('\n');

// Validate generated SQL against schema.sql in memory using SQLite before writing
const schemaPath = path.join(__dirname, 'schema.sql');
const sqlite = new DatabaseSync(':memory:');
sqlite.exec(fs.readFileSync(schemaPath, 'utf8'));
sqlite.exec(finalSql);

fs.writeFileSync(outputPath, finalSql, 'utf8');

console.log('Successfully converted & validated MySQL dump for Cloudflare D1!');
console.log(`Output file: ${outputPath}`);
for (const [table, count] of Object.entries(countsByTable)) {
  console.log(`  - ${table}: ${count} row(s)`);
}
