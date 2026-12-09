#!/usr/bin/env node
// 品牌配色对比度检查（WCAG）。用法：node scripts/brand-contrast.mjs
// 改了 styles.css 里的颜色变量后，同步更新下面的 PAIRS 再跑一次。
const lum = (h) => {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(1 + i, 3 + i), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mix = (fg, bg, a) => '#' + [0, 2, 4].map((i) => {
  const f = parseInt(fg.slice(1 + i, 3 + i), 16), b = parseInt(bg.slice(1 + i, 3 + i), 16);
  return Math.round(f * a + b * (1 - a)).toString(16).padStart(2, '0');
}).join('');

const C = { paper: '#f4f1e8', ink: '#171816', blue: '#273870', orange: '#f26b38', chair: '#d81e1e' };
// [名称, 前景, 背景, 是否大字(>=24px 或 >=18.66px 粗体)]
const PAIRS = [
  ['正文 ink / paper', C.ink, C.paper, false],
  ['hero 白字 / blue', '#ffffff', C.blue, true],
  ['价格区 ink / orange', C.ink, C.orange, false],
  ['小编号 orange / paper', C.orange, C.paper, false],
  ['blue 强调 / paper', C.blue, C.paper, true],
  ['说明文字 ink@.62 / paper', mix(C.ink, C.paper, 0.62), C.paper, false],
  ['椅子红 / paper', C.chair, C.paper, false],
  ['白字 / 椅子红', '#ffffff', C.chair, false],
];
let fail = 0;
for (const [name, fg, bg, large] of PAIRS) {
  const r = ratio(fg, bg), need = large ? 3 : 4.5, ok = r >= need;
  if (!ok) fail++;
  console.log(`${r.toFixed(2).padStart(5)}  ${ok ? 'OK  ' : 'FAIL'}  (需 ${need})  ${name}`);
}
process.exit(fail ? 1 : 0);
