import { parseCSV } from "./csv-utils";
import { textNumberWorkshops } from "./text-number-workshops";
import type { TextOperation } from "./text-operations";

export type Workshop = TextOperation & { group: string };
type Transform = (input: string, option: string) => string;
function tool(
  group: string,
  slug: string,
  name: string,
  description: string,
  sample: string,
  ext: string,
  transform: Transform,
  parameter?: { label: string; initial: string },
): Workshop {
  return {
    group,
    slug,
    name,
    description,
    sample,
    modes: ["Run"],
    extensions: [ext],
    parameter,
    run: (input, _mode, option = parameter?.initial ?? "") => transform(input, option),
  };
}
const parameter = (label: string, initial: string) => ({ label, initial });
const sampleCsv = "City,Items,Note\nSolo,2,Early\nBogor,4,\nSolo,3,Late";
const csvGroup = "Spreadsheet operations";
const csv = (
  slug: string,
  name: string,
  description: string,
  ext: string,
  transform: Transform,
  option?: { label: string; initial: string },
) => tool(csvGroup, slug, name, description, sampleCsv, ext, transform, option);

function delimited(rows: string[][], separator = ",") {
  return rows
    .map((row) =>
      row
        .map((cell) =>
          cell === "" || cell.includes(separator) || /["\r\n]/.test(cell)
            ? '"' + cell.replaceAll('"', '""') + '"'
            : cell,
        )
        .join(separator),
    )
    .join("\r\n");
}
function table(input: string) {
  const data = parseCSV(input);
  if (!data.headers.length) throw new Error("Enter a CSV with column headers.");
  return data;
}
function column(headers: string[], name: string) {
  const index = headers.indexOf(name);
  if (index < 0) throw new Error("Unknown column: " + name);
  return index;
}
function numeric(text: string) {
  if (!text.trim() || !Number.isFinite(Number(text)))
    throw new Error("Expected a finite number, received " + JSON.stringify(text) + ".");
  return Number(text);
}
const escapeHtml = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const tables = [
  csv(
    "transpose-table",
    "Transpose Table",
    "Exchange CSV rows and columns, including the header row.",
    "csv",
    (input) => {
      const { headers, rows } = table(input);
      return delimited(headers.map((header, i) => [header, ...rows.map((row) => row[i])]));
    },
  ),
  csv(
    "html-table",
    "HTML Table Export",
    "Generate an HTML table with escaped text and labelled column headers.",
    "html",
    (input) => {
      const { headers, rows } = table(input);
      const head = headers.map((h) => '<th scope="col">' + escapeHtml(h) + "</th>").join("");
      return (
        "<table>\n<thead><tr>" +
        head +
        "</tr></thead>\n<tbody>\n" +
        rows
          .map((row) => "<tr>" + row.map((v) => "<td>" + escapeHtml(v) + "</td>").join("") + "</tr>")
          .join("\n") +
        "\n</tbody>\n</table>"
      );
    },
  ),
  csv(
    "column-profile",
    "Column Profiler",
    "Count empty, distinct and numeric values in each CSV column.",
    "csv",
    (input) => {
      const { headers, rows } = table(input);
      return delimited([
        ["Column", "Empty", "Distinct nonempty", "Numeric"],
        ...headers.map((h, i) => {
          const values = rows.map((r) => r[i]).filter((v) => v.trim() !== "");
          return [
            h,
            String(rows.length - values.length),
            String(new Set(values).size),
            String(values.filter((v) => Number.isFinite(Number(v))).length),
          ];
        }),
      ]);
    },
  ),
  csv(
    "duplicate-records",
    "Duplicate Record Report",
    "List repeated CSV records with their occurrence counts.",
    "csv",
    (input) => {
      const { headers, rows } = table(input);
      const counts = new Map<string, number>();
      for (const row of rows) {
        const key = JSON.stringify(row);
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      return delimited([
        ["Occurrences", ...headers],
        ...Array.from(counts)
          .filter(([, n]) => n > 1)
          .map(([key, n]) => [String(n), ...JSON.parse(key)]),
      ]);
    },
  ),
  csv(
    "sort-records",
    "CSV Record Sorter",
    "Sort complete records by a named column using numeric-aware ordering.",
    "csv",
    (input, key) => {
      const { headers, rows } = table(input),
        i = column(headers, key);
      const compare = new Intl.Collator("en", { numeric: true });
      return delimited([headers, ...rows.sort((a, b) => compare.compare(a[i], b[i]))]);
    },
    parameter("Sort column", "City"),
  ),
  csv(
    "tsv-export",
    "TSV Export",
    "Export CSV records as quoted tab-separated values for spreadsheets.",
    "tsv",
    (input) => {
      const { headers, rows } = table(input);
      return delimited([headers, ...rows], "\t");
    },
  ),
  csv(
    "choose-columns",
    "Column Selector",
    "Keep and reorder named columns in a CSV export.",
    "csv",
    (input, option) => {
      const { headers, rows } = table(input),
        names = parseCSV(option).headers;
      if (!names.length) throw new Error("Choose at least one column.");
      const indices = names.map((n) => column(headers, n));
      return delimited([names, ...rows.map((r) => indices.map((i) => r[i]))]);
    },
    parameter("Column names in CSV order", "Note,City"),
  ),
  csv(
    "category-count",
    "Category Counts",
    "Count records per category in a selected column.",
    "csv",
    (input, key) => {
      const { headers, rows } = table(input),
        i = column(headers, key),
        counts = new Map<string, number>();
      for (const row of rows) counts.set(row[i], (counts.get(row[i]) ?? 0) + 1);
      return delimited([[key, "Count"], ...Array.from(counts, ([value, n]) => [value, String(n)])]);
    },
    parameter("Category column", "City"),
  ),
  csv(
    "group-totals",
    "Grouped Totals",
    "Sum a numeric column separately for every category.",
    "csv",
    (input, option) => {
      const { headers, rows } = table(input),
        names = parseCSV(option).headers;
      if (names.length !== 2) throw new Error("Enter the category and amount columns.");
      const [group, amount] = names.map((n) => column(headers, n)),
        totals = new Map<string, number>();
      for (const row of rows) totals.set(row[group], (totals.get(row[group]) ?? 0) + numeric(row[amount]));
      return delimited([[names[0], "Total " + names[1]], ...Array.from(totals, ([k, n]) => [k, String(n)])]);
    },
    parameter("Category and amount columns", "City,Items"),
  ),
  csv(
    "filter-records",
    "Record Filter",
    "Export only CSV rows matching a column value exactly.",
    "csv",
    (input, option) => {
      const { headers, rows } = table(input),
        pair = option.indexOf("=");
      if (pair < 1) throw new Error("Use column=value.");
      const i = column(headers, option.slice(0, pair));
      return delimited([headers, ...rows.filter((r) => r[i] === option.slice(pair + 1))]);
    },
    parameter("Match column=value", "City=Solo"),
  ),
  csv(
    "fill-empty-cells",
    "Fill Empty Cells",
    "Replace empty CSV cells while keeping existing values and column order.",
    "csv",
    (input, option) => {
      const { headers, rows } = table(input);
      return delimited([headers, ...rows.map((row) => row.map((v) => (v === "" ? option : v)))]);
    },
    parameter("Replacement", "Unknown"),
  ),
];

type Value = null | string | number | boolean | Value[] | { [key: string]: Value };
type Obj = { [key: string]: Value };
const isObject = (v: Value): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);
const pretty = (v: unknown) => JSON.stringify(v, null, 2);
const pointerKey = (s: string) => s.replaceAll("~", "~0").replaceAll("/", "~1");
function visit(value: Value, path: string, fn: (v: Value, path: string) => void, depth = 0) {
  if (depth > 200) throw new Error("Use JSON up to 200 levels deep.");
  fn(value, path);
  if (value && typeof value === "object")
    for (const [k, v] of Object.entries(value)) visit(v, path + "/" + pointerKey(k), fn, depth + 1);
}
function obj(value: Value): Obj {
  if (!isObject(value)) throw new Error("Expected a JSON object.");
  return value;
}
function mergePatch(value: Value, patch: Value): Value {
  if (!isObject(patch)) return patch;
  const entries = new Map(Object.entries(isObject(value) ? value : {}));
  for (const [k, v] of Object.entries(patch)) {
    if (v === null) entries.delete(k);
    else entries.set(k, mergePatch(entries.get(k) ?? null, v));
  }
  return Object.fromEntries(entries);
}
const jsonTool = (
  slug: string,
  name: string,
  description: string,
  sample: string,
  run: (v: Value, o: string) => unknown,
  option?: { label: string; initial: string },
) =>
  tool(
    "Structured JSON",
    slug,
    name,
    description,
    sample,
    "json",
    (input, o) => pretty(run(JSON.parse(input), o)),
    option,
  );
const book = '{"title":"Garden","chapters":[{"name":"Seeds"},{"name":"Soil"}]}';
const jsonTools = [
  jsonTool(
    "pointer-lookup",
    "JSON Pointer Lookup",
    "Read a nested value using an RFC 6901 pointer.",
    book,
    (v, o) => {
      if (o === "") return v;
      if (!o.startsWith("/") || /~(?![01])/.test(o)) throw new Error("Enter a valid JSON pointer.");
      for (const part of o.slice(1).split("/")) {
        const k = part.replaceAll("~1", "/").replaceAll("~0", "~");
        if (Array.isArray(v)) {
          if (!/^(0|[1-9]\d*)$/.test(k) || Number(k) >= v.length) throw new Error("Array index not found.");
          v = v[Number(k)];
        } else if (isObject(v) && Object.hasOwn(v, k)) v = v[k];
        else throw new Error("Pointer not found.");
      }
      return v;
    },
    parameter("Pointer", "/chapters/0/name"),
  ),
  jsonTool(
    "leaf-paths",
    "JSON Leaf Paths",
    "List each leaf and empty container with its escaped JSON pointer.",
    book,
    (v) => {
      const entries: { path: string; value: Value }[] = [];
      visit(v, "", (value, path) => {
        if (!value || typeof value !== "object" || !Object.keys(value).length) entries.push({ path, value });
      });
      return entries;
    },
  ),
  jsonTool(
    "merge-patch",
    "JSON Merge Patch",
    "Apply a JSON Merge Patch. Null removes an object member.",
    '{"document":{"a":1,"b":2},"patch":{"b":null,"c":3}}',
    (v) => {
      const o = obj(v);
      if (!Object.hasOwn(o, "document") || !Object.hasOwn(o, "patch"))
        throw new Error("Supply document and patch.");
      return mergePatch(o.document, o.patch);
    },
  ),
  jsonTool(
    "sample-schema",
    "Sample JSON Schema",
    "Infer a structural JSON Schema from a single sample document.",
    book,
    function schema(v): object {
      if (Array.isArray(v)) {
        const choices = Array.from(new Set(v.map((child) => JSON.stringify(schema(child))))).map((s) =>
          JSON.parse(s),
        );
        return { type: "array", items: choices.length > 1 ? { anyOf: choices } : (choices[0] ?? {}) };
      }
      if (isObject(v))
        return {
          type: "object",
          properties: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, schema(x)])),
        };
      return { type: v === null ? "null" : typeof v };
    },
  ),
  jsonTool(
    "rename-json-key",
    "Nested Key Renamer",
    "Rename a key throughout JSON and detect collisions.",
    book,
    (v, o) => {
      const names: unknown = JSON.parse(o);
      if (!Array.isArray(names) || names.length !== 2 || !names.every((n) => typeof n === "string"))
        throw new Error("Enter two key names in a JSON array.");
      const [before, after] = names;
      function rename(x: Value): Value {
        if (Array.isArray(x)) return x.map(rename);
        if (!isObject(x)) return x;
        if (before !== after && Object.hasOwn(x, before) && Object.hasOwn(x, after))
          throw new Error("The destination key already exists.");
        return Object.fromEntries(Object.entries(x).map(([k, val]) => [k === before ? after : k, rename(val)]));
      }
      return rename(v);
    },
    parameter("Old and new keys", '["name","heading"]'),
  ),
  jsonTool(
    "key-inventory",
    "JSON Key Inventory",
    "Count how often each object key occurs in nested data.",
    book,
    (v) => {
      const counts = new Map<string, number>();
      visit(v, "", (x) => {
        if (isObject(x)) for (const k of Object.keys(x)) counts.set(k, (counts.get(k) ?? 0) + 1);
      });
      return Object.fromEntries(counts);
    },
  ),
  jsonTool(
    "join-arrays",
    "JSON Record Join",
    "Left-join records from two arrays by a shared scalar key.",
    '{"left":[{"id":1,"name":"Ayu"}],"right":[{"id":1,"city":"Solo"}]}',
    (v, k) => {
      const { left, right } = obj(v);
      if (!Array.isArray(left) || !Array.isArray(right)) throw new Error("Supply left and right arrays.");
      function key(x: Value) {
        const r = obj(x);
        if (!Object.hasOwn(r, k) || r[k] === null || typeof r[k] === "object")
          throw new Error("Each record needs a scalar join key.");
        return r[k];
      }
      const index = new Map<Value, Value[]>();
      for (const r of right) {
        const id = key(r);
        const matches = index.get(id) ?? [];
        matches.push(r);
        index.set(id, matches);
      }
      const sizes = new Map(Array.from(index, ([id, items]) => [id, JSON.stringify(items).length]));
      let total = 0;
      return left.map((row) => {
        const id = key(row);
        total += sizes.get(id) ?? 0;
        if (total > 4_000_000) throw new Error("The joined result is too large.");
        return { left: row, matches: index.get(id) ?? [] };
      });
    },
    parameter("Join key", "id"),
  ),
  jsonTool(
    "structural-diff",
    "JSON Structural Diff",
    "Compare two JSON values by path, ignoring object key order.",
    '{"before":{"name":"A","tags":[1]},"after":{"name":"B","tags":[1,2]}}',
    (v) => {
      const o = obj(v);
      if (!Object.hasOwn(o, "before") || !Object.hasOwn(o, "after"))
        throw new Error("Supply before and after values.");
      const changes: object[] = [];
      function diff(a: Value | undefined, b: Value | undefined, path: string) {
        if (a === b) return;
        if (a && b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b)) {
          const left = new Map(Object.entries(a)),
            right = new Map(Object.entries(b));
          for (const key of new Set([...left.keys(), ...right.keys()]))
            diff(left.get(key), right.get(key), path + "/" + pointerKey(key));
        } else
          changes.push({
            path,
            change: a === undefined ? "added" : b === undefined ? "removed" : "changed",
            before: a,
            after: b,
          });
      }
      diff(o.before, o.after, "");
      return changes;
    },
  ),
  jsonTool(
    "invert-mapping",
    "Reverse String Lookup",
    "Invert a string-valued object and retain every original key for duplicate values.",
    '{"Ayu":"Solo","Dewi":"Solo","Bima":"Bogor"}',
    (v) => {
      const buckets = new Map<string, string[]>();
      for (const [k, x] of Object.entries(obj(v))) {
        if (typeof x !== "string") throw new Error("All values must be strings.");
        const list = buckets.get(x) ?? [];
        list.push(k);
        buckets.set(x, list);
      }
      return Object.fromEntries(buckets);
    },
  ),
  tool(
    "Structured JSON",
    "json-string-literal",
    "JSON String Escaper",
    "Encode arbitrary text as one JSON string literal.",
    'Line one\n"Quoted"',
    "json",
    (input) => JSON.stringify(input),
  ),
  jsonTool(
    "json-outline",
    "JSON Structure Outline",
    "List node paths, value types and container sizes without exporting leaf values.",
    book,
    (v) => {
      const rows: object[] = [];
      visit(v, "", (x, path) =>
        rows.push({
          path,
          type: x === null ? "null" : Array.isArray(x) ? "array" : typeof x,
          ...(x && typeof x === "object" ? { children: Object.keys(x).length } : {}),
        }),
      );
      return rows;
    },
  ),
];

export const workshops: Workshop[] = [...tables, ...jsonTools, ...textNumberWorkshops];
