import fs from 'fs';
import path from 'path';

const src = path.join(process.cwd(), 'src/email/templates');
const dest = path.join(process.cwd(), 'dist/email/templates');

fs.mkdirSync(dest, { recursive: true });
for (const file of fs.readdirSync(src)) {
  fs.copyFileSync(path.join(src, file), path.join(dest, file));
}