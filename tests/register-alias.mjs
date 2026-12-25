import { register } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const rootUrl = pathToFileURL(path.resolve(process.cwd(), 'src')).href;

const loaderCode = `
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const srcDir = fileURLToPath(${JSON.stringify(rootUrl)});

function tryResolveFile(candidate) {
  for (const ext of ['', '.ts', '.tsx', '.js', '.mjs']) {
    const full = candidate + ext;
    if (fs.existsSync(full) && fs.statSync(full).isFile()) {
      return pathToFileURL(full).href;
    }
  }
  const idx = path.join(candidate, 'index.ts');
  if (fs.existsSync(idx)) return pathToFileURL(idx).href;
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('next/') && !specifier.endsWith('.js')) {
    return nextResolve(specifier + '.js', context);
  }
  if (specifier.startsWith('@/')) {
    const rel = specifier.slice(2);
    const resolved = tryResolveFile(path.join(srcDir, rel));
    if (resolved) return { shortCircuit: true, url: resolved };
  }
  if ((specifier.startsWith('./') || specifier.startsWith('../')) && context.parentURL?.startsWith('file:')) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    const resolved = tryResolveFile(path.resolve(parentDir, specifier));
    if (resolved) return { shortCircuit: true, url: resolved };
  }
  return nextResolve(specifier, context);
}
`;

register(`data:text/javascript,${encodeURIComponent(loaderCode)}`);
