import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const dir = path.dirname(fileURLToPath(import.meta.url));
const scale = 1024 / 1008;
const n = value => Number(value.toFixed(3));
const x = value => n((value - 123) * scale);
const y = value => n((value - 120) * scale);
const length = value => n(value * scale);

// Author in reference-image coordinates, then normalize every vector to 1024².
function normalize(d) {
  return d.replace(/([MLCQHVZ])([^MLCQHVZ]*)/g, (_, command, args) => {
    const values = args.match(/-?\d*\.?\d+/g)?.map(Number) ?? [];
    return command + values.map((v, i) => command === 'H' ? x(v) : command === 'V' ? y(v) : i % 2 ? y(v) : x(v)).join(' ') + ' ';
  }).trim();
}

function roundRect(left, top, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  const k = r * 0.55228475;
  const right = left + width, bottom = top + height;
  return normalize(`M${left+r} ${top} H${right-r} C${right-r+k} ${top} ${right} ${top+r-k} ${right} ${top+r} V${bottom-r} C${right} ${bottom-r+k} ${right-r+k} ${bottom} ${right-r} ${bottom} H${left+r} C${left+r-k} ${bottom} ${left} ${bottom-r+k} ${left} ${bottom-r} V${top+r} C${left} ${top+r-k} ${left+r-k} ${top} ${left+r} ${top} Z`);
}

function roundedPolygon(points, radius = 7) {
  const corners = points.map((p, i) => {
    const previous = points[(i + points.length - 1) % points.length];
    const next = points[(i + 1) % points.length];
    const distanceA = Math.hypot(previous[0]-p[0], previous[1]-p[1]);
    const distanceB = Math.hypot(next[0]-p[0], next[1]-p[1]);
    const r = Math.min(radius, distanceA / 2, distanceB / 2);
    return {
      p,
      before: p.map((v, j) => v + (previous[j]-v) / distanceA * r),
      after: p.map((v, j) => v + (next[j]-v) / distanceB * r),
    };
  });
  let d = `M${corners[0].before.join(' ')}`;
  for (const c of corners) d += ` L${c.before.join(' ')} Q${c.p.join(' ')} ${c.after.join(' ')}`;
  return normalize(d + ' Z');
}

const tile = normalize('M369 120 H885 C1021 120 1131 230 1131 366 V882 C1131 1018 1021 1128 885 1128 H369 C233 1128 123 1018 123 882 V366 C123 230 233 120 369 120 Z');
const person = normalize(`M788 532
 C860 532 918 594 918 674
 C918 729 887 775 842 798
 C875 811 908 836 933 863
 C958 892 974 933 983 975
 C992 1016 994 1067 991 1136
 H560
 C555 1080 558 1035 565 994
 C572 950 586 908 610 881
 C639 841 680 817 722 798
 C678 774 649 728 649 674
 C649 596 713 532 788 532 Z`);

const qr = [];
function shape(id, d) { qr.push(`<path id="${id}" d="${d}"/>`); }
function finder(id, left, top, width, height, holeTop, holeHeight, centerTop, centerHeight) {
  qr.push(`<g id="${id}"><path id="${id}-frame" fill-rule="evenodd" d="${roundRect(left,top,width,height,35)} ${roundRect(left+45,holeTop,163,holeHeight,18)}"/><path id="${id}-center" d="${roundRect(left+73,centerTop,105,centerHeight,20)}"/></g>`);
}
finder('finder-top-left',258,255,253,258,300,170,329,111);
finder('finder-top-right',743,255,252,258,300,170,329,111);
finder('finder-bottom-left',258,772,253,253,815,166,842,109);

shape('qr-top-connected', roundedPolygon([[535,256],[582,256],[582,300],[640,300],[640,370],[719,370],[719,482],[673,482],[673,438],[618,438],[618,401],[575,401],[575,356],[535,356]]));
shape('qr-top-corner', roundedPolygon([[639,256],[719,256],[719,335],[673,335],[673,300],[639,300]]));
shape('qr-middle-connected', roundedPolygon([[535,410],[582,410],[582,460],[643,460],[643,508],[719,508],[719,555],[647,555],[647,615],[616,615],[616,574],[575,574],[575,506],[535,506]]));

// One clean connected region with the two small open counters seen in the reference.
shape('qr-left-connected', normalize(`M267 538 H301 Q309 538 309 546 V574 Q309 582 317 582
 H394 Q402 582 402 590 V622 Q402 629 409 629 H443 Q450 629 450 622
 V590 Q450 583 443 583 H409 Q401 583 401 575 V546 Q401 538 409 538
 H531 Q539 538 539 546 V588 Q539 596 547 596 H582 Q590 596 590 604
 V647 Q590 655 598 655 H626 Q634 655 634 663 V774 Q634 782 642 782
 H665 Q673 782 673 790 V806 Q673 814 665 814 H602 Q594 814 594 806
 V727 Q594 719 586 719 H538 Q530 719 530 727 V738 Q530 746 522 746
 H411 Q403 746 403 738 V660 Q403 653 396 653 H349 Q342 653 342 660
 V677 Q342 685 334 685 H317 Q309 685 309 677 V658 Q309 650 301 650
 H267 Q259 650 259 642 V546 Q259 538 267 538 Z`) + ' ' + roundRect(495,638,54,49,6));
qr[qr.length-1] = qr[qr.length-1].replace('<path ', '<path fill-rule="evenodd" ');
shape('qr-left-single', roundRect(259,685,50,61,8));
shape('qr-middle-single', roundRect(346,687,45,46,7));
shape('qr-lower-connected', roundedPolygon([[535,762],[575,762],[575,838],[616,838],[616,886],[535,886]],8));
shape('qr-lower-single', roundRect(535,926,42,76,8));
shape('qr-right-upper', roundedPolygon([[878,538],[995,538],[995,626],[929,626],[929,582],[878,582]],8));
shape('qr-right-middle', roundedPolygon([[929,654],[995,654],[995,756],[957,756],[957,700],[929,700]],8));
shape('qr-right-lower', roundedPolygon([[901,755],[952,755],[952,790],[995,790],[995,865],[938,865],[938,814],[901,814]],8));

const defs = `<defs>
    <path id="icon-shape" d="${tile}"/>
    <path id="person-shape" d="${person}"/>
    <clipPath id="icon-clip"><use href="#icon-shape"/></clipPath>
    <linearGradient id="base-blue" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#A8EDFE"/><stop offset=".34" stop-color="#9BF0FD"/>
      <stop offset=".7" stop-color="#98F0FD"/><stop offset="1" stop-color="#8EEBFC"/>
    </linearGradient>
    <radialGradient id="base-light" cx=".4" cy=".38" r=".8">
      <stop stop-color="#8AF4FC" stop-opacity=".6"/><stop offset="1" stop-color="#8AF4FC" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="qr-blue" x1="0" y1="0" x2=".75" y2="1">
      <stop stop-color="#397F9F"/><stop offset=".6" stop-color="#357D9F"/><stop offset="1" stop-color="#347C9D"/>
    </linearGradient>
    <radialGradient id="head-satin" gradientUnits="userSpaceOnUse" cx="${x(725)}" cy="${y(568)}" r="${length(185)}">
      <stop stop-color="#888384" stop-opacity=".42"/><stop offset=".45" stop-color="#686565" stop-opacity=".2"/><stop offset="1" stop-color="#5B5959" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="body-satin" gradientUnits="userSpaceOnUse" cx="${x(668)}" cy="${y(845)}" r="${length(300)}">
      <stop stop-color="#858181" stop-opacity=".26"/><stop offset=".5" stop-color="#646161" stop-opacity=".12"/><stop offset="1" stop-color="#555353" stop-opacity="0"/>
    </radialGradient>
    <filter id="glass-rim" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="5" result="soft"/>
      <feComposite in="SourceAlpha" in2="soft" operator="out" result="thin-edge"/>
      <feComponentTransfer in="thin-edge" result="edge"><feFuncA type="linear" slope="3"/></feComponentTransfer>
      <feFlood flood-color="#00B9F2" flood-opacity=".9"/>
      <feComposite in2="edge" operator="in" result="rim"/>
      <feOffset in="soft" dx="6" dy="8" result="shifted"/>
      <feComposite in="SourceAlpha" in2="shifted" operator="out" result="upper-edge"/>
      <feFlood flood-color="#F0FFFF" flood-opacity=".65"/>
      <feComposite in2="upper-edge" operator="in" result="light"/>
      <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="light"/><feMergeNode in="rim"/></feMerge>
    </filter>
    <filter id="qr-relief" x="-.05" y="-.05" width="1.1" height="1.1" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="blur"/>
      <feOffset in="blur" dy="2.2" result="offset"/>
      <feFlood flood-color="#105C78" flood-opacity=".35"/>
      <feComposite in2="offset" operator="in" result="shadow"/>
      <feMerge><feMergeNode in="shadow"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="person-shadow" x="-.1" y="-.1" width="1.2" height="1.2" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="4.5" result="blur"/>
      <feOffset in="blur" dy="4" result="offset"/>
      <feFlood flood-color="#164657" flood-opacity=".3"/>
      <feComposite in2="offset" operator="in" result="shadow"/>
      <feMerge><feMergeNode in="shadow"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>`;

const layer = (id, label, content, attributes='') => `  <g id="${id}" inkscape:groupmode="layer" inkscape:label="${label}"${attributes}>\n${content}\n  </g>`;
const baseLayer = layer('01-background', '01 · App blue background', '    <g filter="url(#glass-rim)"><use href="#icon-shape" fill="url(#base-blue)"/><use href="#icon-shape" fill="url(#base-light)"/></g>');
const qrGeometry = qr.map(s=>'      '+s).join('\n');
const qrLayer = layer('02-qr', '02 · Soft blue QR', `    <g fill="url(#qr-blue)" filter="url(#qr-relief)">\n${qrGeometry}\n    </g>`);
const personLayer = layer('03-person', '03 · Near-black person', `    <g clip-path="url(#icon-clip)">\n      <use href="#person-shape" fill="#1B1B1B" filter="url(#person-shadow)"/>\n      <use href="#person-shape" fill="url(#head-satin)"/>\n      <use href="#person-shape" fill="url(#body-satin)"/>\n    </g>`);

function document(title, content, definitions=defs) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="1024" height="1024" viewBox="0 0 1024 1024">\n  <title>${title}</title>\n  <desc>QRMe connected-grid logo, traced as editable vector shapes from the selected soft-blue/near-black concept. Background, QR, and person are independent layers. No embedded raster artwork.</desc>\n${definitions}\n${content}\n</svg>\n`;
}

const main = document('QRMe · Soft blue QR and near-black person', [baseLayer,qrLayer,personLayer].join('\n'));
await fs.writeFile(path.join(dir,'qrme-soft-blue-near-black.svg'),main);
const raster = await sharp(Buffer.from(main), {density:72}).resize(1024,1024).png().toBuffer();
await fs.writeFile(path.join(dir,'qrme-soft-blue-near-black.png'),raster);
const previewIcon = await sharp(raster).resize(724,724).png().toBuffer();
await sharp({create:{width:900,height:900,channels:3,background:'#F7F7F7'}})
  .composite([{input:previewIcon,left:88,top:88}]).png().toFile(path.join(dir,'preview.png'));

// Full-canvas flat exports keep alignment and make later native material work easy.
const flatDefs = `<defs><path id="icon-shape" d="${tile}"/><path id="person-shape" d="${person}"/><clipPath id="icon-clip"><use href="#icon-shape"/></clipPath></defs>`;
const flatLayers = [
  layer('01-background','01 · App blue background','    <use href="#icon-shape" fill="#A8EDFE"/>'),
  layer('02-qr','02 · Soft blue QR',qrGeometry,' fill="#397F9F"'),
  layer('03-person','03 · Near-black person','    <use href="#person-shape" fill="#1B1B1B"/>',' clip-path="url(#icon-clip)"'),
];
await fs.mkdir(path.join(dir,'flat-layers'),{recursive:true});
for(let i=0;i<flatLayers.length;i++){
  const name=['01-background','02-qr','03-person'][i];
  await fs.writeFile(path.join(dir,'flat-layers',`${name}.svg`),document(`QRMe · ${name}`,flatLayers[i],flatDefs));
}
await fs.writeFile(path.join(dir,'qrme-soft-blue-near-black-flat.svg'),document('QRMe · Flat editable layers',flatLayers.join('\n'),flatDefs));
console.log('Created layered SVG, preview, and flat vector layers.');
