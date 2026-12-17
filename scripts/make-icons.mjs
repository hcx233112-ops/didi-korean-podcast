// Generates home-screen icons matching hi / he pixel style: clay "hp" on warm cream.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BG = [0xf9, 0xf9, 0xf7];
const FG = [0xcb, 0x7c, 0x5e];
const GLYPH = [
  '#      ',
  '#      ',
  '### ###',
  '# # # #',
  '# # ###',
  '# # #  ',
  '    #  '
];
const CELL = 0.072;
const ORIGIN_X = (1 - GLYPH[0].length * CELL) / 2;
const ORIGIN_Y = (1 - GLYPH.length * CELL) / 2;
const filled = (px, py) => {
  const c = Math.floor((px - ORIGIN_X) / CELL);
  const r = Math.floor((py - ORIGIN_Y) / CELL);
  return GLYPH[r]?.[c] === '#';
};

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4);
  c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};

function png(size) {
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let a = 0;
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          a += filled((x + (i + 0.5) / 4) / size, (y + (j + 0.5) / 4) / size) ? 1 / 16 : 0;
        }
      }
      const o = y * (size * 3 + 1) + 1 + x * 3;
      for (let i = 0; i < 3; i++) raw[o + i] = Math.round(BG[i] * (1 - a) + FG[i] * a);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

for (const size of [180, 512]) {
  writeFileSync(new URL(`../public/icon-${size}.png`, import.meta.url), png(size));
}
console.log('hp icons written');
