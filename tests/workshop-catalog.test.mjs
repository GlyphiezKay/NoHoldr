import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { aiWorkflows } from "../src/lib/ai-workflows.ts";

const hook = registerHooks({
  resolve(specifier, context, next) {
    if (
      context.parentURL?.endsWith("/data-workshops.ts") &&
      ["./csv-utils", "./text-number-workshops"].includes(specifier)
    ) {
      return next(specifier + ".ts", context);
    }
    return next(specifier, context);
  },
});
const { workshops } = await import("../src/lib/data-workshops.ts");
hook.deregister();

// Each expected fragment exercises the operation on a small, known input.
const cases = [
  ["transpose-table", "a,b\n1,2", "a,1\r\nb,2"],
  ["html-table", "A\n<x>", "<td>&lt;x&gt;</td>"],
  ["column-profile", "A\n4\n4", "A,0,1,2"],
  ["duplicate-records", "A\nx\nx", "2,x"],
  ["sort-records", "City\nitem10\nitem2", "item2\r\nitem10"],
  ["tsv-export", "x,y\na,b", "x\ty\r\na\tb"],
  ["choose-columns", "A,B\n1,2", "B,A\r\n2,1", "B,A"],
  ["category-count", "City\nSolo\nSolo", "Solo,2"],
  ["group-totals", "City,Items\nSolo,4\nSolo,3", "Solo,7"],
  ["filter-records", "City,A\nSolo,1\nA,2", "City,A\r\nSolo,1"],
  ["fill-empty-cells", "a,b\n1,", "1,Unknown"],
  ["pointer-lookup", '{"a/b":{"~foo":7}}', "7", "/a~1b/~0foo"],
  ["leaf-paths", '{"x":[2]}', '"/x/0"'],
  ["merge-patch", '{"document":{"x":1},"patch":{"x":null}}', "{}"],
  ["sample-schema", '[0,"a"]', '"anyOf"'],
  ["rename-json-key", '{"a":[{"name":"Soil"}]}', '"heading": "Soil"'],
  ["key-inventory", '{"a":[{"a":0}]}', '"a": 2'],
  ["join-arrays", '{"left":[{"id":1}],"right":[{"id":1,"x":"ready"}]}', '"x": "ready"'],
  ["structural-diff", '{"before":{"x":2},"after":{"x":3}}', '"change": "changed"'],
  ["invert-mapping", '{"a":"x","b":"x"}', '["a","b"]'],
  ["json-string-literal", 'a\n"b"', '"a\\n\\"b\\""'],
  ["json-outline", '{"a":[]}', '"children": 0'],
  ["natural-sort", "Item 12\nItem 2", "Item 2\nItem 12"],
  ["compare-lists", "A\nB\n\nB\nC", '"onlyFirst":["A"]'],
  ["wrap-paragraphs", "abc de", "abc\nde", "3"],
  ["line-numbers", "A\nB", "4. A\n5. B", "4"],
  ["unicode-normalize", "e\u0301", "é"],
  ["plain-punctuation", "“Hi…”", '"Hi..."'],
  ["markdown-contents", "# Hello\n~~~\n# code\n~~~\n## Sub", "- Hello\n  - Sub"],
  ["task-progress", "- [x] Done\n- [ ] Open", '"completed": 1'],
  ["keyword-concordance", "Plant\nSeeds", "2\tSeeds"],
  ["unwrap-lines", "hello\nthere\n\nagain", "hello there\n\nagain"],
  ["template-merge", '{"template":"{{a}}!","records":[{"a":0},{"a":1}]}', "0!\n\n1!"],
  ["number-summary", "2,4,6", '"median": 4'],
  ["percent-change", "0,10,12", '"percent": 20'],
  ["weighted-average", "2,1\n4,3", '"weightedMean": 3.5'],
  ["moving-average", "1,2,3,4", "[2,3]"],
  ["linear-trend", "0,3\n1,5", '"slope": 2'],
  ["minmax-scale", "2,3,4", "[0,0.5,1]"],
  ["running-total", "2,-3,4", "[2,-1,3]"],
  ["numeric-histogram", "1,2,3,4", '"count": 2', "2"],
  ["proportions", "1,3", '"percent": 75'],
  ["add-durations", "00:59:50\n00:00:15", '"duration": "01:00:05"'],
  ["aspect-fit", "800,400", '"height": 50', "100,100"],
];
for (const [slug, input, expected, parameter] of cases) {
  test(slug, () => {
    const op = workshops.find((t) => t.slug === slug);
    const actual = op.run(input, 0, parameter);
    const compact = op.extensions[0] === "json" ? JSON.stringify(JSON.parse(actual)) : actual;
    assert.ok(actual.includes(expected) || compact.includes(expected), actual);
  });
}
test("every new tool has a distinct route, example, and output contract", () => {
  assert.deepEqual(new Set(cases.map((c) => c[0])), new Set(workshops.map((op) => op.slug)));
  assert.equal(workshops.length, 44);
  assert.equal(aiWorkflows.length, 55);
  assert.equal(new Set(aiWorkflows.map((op) => op.slug)).size, 55);
  for (const op of aiWorkflows) {
    assert.ok(op.example && op.columns.length >= 2);
    assert.equal(new Set(op.columns).size, op.columns.length);
  }
  for (const op of workshops) assert.ok(op.run(op.sample, 0).length);
});
test("invalid data is reported before export", () => {
  for (const [slug, input, opt] of [
    ["choose-columns", "A\n1", "Missing"],
    ["weighted-average", "2,-1"],
    ["pointer-lookup", "[]", "/length"],
    ["rename-json-key", '{"name":"a","heading":"b"}'],
    ["linear-trend", "1,2\n1,3"],
    ["add-durations", "02:99:12"],
  ])
    assert.throws(() => workshops.find((op) => op.slug === slug).run(input, 0, opt));
});
