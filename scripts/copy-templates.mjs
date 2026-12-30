import fs from 'fs';
import path from 'path';

/** Recursively copy src/templates → dist/templates (EJS, CSS, etc.). */
function copyRecursive(srcDir, destDir) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(destDir, { recursive: true });
  for (const name of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, name.name);
    const destPath = path.join(destDir, name.name);
    if (name.isDirectory()) {
      copyRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

copyRecursive(path.join(process.cwd(), 'src/templates'), path.join(process.cwd(), 'dist/templates'));