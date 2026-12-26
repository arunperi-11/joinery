/* Adds ?v=<fingerprint> to each file in index.html, so browsers never mix old and new files.
   npm run stamp updates it; npm test runs it with --check. */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..'), page = path.join(root, 'index.html'), html = fs.readFileSync(page, 'utf8');
const next = html.replace(/(src|href)="((?:js|css|levels|vendor)\/[^"?]+)(?:\?v=\w+)?"/g, (_, attr, file) =>
  `${attr}="${file}?v=${crypto.createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex').slice(0, 8)}"`);
if (process.argv.includes('--check')) {
  if (next !== html) { console.log('FAIL index.html is out of date. Run: npm run stamp'); process.exit(1); }
} else fs.writeFileSync(page, next);
