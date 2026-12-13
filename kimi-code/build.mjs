// 화면 코드 묶기
//   1) src/client/main.js → public/app.js, public/app.css
//   2) public/ 의 모든 파일을 워커 안에 넣을 수 있게 src/worker/static/ 으로 옮기고 목록(index.js)을 만듭니다.
//      (정적 파일을 따로 올리지 않고 워커 하나로 배포합니다)
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import * as esbuild from 'esbuild';

const watch = process.argv.includes('--watch');
const options = {
  entryPoints: { app: 'src/client/main.js' },
  outdir: 'public',
  bundle: true,
  format: 'esm',
  target: ['es2022'],
  minify: !watch,
  sourcemap: false,
  legalComments: 'none',
  logLevel: 'info',
  charset: 'utf8',
};

const TYPES = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  svg: 'image/svg+xml',
  txt: 'text/plain; charset=utf-8',
  json: 'application/json',
  webmanifest: 'application/manifest+json',
};

function embedStatic() {
  const out = 'src/worker/static';
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const imports = [];
  const entries = [];
  readdirSync('public')
    .filter((f) => !f.startsWith('.') && !f.endsWith('.map'))
    .sort()
    .forEach((name, i) => {
      const ext = name.split('.').pop().toLowerCase();
      const type = TYPES[ext];
      if (!type) throw new Error('알 수 없는 파일 종류: ' + name);
      const buf = readFileSync('public/' + name);
      const etag = '"' + createHash('sha256').update(buf).digest('base64url').slice(0, 20) + '"';
      writeFileSync(`${out}/${name}.txt`, buf);
      imports.push(`import f${i} from './${name}.txt';`);
      entries.push(`  '/${name}': { body: f${i}, type: ${JSON.stringify(type)}, etag: ${JSON.stringify(etag)} },`);
    });
  writeFileSync(
    `${out}/index.js`,
    `// 자동으로 만들어진 파일입니다 (node build.mjs). 직접 고치지 마세요.\n${imports.join('\n')}\n\nexport const FILES = {\n${entries.join('\n')}\n};\n`,
  );
  console.log(`  워커에 넣은 파일 ${entries.length}개 → ${out}/`);
}

if (watch) {
  const ctx = await esbuild.context({
    ...options,
    plugins: [{ name: 'embed', setup: (b) => b.onEnd((r) => !r.errors.length && embedStatic()) }],
  });
  await ctx.watch();
} else {
  await esbuild.build(options);
  embedStatic();
}
