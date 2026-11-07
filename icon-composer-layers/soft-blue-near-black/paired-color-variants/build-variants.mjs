import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const dir = path.dirname(fileURLToPath(import.meta.url));
const source = await fs.readFile(path.join(dir, '..', 'qrme-soft-blue-near-black.svg'), 'utf8');
const rgb = hex => hex.slice(1).match(/../g).map(s => parseInt(s, 16));
const hex = channels => '#' + channels.map(v => Math.round(v).toString(16).padStart(2,'0')).join('').toUpperCase();
const lighter = (color, amount) => hex(rgb(color).map(v => v + (255-v)*amount));
const darker = (color, amount) => hex(rgb(color).map(v => v*(1-amount)));

const variants = [
  ['A', 'Neutral gray', '#292929', .49],
  ['B', 'Cool gray', '#303B44', .47],
  ['C', 'Ink blue', '#173754', .46],
  ['D', 'Slate blue', '#36566B', .43],
  ['E', 'Muted teal', '#24585C', .46],
  ['F', 'Indigo', '#383B6A', .46],
  ['G', 'Warm stone', '#493E35', .48],
  ['H', 'Smoky plum', '#594258', .46],
].map(([id,name,body,lightness]) => ({id,name,body,pixels:lighter(body,lightness),lightness,slug:`${id.toLowerCase()}-${name.toLowerCase().replaceAll(' ','-')}`}));

function highlight(color, body) {
  const original=rgb(color);
  return hex(rgb(body).map((v,i) => v+(255-v)*(original[i]-27)/228));
}

function variantSvg(v) {
  let svg = source
    .replace('<title>QRMe · Soft blue QR and near-black person</title>', `<title>QRMe · ${v.id} · ${v.name} paired palette</title>`)
    .replace('inkscape:label="02 · Soft blue QR"', `inkscape:label="02 · Light ${v.name.toLowerCase()} QR"`)
    .replace('inkscape:label="03 · Near-black person"', `inkscape:label="03 · Dark ${v.name.toLowerCase()} person"`)
    .replace('fill="#1B1B1B" filter="url(#person-shadow)"', `fill="${v.body}" filter="url(#person-shadow)"`);
  for (const id of ['head-satin','body-satin']) {
    const re = new RegExp(`(<radialGradient id="${id}"[^>]*>)([\\s\\S]*?)(</radialGradient>)`);
    svg = svg.replace(re, (_,start,stops,end)=>start+stops.replace(/stop-color="(#[A-Fa-f0-9]{6})"/g,(_m,color)=>`stop-color="${highlight(color,v.body)}"`)+end);
  }
  svg = svg.replace(/(<linearGradient id="qr-blue"[^>]*>)[\s\S]*?(<\/linearGradient>)/,
    `$1\n      <stop stop-color="${v.pixels}"/><stop offset=".6" stop-color="${darker(v.pixels,.025)}"/><stop offset="1" stop-color="${darker(v.pixels,.04)}"/>\n    $2`);
  // Tint relief to the same family, preserving its softness, opacity, and placement.
  for (const id of ['qr-relief','person-shadow']) {
    const re = new RegExp(`(<filter id="${id}"[^>]*>)([\\s\\S]*?)(</filter>)`);
    svg = svg.replace(re,(_,start,content,end)=>start+content.replace(/flood-color="#[A-Fa-f0-9]{6}"/,`flood-color="${v.body}"`)+end);
  }
  return svg;
}

await fs.mkdir(path.join(dir,'svg'),{recursive:true});
await fs.mkdir(path.join(dir,'png'),{recursive:true});
const icons=[];
for (const v of variants) {
  const svg=variantSvg(v);
  await fs.writeFile(path.join(dir,'svg',v.slug+'.svg'),svg);
  const png=await sharp(Buffer.from(svg)).resize(1024,1024).png().toBuffer();
  await fs.writeFile(path.join(dir,'png',v.slug+'.png'),png);
  icons.push(await sharp(png).resize(320,320).png().toBuffer());
}

const elements=[
  '<rect width="1680" height="1130" fill="#F6F7F8"/>',
  '<text x="64" y="72" font-size="38" font-weight="650" fill="#172731">QRMe / Paired palettes</text>',
  '<text x="64" y="112" font-size="23" fill="#64717B">Lighter QR pixels + darker person · Same color family · App-blue base</text>',
];
variants.forEach((v,i)=>{
  const left=64+(i%4)*394, top=148+Math.floor(i/4)*464;
  elements.push(`<rect x="${left}" y="${top}" width="370" height="440" rx="18" fill="#FFFFFF"/>`);
  elements.push(`<text x="${left+24}" y="${top+377}" font-size="24" font-weight="600" fill="#172731">${v.id} · ${v.name}</text>`);
  [[v.pixels,'QR',24],[v.body,'Person',185]].forEach(([color,label,offset])=>{
    elements.push(`<rect x="${left+offset}" y="${top+397}" width="16" height="16" rx="4" fill="${color}" stroke="#9BA4AC" stroke-opacity=".25"/>`);
    elements.push(`<text x="${left+offset+24}" y="${top+410}" font-size="17" fill="#65737D">${label} ${color}</text>`);
  });
});
const labels=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1680" height="1130"><g font-family="Helvetica Neue, Arial, sans-serif">${elements.join('')}</g></svg>`);
await sharp(labels).composite(icons.map((input,i)=>({input,left:89+(i%4)*394,top:168+Math.floor(i/4)*464}))).png().toFile(path.join(dir,'comparison.png'));
await fs.writeFile(path.join(dir,'variants.json'),JSON.stringify(variants,null,2)+'\n');
await fs.writeFile(path.join(dir,'README.md'),`# QRMe paired color palettes\n\nEight new palettes, each with lighter QR pixels and a darker person in the same color family. The QR base color is made by mixing the person color with white. All geometry, the app-blue background, layer order, and lighting placement are preserved. Person highlights and subtle shadows are tinted to their palette.\n\nEach SVG retains three editable layers. Full-size transparent previews are in \`png/\`; \`comparison.png\` shows all eight. Earlier variants and Composer files are unchanged.\n\n| Palette | QR pixels | Person | Layered SVG |\n| --- | --- | --- | --- |\n${variants.map(v=>`| ${v.id} · ${v.name} | ${v.pixels} | ${v.body} | [Open SVG](svg/${v.slug}.svg) |`).join('\n')}\n`);
console.log(JSON.stringify(variants,null,2));
