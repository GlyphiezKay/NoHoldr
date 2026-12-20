import type { TextOperation } from "./text-operations";

function workshop(
  group: string,
  slug: string,
  name: string,
  description: string,
  sample: string,
  transform: (input: string, option: string) => string,
  ext = "txt",
  parameter?: { label: string; initial: string },
) {
  return {
    group,
    slug,
    name,
    description,
    sample,
    modes: ["Run"],
    extensions: [ext],
    parameter,
    run: (input: string, _mode: number, option = parameter?.initial ?? "") => transform(input, option),
  } satisfies TextOperation & { group: string };
}
const lines = (s: string) => s.replace(/\r\n?/g, "\n").split("\n");
const option = (label: string, initial: string) => ({ label, initial });
const text = (
  slug: string,
  name: string,
  description: string,
  sample: string,
  fn: (s: string, o: string) => string,
  ext?: string,
  param?: { label: string; initial: string },
) => workshop("Manuscript utilities", slug, name, description, sample, fn, ext, param);
function integer(s: string, min: number, max: number) {
  const n = Number(s);
  if (!s.trim() || !Number.isSafeInteger(n) || n < min || n > max)
    throw new Error("Enter a whole number between " + min + " and " + max + ".");
  return n;
}
const manuscripts = [
  text(
    "natural-sort",
    "Natural Line Sort",
    "Sort mixed letters and numbers so item 2 appears before item 10.",
    "Item 10\nItem 2\nItem 1",
    (s) =>
      lines(s)
        .sort(new Intl.Collator("en", { numeric: true }).compare)
        .join("\n"),
  ),
  text(
    "compare-lists",
    "List Set Comparison",
    "Find common and exclusive lines in two lists separated by a blank line.",
    "Ayu\nRafi\n\nRafi\nNia",
    (s) => {
      const blocks = s
        .trim()
        .replace(/\r\n?/g, "\n")
        .split(/\n[ \t]*\n/);
      if (blocks.length !== 2) throw new Error("Separate the two lists with one blank line.");
      const [a, b] = blocks.map((v) => new Set(lines(v)));
      return JSON.stringify(
        {
          both: [...a].filter((x) => b.has(x)),
          onlyFirst: [...a].filter((x) => !b.has(x)),
          onlySecond: [...b].filter((x) => !a.has(x)),
        },
        null,
        2,
      );
    },
    "json",
  ),
  text(
    "wrap-paragraphs",
    "Paragraph Wrapper",
    "Wrap words to a chosen width while preserving blank paragraph breaks.",
    "A small library serves the entire neighbourhood.",
    (s, o) => {
      const width = integer(o, 1, 1000);
      return s
        .replace(/\r\n?/g, "\n")
        .split(/\n[ \t]*\n/)
        .map((block) => {
          const result: string[] = [];
          let current = "";
          let length = 0;
          for (const word of block.trim().split(/\s+/)) {
            const size = Array.from(word).length;
            if (current && length + 1 + size > width) {
              result.push(current);
              current = "";
              length = 0;
            }
            length += size + (current ? 1 : 0);
            current += (current ? " " : "") + word;
          }
          result.push(current);
          return result.join("\n");
        })
        .join("\n\n");
    },
    "txt",
    option("Maximum characters per line", "24"),
  ),
  text(
    "line-numbers",
    "Line Numberer",
    "Prefix each source line with a sequential number starting at your chosen value.",
    "First line\nSecond line",
    (s, o) => {
      const start = integer(o, 0, 1_000_000);
      return lines(s)
        .map((line, i) => start + i + ". " + line)
        .join("\n");
    },
    "txt",
    option("First line number", "1"),
  ),
  text(
    "unicode-normalize",
    "Unicode Normalizer",
    "Normalize composed or decomposed Unicode characters for consistent comparison.",
    "Cafe\u0301",
    (s, form) => {
      if (!["NFC", "NFD", "NFKC", "NFKD"].includes(form)) throw new Error("Choose NFC, NFD, NFKC or NFKD.");
      return s.normalize(form);
    },
    "txt",
    option("Normalization form", "NFC"),
  ),
  text(
    "plain-punctuation",
    "Plain Punctuation",
    "Replace curly quotes, long dashes, ellipses and nonbreaking spaces with plain punctuation.",
    "“Ready…” — said Ayu.",
    (s) =>
      s
        .replace(/[“”]/g, '"')
        .replace(/[‘’]/g, "'")
        .replace(/[–—]/g, "-")
        .replace(/…/g, "...")
        .replace(/\u00a0/g, " "),
  ),
  text(
    "markdown-contents",
    "Markdown Contents List",
    "Build an indented contents list from ATX headings and skip fenced code.",
    "# Garden\n## Seeds\n## Watering",
    (s) => {
      let fence = "";
      const entries: string[] = [];
      for (const line of lines(s)) {
        const marker = line.match(/^ {0,3}(\x60{3,}|~{3,})(.*)$/);
        if (marker) {
          if (!fence) fence = marker[1];
          else if (marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = "";
          continue;
        }
        const h = line.match(/^ {0,3}(#{1,6})\s+(.+)$/);
        if (h && !fence) entries.push("  ".repeat(h[1].length - 1) + "- " + h[2].replace(/\s+#+\s*$/, "").trim());
      }
      return entries.join("\n");
    },
    "md",
  ),
  text(
    "task-progress",
    "Markdown Task Progress",
    "Count completed and open checklist items and export the remaining tasks.",
    "- [x] Book room\n- [ ] Print signs",
    (s) => {
      const items = lines(s)
        .map((line) => line.match(/^\s*(?:[-*+]|\d+\.)\s+\[([xX ])\]\s+(.*)$/))
        .filter((m) => m !== null);
      const open = items.filter((m) => m[1] === " ").map((m) => m[2]);
      return JSON.stringify(
        { total: items.length, completed: items.length - open.length, remaining: open },
        null,
        2,
      );
    },
    "json",
  ),
  text(
    "keyword-concordance",
    "Keyword Concordance",
    "Find every line containing a literal keyword and report its line number.",
    "We plant seeds.\nAdd water.\nThe seeds sprout.",
    (s, o) => {
      if (!o.trim()) throw new Error("Enter a keyword.");
      const term = o.toLowerCase();
      return lines(s)
        .flatMap((line, i) => (line.toLowerCase().includes(term) ? [i + 1 + "\t" + line] : []))
        .join("\n");
    },
    "txt",
    option("Keyword", "seeds"),
  ),
  text(
    "unwrap-lines",
    "Hard Wrap Remover",
    "Rejoin lines within paragraphs while retaining paragraph breaks.",
    "The library\nopens daily.\n\nBring your card.",
    (s) =>
      s
        .replace(/\r\n?/g, "\n")
        .split(/\n[ \t]*\n/)
        .map((block) =>
          lines(block)
            .map((x) => x.trim())
            .join(" "),
        )
        .join("\n\n"),
  ),
  text(
    "template-merge",
    "Text Template Merge",
    "Render a template for each JSON record using named placeholders.",
    '{"template":"Hello {{name}}!","records":[{"name":"Ayu"},{"name":"Rafi"}]}',
    (s) => {
      const data = JSON.parse(s);
      if (typeof data?.template !== "string" || !Array.isArray(data.records))
        throw new Error("Supply template and records.");
      let budget = 4_000_000 - data.records.length * (data.template.length + 1);
      if (budget < 0) throw new Error("The merged document is too large.");
      return data.records
        .map((r: unknown) =>
          data.template.replace(/\{\{([^{}]+)\}\}/g, (_: string, key: string) => {
            if (!r || typeof r !== "object" || !Object.hasOwn(r, key.trim()))
              throw new Error("Missing field: " + key.trim());
            const v = (r as Record<string, unknown>)[key.trim()];
            if (typeof v === "object" && v !== null)
              throw new Error("Template fields must contain scalar values.");
            const value = String(v ?? "");
            budget -= value.length;
            if (budget < 0) throw new Error("The merged document is too large.");
            return value;
          }),
        )
        .join("\n\n");
    },
  ),
];

function numbers(s: string) {
  if (!s.trim()) throw new Error("Enter numbers.");
  const values = s
    .trim()
    .split(/[\s,]+/)
    .map((v) => (v === "" ? NaN : Number(v)));
  if (values.some((v) => !Number.isFinite(v)))
    throw new Error("Enter finite numbers separated by commas or whitespace.");
  return values;
}
function pairs(s: string) {
  return lines(s.trim()).map((line) => {
    const row = numbers(line);
    if (row.length !== 2) throw new Error("Enter exactly two numbers per line.");
    return row;
  });
}
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const mean = (xs: number[]) => sum(xs) / xs.length;
function report(data: unknown) {
  return JSON.stringify(
    data,
    (_k, v) => {
      if (typeof v === "number" && !Number.isFinite(v)) throw new Error("Calculation exceeds the numeric range.");
      return v;
    },
    2,
  );
}
const math = (
  slug: string,
  name: string,
  description: string,
  sample: string,
  fn: (s: string, o: string) => unknown,
  param?: { label: string; initial: string },
) =>
  workshop(
    "Measurements and statistics",
    slug,
    name,
    description,
    sample,
    (s, o) => report(fn(s, o)),
    "json",
    param,
  );
const calculations = [
  math(
    "number-summary",
    "Descriptive Statistics",
    "Calculate mean, median, range and population standard deviation.",
    "2, 4, 6, 8",
    (s) => {
      const v = numbers(s).sort((a, b) => a - b),
        n = v.length,
        avg = mean(v);
      return {
        count: n,
        min: v[0],
        max: v[n - 1],
        range: v[n - 1] - v[0],
        mean: avg,
        median: (v[Math.floor((n - 1) / 2)] + v[Math.floor(n / 2)]) / 2,
        populationStdDev: Math.sqrt(mean(v.map((x) => (x - avg) ** 2))),
      };
    },
  ),
  math(
    "percent-change",
    "Percentage Change Series",
    "Compare each number with its predecessor. A zero baseline is reported as undefined.",
    "100, 115, 92",
    (s) => {
      const v = numbers(s);
      if (v.length < 2) throw new Error("Enter at least two values.");
      return v
        .slice(1)
        .map((x, i) => ({ from: v[i], to: x, percent: v[i] === 0 ? null : (100 * (x - v[i])) / Math.abs(v[i]) }));
    },
  ),
  math(
    "weighted-average",
    "Weighted Average",
    "Calculate a mean from value and nonnegative weight pairs.",
    "80, 2\n95, 1",
    (s) => {
      const p = pairs(s),
        weights = sum(p.map((row) => row[1]));
      if (weights <= 0 || p.some((r) => r[1] < 0))
        throw new Error("Use nonnegative weights with a positive total.");
      return { totalWeight: weights, weightedMean: sum(p.map(([v, w]) => v * w)) / weights };
    },
  ),
  math(
    "moving-average",
    "Moving Average",
    "Smooth a numeric series with a complete sliding window.",
    "2, 4, 6, 8, 10",
    (s, o) => {
      const v = numbers(s),
        w = integer(o, 1, v.length);
      let total = sum(v.slice(0, w));
      const result = [total / w];
      for (let i = w; i < v.length; i++) {
        total += v[i] - v[i - w];
        result.push(total / w);
      }
      return result;
    },
    option("Window size", "3"),
  ),
  math(
    "linear-trend",
    "Linear Trend Fit",
    "Fit a least-squares line to x,y pairs and report residuals.",
    "1, 3\n2, 5\n3, 7",
    (s) => {
      const p = pairs(s),
        mx = mean(p.map((r) => r[0])),
        my = mean(p.map((r) => r[1]));
      const denominator = sum(p.map(([x]) => (x - mx) ** 2));
      if (!denominator) throw new Error("Enter at least two different x values.");
      const slope = sum(p.map(([x, y]) => (x - mx) * (y - my))) / denominator,
        intercept = my - slope * mx;
      return { slope, intercept, residuals: p.map(([x, y]) => y - (slope * x + intercept)) };
    },
  ),
  math(
    "minmax-scale",
    "Min–Max Scaling",
    "Scale a nonconstant numeric series to the interval from zero to one.",
    "5, 10, 15",
    (s) => {
      const xs = numbers(s),
        min = xs.reduce((a, b) => Math.min(a, b)),
        max = xs.reduce((a, b) => Math.max(a, b));
      if (min === max) throw new Error("All values are equal.");
      return xs.map((x) => (x - min) / (max - min));
    },
  ),
  math(
    "running-total",
    "Running Total",
    "Accumulate a sequence and report its total after each entry.",
    "10, -2, 5",
    (s) => {
      let total = 0;
      return numbers(s).map((x) => (total += x));
    },
  ),
  math(
    "numeric-histogram",
    "Histogram Bins",
    "Count observations in equal-width intervals. The final interval includes its upper end.",
    "1,2,3,4,5,6",
    (s, o) => {
      const xs = numbers(s),
        n = integer(o, 1, 200),
        min = xs.reduce((a, b) => Math.min(a, b)),
        max = xs.reduce((a, b) => Math.max(a, b));
      if (min === max) return [{ from: min, to: max, count: xs.length }];
      const width = (max - min) / n,
        bins = Array.from({ length: n }, (_, i) => ({
          from: min + width * i,
          to: i === n - 1 ? max : min + width * (i + 1),
          count: 0,
        }));
      for (const x of xs) bins[Math.min(n - 1, Math.floor((x - min) / width))].count++;
      return bins;
    },
    option("Number of bins", "3"),
  ),
  math(
    "proportions",
    "Share of Total",
    "Convert nonnegative amounts into percentages of their combined total.",
    "2,3,5",
    (s) => {
      const v = numbers(s),
        total = sum(v);
      if (!total || v.some((x) => x < 0)) throw new Error("Enter nonnegative amounts with a positive total.");
      return v.map((value) => ({ value, percent: (value / total) * 100 }));
    },
  ),
  math(
    "add-durations",
    "Duration Adder",
    "Add durations written as HH:MM:SS, one per line.",
    "00:45:10\n01:20:55",
    (s) => {
      const seconds = sum(
        lines(s.trim()).map((line) => {
          const m = line.trim().match(/^(\d+):([0-5]\d):([0-5]\d)$/);
          if (!m) throw new Error("Use HH:MM:SS on each line.");
          return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
        }),
      );
      return {
        seconds,
        duration: [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
          .map((x) => String(x).padStart(2, "0"))
          .join(":"),
      };
    },
  ),
  math(
    "aspect-fit",
    "Aspect Fit Calculator",
    "Fit source dimensions into a bounding box without changing aspect ratio.",
    "1920,1080",
    (s, o) => {
      const src = numbers(s),
        box = numbers(o);
      if (src.length !== 2 || box.length !== 2 || [...src, ...box].some((n) => !Number.isSafeInteger(n) || n < 1))
        throw new Error("Enter positive integer width and height for both sizes.");
      const scale = Math.min(box[0] / src[0], box[1] / src[1]);
      return {
        scale,
        width: Math.max(1, Math.round(src[0] * scale)),
        height: Math.max(1, Math.round(src[1] * scale)),
      };
    },
    option("Bounding box width,height", "800,800"),
  ),
];
export const textNumberWorkshops = [...manuscripts, ...calculations];
