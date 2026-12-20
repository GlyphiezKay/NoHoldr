import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import test from "node:test";
import { splitFile, joinParts } from "../src/lib/file-parts.ts";
import { subtitleOperation } from "../src/lib/subtitle-operation.ts";
import { officeInputMode } from "../src/lib/office-pdf.ts";
import { detectFileType } from "../src/lib/file-detector.ts";

const urlFor = source => "data:text/javascript," + encodeURIComponent(source);
const readTS = file => stripTypeScriptTypes(readFileSync(new URL("../src/lib/" + file, import.meta.url), "utf8"));
const csv = urlFor(readTS("csv-utils.ts"));
const { textOperations } = await import(urlFor(readTS("text-operations.ts").replace('"./csv-utils"', JSON.stringify(csv))));
const cases = [
  ["word-frequency", "Biru hijau biru", 0, "word,count\nbiru,2\nhijau,1"],
  ["unique-lines", "A\r\n a \r\nB", 1, "A\nB"],
  ["slug-generator", "Crème brûlée\n東京", 0, "creme-brulee\n東京"],
  ["number-base", "-ffffffffffffffff", 3, "-18446744073709551615"],
  ["url-inspector", "https://example.test/?x=1&x=2", 0, '"fragment": ""'],
  ["markdown-table", 'A,B\n"x|y","line\nbreak"', 0, "| x\\|y | line<br>break |"],
  ["utf8-hex", "🌏", 0, "f0 9f 8c 8f"],
  ["unicode-points", "U+0041 U+1F30F", 1, "A🌏"],
  ["json-lines", '[1,null,["x"]]', 0, '1\nnull\n["x"]'],
];
for (const [slug, input, mode, expected] of cases) {
  test(slug + " generates the expected content", () => {
    assert.ok(textOperations.find(op => op.slug === slug).run(input, mode).includes(expected));
  });
}
test("all interchange tools reject malformed input and preserve round-trips", () => {
  const run = (slug, text, mode = 0) => textOperations.find(op => op.slug === slug).run(text, mode);
  assert.equal(run("utf8-hex", run("utf8-hex", "déjà 🌏"), 1), "déjà 🌏");
  assert.equal(run("unicode-points", run("unicode-points", "déjà 🌏"), 1), "déjà 🌏");
  assert.deepEqual(JSON.parse(run("json-lines", "null\n[2]\nfalse", 1)), [null,[2],false]);
  assert.deepEqual(JSON.parse(run("url-inspector", "https://site.test/?tag=a&tag=b")).query, [["tag","a"],["tag","b"]]);
  for (const [slug, sample, mode] of [["utf8-hex","ff",1],["number-base","2",1],["unicode-points","U+D800",1],["json-lines","{}\nbad",1],["markdown-table","a,b\n1",0]]) {
    assert.throws(() => run(slug, sample, mode));
  }
});
test("subtitles round-trip multiline cues and reject reversed times", () => {
  const srt = "1\n00:00:01,000 --> 00:00:02,500\nHello\nDunia\n";
  assert.equal(subtitleOperation.run(subtitleOperation.run(srt, 0), 1), srt);
  assert.throws(() => subtitleOperation.run(srt.replace("02,500","00,500"), 0), /End time/);
  assert.throws(() => subtitleOperation.run("WEBVTT\n\nNOTE hidden", 1), /plain cues/);
});
test("binary parts reassemble byte for byte and reject incomplete or mixed sets", async () => {
  const original = new File([Uint8Array.of(0,128,255,14,42)], "photo.backup");
  const parts = splitFile(original, 2).map(p => new File([p.blob], p.name));
  const result = joinParts(parts.toReversed());
  assert.equal(result.name, original.name);
  assert.deepEqual(await result.blob.bytes(), await original.bytes());
  assert.throws(() => joinParts(parts.slice(1)));
  assert.throws(() => joinParts([parts[0], parts[0], parts[2]]));
  assert.throws(() => splitFile(original, 0));
});
test("Smart Convert routes every supported Office extension to the right engine", () => {
  for (const [ext, mode] of [["doc","word"],["odt","word"],["rtf","word"],["xlsx","excel"],["ods","excel"],["pptx","powerpoint"],["odp","powerpoint"],["htm","html"]]) {
    assert.equal(detectFileType(new File([], "report." + ext)).category, "document");
    assert.equal(officeInputMode(ext), mode);
  }
  assert.equal(detectFileType(new File([], "report.csv", {type:"application/vnd.ms-excel"})).category, "data");
});
