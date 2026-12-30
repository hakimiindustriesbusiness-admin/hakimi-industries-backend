import fs from 'fs';
import path from 'path';

/** Root for all HTML/EJS templates (`src/templates` in dev, `dist/templates` after build). */
export function resolveTemplatesRoot(): string {
  const candidates = [
    path.join(process.cwd(), 'src/templates'),
    path.join(process.cwd(), 'dist/templates'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'email', 'welcome.ejs'))) {
      return dir;
    }
  }
  return candidates[0]!;
}

export function templatePath(...segments: string[]): string {
  return path.join(resolveTemplatesRoot(), ...segments);
}