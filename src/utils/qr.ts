// A small QR code maker for short texts such as «tel:+996…» (up to 26 bytes):
// version 2 (25×25), error correction M, byte mode, mask 0. No outside library or service.

const SIZE = 25;
const DATA = 28; // data codewords of version 2-M
const ECC = 16;

const mul = (a: number, b: number) => {
  let r = 0;
  for (let i = 7; i >= 0; i--) {
    r = (r << 1) ^ ((r >>> 7) * 0x11d);
    r ^= ((b >>> i) & 1) * a;
  }
  return r;
};

/** Reed–Solomon error correction bytes */
function correction(data: number[]): number[] {
  const gen = new Array<number>(ECC).fill(0);
  gen[ECC - 1] = 1;
  let root = 1;
  for (let i = 0; i < ECC; i++) {
    for (let j = 0; j < ECC; j++) {
      gen[j] = mul(gen[j], root);
      if (j + 1 < ECC) gen[j] ^= gen[j + 1];
    }
    root = mul(root, 2);
  }
  const rest = new Array<number>(ECC).fill(0);
  for (const byte of data) {
    const f = byte ^ rest.shift()!;
    rest.push(0);
    gen.forEach((g, i) => { rest[i] ^= mul(g, f); });
  }
  return rest;
}

/** Rows of dark/light squares, or null when the text is too long */
export function qrMatrix(text: string): boolean[][] | null {
  const bytes = [...new TextEncoder().encode(text)];
  if (bytes.length > DATA - 2) return null;

  const bits: number[] = [];
  const push = (value: number, length: number) => { for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1); };
  push(4, 4); // byte mode
  push(bytes.length, 8);
  bytes.forEach((b) => push(b, 8));
  push(0, Math.min(4, DATA * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let pad = 0xec; data.length < DATA; pad ^= 0xec ^ 0x11) data.push(pad);
  const stream = [...data, ...correction(data)];

  const dark = Array.from({ length: SIZE }, () => new Array<boolean>(SIZE).fill(false));
  const fixed = Array.from({ length: SIZE }, () => new Array<boolean>(SIZE).fill(false));
  const set = (x: number, y: number, on: boolean) => {
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
    dark[y][x] = on;
    fixed[y][x] = true;
  };
  // timing lines, three corner squares, one small square
  for (let i = 0; i < SIZE; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [SIZE - 4, 3], [3, SIZE - 4]]) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.max(Math.abs(dx), Math.abs(dy));
      set(cx + dx, cy + dy, d !== 2 && d !== 4);
    }
  }
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(18 + dx, 18 + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  // format information: level M, mask 0
  const format = 0x5412;
  const bit = (i: number) => ((format >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) set(8, i, bit(i));
  set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) set(SIZE - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) set(8, SIZE - 15 + i, bit(i));
  set(8, SIZE - 8, true);

  // data squares: pairs of columns from the right, snaking up and down, then the mask
  let n = 0;
  for (let right = SIZE - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let v = 0; v < SIZE; v++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? SIZE - 1 - v : v;
        if (fixed[y][x]) continue;
        let on = n < stream.length * 8 && ((stream[n >>> 3] >>> (7 - (n & 7))) & 1) === 1;
        n++;
        if ((x + y) % 2 === 0) on = !on;
        dark[y][x] = on;
      }
    }
  }
  return dark;
}

/** The squares as one SVG path (with a 4-square white margin the viewBox is 33×33) */
export function qrPath(matrix: boolean[][]): string {
  return matrix.flatMap((row, y) => row.map((on, x) => (on ? `M${x + 4} ${y + 4}h1v1h-1z` : ''))).join('');
}
