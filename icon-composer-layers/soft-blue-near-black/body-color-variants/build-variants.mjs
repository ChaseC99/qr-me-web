import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const dir = path.dirname(fileURLToPath(import.meta.url));
const source = await fs.readFile(path.join(dir, '..', 'qrme-soft-blue-near-black.svg'), 'utf8');
const variants = [
  ['A', 'Original black', '#1B1B1B'],
  ['B', 'Soft charcoal', '#363B40'],
  ['C', 'Blue black', '#101F2B'],
  ['D', 'Warm charcoal', '#3B3432'],
  ['E', 'Deep navy', '#173754'],
  ['F', 'Slate blue', '#36566B'],
  ['G', 'Steel blue', '#607F91'],
  ['H', 'Muted teal', '#2C646A'],
  ['I', 'Petrol', '#145563'],
  ['J', 'Cobalt', '#2450A1'],
  ['K', 'Indigo', '#383B6A'],
  ['L', 'Smoky plum', '#574258'],
  ['M', 'Copper', '#925C43'],
  ['N', 'Sand', '#BBA68D'],
  ['O', 'Ice blue', '#B6D9E5'],
  ['P', 'Frost', '#F0F4F2'],
].map(([id, name, color]) => ({id, name, color, slug:`${id.toLowerCase()}-${name.toLowerCase().replaceAll(' ', '-')}`}));

const rgb = hex => hex.slice(1).match(/../g).map(s => parseInt(s, 16));
function recolorHighlight(oldColor, bodyColor) {
  const base = rgb(bodyColor), original = rgb(oldColor);
  return '#' + base.map((v, i) => Math.round(v + (255 - v) * (original[i] - 27) / (255 - 27)).toString(16).padStart(2, '0')).join('').toUpperCase();
}

function makeVariant(v) {
  let svg = source.replace('<title>QRMe · Soft blue QR and near-black person</title>', `<title>QRMe · ${v.id} · ${v.name}</title>`)
    .replace('inkscape:label="03 · Near-black person"', `inkscape:label="03 · ${v.name} person"`)
    .replace('fill="#1B1B1B" filter="url(#person-shadow)"', `fill="${v.color}" filter="url(#person-shadow)"`);
  for (const id of ['head-satin', 'body-satin']) {
    const gradient = new RegExp(`(<radialGradient id="${id}"[^>]*>)([\\s\\S]*?)(</radialGradient>)`);
    svg = svg.replace(gradient, (_, start, stops, end) => start + stops.replace(/stop-color="(#[A-Fa-f0-9]{6})"/g, (_m, color) => `stop-color="${recolorHighlight(color, v.color)}"`) + end);
  }
  return svg;
}

await fs.mkdir(path.join(dir, 'svg'), {recursive:true});
await fs.mkdir(path.join(dir, 'png'), {recursive:true});
const thumbnails = [];
for (const v of variants) {
  const svg = makeVariant(v);
  const svgPath = path.join(dir, 'svg', v.slug + '.svg');
  await fs.writeFile(svgPath, svg);
  const image = await sharp(Buffer.from(svg)).resize(1024,1024).png().toBuffer();
  await fs.writeFile(path.join(dir, 'png', v.slug + '.png'), image);
  thumbnails.push(await sharp(image).resize(320,320).png().toBuffer());
}

function sheetLabels(subset, title, subtitle) {
  const parts = [
    '<rect width="1680" height="1100" fill="#F6F7F8"/>',
    `<text x="64" y="72" font-size="38" font-weight="650" fill="#172731">${title}</text>`,
    `<text x="64" y="112" font-size="23" fill="#64717B">${subtitle}</text>`,
  ];
  subset.forEach((v, i) => {
    const left = 64 + (i % 4) * 394, top = 148 + Math.floor(i / 4) * 448;
    parts.push(`<rect x="${left}" y="${top}" width="370" height="426" rx="18" fill="#FFFFFF"/>`);
    parts.push(`<text x="${left+24}" y="${top+377}" font-size="24" font-weight="600" fill="#172731">${v.id} · ${v.name}</text>`);
    parts.push(`<rect x="${left+25}" y="${top+394}" width="13" height="13" rx="3" fill="${v.color}" stroke="#9BA4AC" stroke-opacity=".3"/>`);
    parts.push(`<text x="${left+48}" y="${top+407}" font-size="19" fill="#6A7780">${v.color}</text>`);
  });
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1680" height="1100"><g font-family="Helvetica Neue, Arial, sans-serif">${parts.join('')}</g></svg>`);
}

for (let sheet = 0; sheet < 2; sheet++) {
  const subset = variants.slice(sheet*8, sheet*8+8);
  const labels = sheetLabels(subset, sheet === 0 ? 'QRMe / Person color · 01' : 'QRMe / Person color · 02', sheet === 0 ? 'Charcoal, blue, and teal · A is the current version' : 'A wider palette · Blue background and QR color stay fixed');
  const composites = subset.map((_v, i) => ({input:thumbnails[sheet*8+i],left:89+(i%4)*394,top:168+Math.floor(i/4)*448}));
  await sharp(labels).composite(composites).png().toFile(path.join(dir,`comparison-${sheet+1}.png`));
}

await fs.writeFile(path.join(dir, 'variants.json'), JSON.stringify(variants, null, 2)+'\n');
await fs.writeFile(path.join(dir, 'README.md'), `# QRMe person-color variants\n\nSixteen SVG variants of the selected layered logo. A is the original color. All paths, the app-blue base, QR appearance, shadows, highlight positions, and highlight opacity are unchanged. Only the person fill and the corresponding highlight colors change. Each variant retains the three editable layers.\n\nThe two comparison PNGs show all options. Full-resolution transparent PNGs are in \`png/\`; layered SVGs are in \`svg/\`. Original source files and Icon Composer documents are unchanged.\n\n| Variant | Person fill | Layered SVG |\n| --- | --- | --- |\n${variants.map(v=>`| ${v.id} · ${v.name} | ${v.color} | [Open SVG](svg/${v.slug}.svg) |`).join('\n')}\n\nRegenerate with \`node icon-composer-layers/soft-blue-near-black/body-color-variants/build-variants.mjs\`.\n`);
console.log(`Created ${variants.length} layered SVGs, full-size PNGs, and two comparison sheets.`);
