// Fastest Bulk IBAN Checksum Validator in Node (make.fun, $2/3).
// One pass over the input bytes. A 256-entry table maps each byte to
// its checksum value (digit 0-9, letter 10-35 with a-z folded up),
// -1 for a space, -2 for a newline, -3 for anything else. The first
// four cleaned characters are held aside; the rest accumulate into a
// running number that is reduced mod 97 only when it nears the exact
// integer limit, so the modulo runs a handful of times per line.
// Rearranged value = suffix * 10^6 + first-four (two letters are two
// digits each), and 10^6 mod 97 = 27. Once a line is certainly
// invalid and its CC is known, the rest is skipped with a native
// newline search. Output is written into a preallocated buffer.
// The 90071992547409 threshold keeps acc*100+v below 2^53, exact.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";

const table = new Int8Array(256).fill(-3);
const mult = new Int8Array(256).fill(10);
for (let c = 48; c <= 57; c++) table[c] = c - 48;
for (let c = 65; c <= 90; c++) { table[c] = c - 55; mult[c] = 100; }
for (let c = 97; c <= 122; c++) { table[c] = c - 87; mult[c] = 100; }
table[32] = -1;
table[10] = -2;

const name = readdirSync("/input").find((f) => f.endsWith(".in"));
const buf = readFileSync("/input/" + name);
const len = buf.length;
let out = Buffer.allocUnsafe(Math.max(len, 1048576));
let o = 0;
let i = 0;

while (i < len) {
  if (o + 11 > out.length) {
    const bigger = Buffer.allocUnsafe(out.length * 2);
    out.copy(bigger);
    out = bigger;
  }
  // Phase 1: first four cleaned characters (letter letter digit digit).
  let n = 0;
  let c0 = 88;
  let c1 = 88;
  let head = 0;
  let bad = 0;
  while (n < 4) {
    if (i >= len) { bad = 1; break; }
    const b = buf[i++];
    const v = table[b];
    if (v === -1) continue;
    if (v === -2) { bad = 2; break; }
    if (n < 2) {
      if (v < 10) { bad = 1; break; }
      if (n === 0) c0 = b & ~32; else c1 = b & ~32;
      head = head * 100 + v;
    } else {
      if (v < 0 || v > 9) { bad = 1; break; }
      head = head * 10 + v;
    }
    n++;
  }
  let valid = 0;
  if (bad === 0) {
    // Phase 2: suffix characters accumulate the checksum.
    let acc = 0;
    let count = 4;
    for (;;) {
      if (i >= len) break;
      const byte = buf[i++];
      const v = table[byte];
      if (v >= 0) {
        acc = acc * mult[byte] + v;
        if (acc > 90071992547409) acc %= 97;
        if (++count > 34) { bad = 1; break; }
      } else if (v === -1) {
        continue;
      } else if (v === -2) {
        break;
      } else {
        bad = 1;
        break;
      }
    }
    if (bad === 0 && count >= 15 && (acc % 97 * 27 + head) % 97 === 1) valid = 1;
  }
  if (bad === 1) {
    // Skip the remainder of this line natively; CC already decided.
    // If fewer than two leading letters were seen, c0/c1 stay XX only
    // when the second letter never arrived; a lone first letter with a
    // bad second character must also print XX.
    if (n < 2) { c0 = 88; c1 = 88; }
    const nl = buf.indexOf(10, i);
    i = nl === -1 ? len : nl + 1;
  } else if (bad === 2 && n < 2) {
    c0 = 88;
    c1 = 88;
  }
  out[o++] = c0;
  out[o++] = c1;
  if (valid) {
    out[o++] = 32; out[o++] = 86; out[o++] = 65; out[o++] = 76;
    out[o++] = 73; out[o++] = 68; out[o++] = 10;
  } else {
    out[o++] = 32; out[o++] = 73; out[o++] = 78; out[o++] = 86;
    out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
    out[o++] = 10;
  }
}

writeFileSync("/output/" + name.slice(0, -3) + ".out", out.subarray(0, o));
