/**
 * 构建期样式处理脚本（father build 之后执行）：
 *
 * 1. 将 esm/ 下所有 .less 编译为同名 .css（less 编译器，产物可被任意打包器直接消费）；
 * 2. 将 esm/ 下 JS 中的 `import './xxx.less'` 改写为 `import './xxx.css'`，
 *    实现「使用组件即自动引入样式」，消费方无需手动 import 样式文件。
 *
 * 说明：
 * - 原始 .less 文件保留在产物中（esm 目录下同名 .less），便于需要深度定制主题的消费方二次编译；
 * - 样式文件已通过 package.json 的 sideEffects 声明，不会被 tree-shaking 误删；
 * - 字体等静态资源由 father 原样拷贝（esm/styles/assets/fonts），无需额外处理。
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import less from 'less';

const esmDir = fileURLToPath(new URL('../esm', import.meta.url));

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(full)));
    } else {
      files.push(full);
    }
  }
  return files;
}

const rel = (file) => file.slice(esmDir.length + 1);
const files = await walk(esmDir);

// 1. 编译 less -> css
const lessFiles = files.filter((file) => file.endsWith('.less'));
for (const file of lessFiles) {
  const code = await readFile(file, 'utf8');
  const { css } = await less.render(code, {
    filename: file,
    paths: [dirname(file)],
  });
  await writeFile(file.replace(/\.less$/, '.css'), css, 'utf8');
  console.log(
    `[build-css] ${rel(file)} -> ${rel(file).replace(/\.less$/, '.css')}`,
  );
}

// 2. JS 中的 less 引用改写为 css
const jsFiles = files.filter((file) => file.endsWith('.js'));
for (const file of jsFiles) {
  const code = await readFile(file, 'utf8');
  if (!code.includes('.less')) continue;
  const next = code.replaceAll(".less'", ".css'").replaceAll('.less"', '.css"');
  await writeFile(file, next, 'utf8');
  console.log(`[build-css] rewrite imports: ${rel(file)}`);
}

// 3. d.ts 中的样式副作用导入移除（声明文件不参与运行时，
//    且 TS 无法解析 .less/.css 模块，保留会导致消费方类型解析报错）
const dtsFiles = files.filter((file) => file.endsWith('.d.ts'));
for (const file of dtsFiles) {
  const code = await readFile(file, 'utf8');
  const next = code
    .replace(/^import ['"].+\.(?:less|css)['"];$/gm, '')
    .replace(/\n{3,}/g, '\n\n');
  if (next !== code) {
    await writeFile(file, next, 'utf8');
    console.log(`[build-css] strip style imports in d.ts: ${rel(file)}`);
  }
}

console.log(`[build-css] done: ${lessFiles.length} less compiled`);
