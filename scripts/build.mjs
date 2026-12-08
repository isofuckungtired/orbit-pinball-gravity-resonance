import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = process.cwd();
const htmlTemplate = await readFile(resolve(root, 'index.html'), 'utf8');
const css = await readFile(resolve(root, 'style.css'), 'utf8');

await mkdir(resolve(root, 'dist'), { recursive: true });

for (const [file, minify] of [
  ['index.html', true],
  ['index-dev.html', false],
]) {
  const result = await build({
    entryPoints: [resolve(root, 'src/main.js')],
    bundle: true,
    format: 'iife',
    target: ['es2020'],
    minify,
    write: false,
    legalComments: 'none',
    logLevel: 'silent',
  });
  const js = result.outputFiles[0].text;

  let html = htmlTemplate.replace(
    '<link rel="stylesheet" href="style.css">',
    () => `<style>\n${css}\n</style>`
  );
  html = html.replace(
    '<script type="module" src="src/main.js"></script>',
    () => `<script>\n${js}\n</script>`
  );

  if (html.includes('href="style.css"') || html.includes('src="src/main.js"')) {
    throw new Error(`Failed to inline assets for ${file}`);
  }

  await writeFile(resolve(root, 'dist', file), html);
  console.log(`${file}: ${(html.length / 1024).toFixed(1)} KB`);
}
