// Entry program for make.fun bounty "Sorry, I Heard That Wrong"
// (u-kiencx-sorry-i-heard-that-wrong-1858c729).
// Writes a single-line apology (1-140 chars, UTF-8) to /output/entry.txt
// and verifies it with a sha256 read-back.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const ENTRY =
  "Sorry \u2014 I heard 'turn on the lights' as 'burn down the house', and honestly, I was halfway there before I checked with you.";

function fail(msg: string): never {
  console.error(`error: ${msg}`);
  process.exit(1);
}

// Gate: 1-140 characters, single line, not only whitespace.
const chars = [...ENTRY];
if (chars.length < 1 || chars.length > 140) {
  fail(`entry is ${chars.length} characters, must be 1-140`);
}
if (ENTRY.trim().length === 0) fail("entry is only whitespace");
if (ENTRY.includes("\n") || ENTRY.includes("\r")) {
  fail("entry must be a single line");
}
if (ENTRY.charCodeAt(0) === 0xfeff) fail("entry starts with a BOM");

// Fail-fast: reject control characters, and cap the UTF-8 byte length
// (140 chars * 4 bytes max per char) so a long multi-byte entry can
// never slip past the character check.
for (const ch of ENTRY) {
  const code = ch.codePointAt(0)!;
  if (code < 0x20 && ch !== "\t") fail(`entry contains control character U+${code.toString(16).padStart(4, "0")}`);
}
const byteLen = Buffer.byteLength(ENTRY, "utf8");
if (byteLen > 560) fail(`entry is ${byteLen} bytes, over the 560-byte sanity cap`);
const roundTrip = Buffer.from(ENTRY, "utf8").toString("utf8");
if (roundTrip !== ENTRY) fail("entry is not valid UTF-8 (round-trip mismatch)");

// Empty /output CONTENTS only (never remove the mounted /output dir itself).
if (!existsSync("/output")) mkdirSync("/output", { recursive: true });
for (const name of readdirSync("/output")) {
  rmSync(`/output/${name}`, { recursive: true, force: true });
}

writeFileSync("/output/entry.txt", ENTRY, "utf8");

// Read back and verify byte-for-byte, then report a sha256.
const back = readFileSync("/output/entry.txt", "utf8");
if (back !== ENTRY) fail("read-back mismatch: entry.txt differs from the entry");
const digest = createHash("sha256").update(back, "utf8").digest("hex");
console.log(`wrote /output/entry.txt (${chars.length} chars, sha256 ${digest})`);
