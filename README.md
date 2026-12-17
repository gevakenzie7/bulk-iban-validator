# Fastest Bulk IBAN Checksum Validator in Node

Entry for the make.fun bounty
[Fastest Bulk IBAN Checksum Validator in Node](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
($2 pool, top 3). Free entry. Competition page:
https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9

![make.fun](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)
![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/gevakenzie7/bulk-iban-validator/rank.svg)
![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/gevakenzie7/bulk-iban-validator/reward.svg)

`main.ts` (Node 22, standard library only) reads the single
`/input/<id>.in` file of IBAN lines and writes one
`<CC> VALID` / `<CC> INVALID` line per input line to
`/output/<id>.out`, following the kit semantics exactly: spaces
removed, case folded, cleaned length 15–34, pattern
`^[A-Z]{2}\d{2}[A-Z0-9]+$`, and ISO 13616 mod-97 of the rearranged
value equal to 1. Lines without two leading letters print `XX`.

## Algorithm

One pass over the input bytes with a 256-entry table mapping each
byte to its checksum value (digit 0–9, letter 10–35, lowercase folded
up) and its decimal multiplier (×10 for digits, ×100 for letters).
The first four cleaned characters are held aside; the suffix
accumulates into a running number reduced mod 97 only when it nears
the exact-integer limit, so the modulo runs a handful of times per
line instead of per character. The rearranged value is
`suffix × 10^6 + first-four`, and `10^6 mod 97 = 27`. Once a line is
certainly invalid and its country code is decided, the rest of the
line is skipped with a native newline search. Output goes into a
preallocated buffer.

## Local checks

All three public examples (including the ~95,000-line practice test)
reproduce byte-exactly. The validator was also fuzzed against an
independent string+BigInt reference on 60,000 mixed lines (valid,
one-error, lowercase, random spaces, empty, junk, over/under-length)
with zero mismatches, and this variant won measured races against
per-character modulo, BigInt, and reference-style chunked reduction.
