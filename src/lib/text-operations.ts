import { parseCSV } from "./csv-utils";

export type TextOperation = {
  slug: string;
  name: string;
  description: string;
  sample: string;
  modes: string[];
  parameter?: { label: string; initial: string };
  run: (source: string, mode: number, option?: string) => string;
  extensions: string[];
};

function parseLines(source: string) {
  return source.replace(/\r\n?/g, "\n").split("\n");
}

function parseJsonLines(source: string) {
  return parseLines(source).flatMap((line, i) => {
    if (!line.trim()) return [];
    try { return [JSON.parse(line)]; }
    catch { throw new Error("Invalid JSON on line " + (i + 1) + "."); }
  });
}

export const textOperations: TextOperation[] = [
  {
    slug: "json-lines", name: "JSON Lines Converter", description: "Convert JSON arrays to newline-delimited records and back.",
    sample: '[{"name":"Ayu"},{"name":"Rafi"}]', modes: ["JSON array to JSON Lines", "JSON Lines to array"], extensions: ["jsonl", "json"],
    run(source, mode) {
      if (mode === 1) return JSON.stringify(parseJsonLines(source), null, 2);
      const rows = JSON.parse(source);
      if (!Array.isArray(rows)) throw new Error("Enter a JSON array.");
      return rows.map(row => JSON.stringify(row)).join("\n");
    },
  },
  {
    slug: "markdown-table", name: "CSV to Markdown Table", description: "Turn a CSV with headers and quoted fields into a Markdown table.",
    sample: 'Name,Note\nAyu,"Red, green"\nRafi,Blue', modes: ["Build table"], extensions: ["md"],
    run(source) {
      const { headers, rows } = parseCSV(source);
      if (!headers.length) throw new Error("Enter a CSV header.");
      const cell = (value: string) => value.replaceAll("\\", "\\\\").replaceAll("|", "\\|").replaceAll("<", "&lt;").replace(/\r\n?|\n/g, "<br>");
      return [headers, headers.map(() => "---"), ...rows].map(row => "| " + row.map(cell).join(" | ") + " |").join("\n");
    },
  },
  {
    slug: "word-frequency", name: "Word Frequency", description: "Rank words by frequency and export the counts as CSV.",
    sample: "Biru hijau biru", modes: ["Ignore case", "Match case"], extensions: ["csv", "csv"],
    run(source, mode) {
      const counts = new Map<string, number>();
      const words = (mode ? source : source.toLowerCase()).normalize("NFC").match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}'’-]*/gu) ?? [];
      for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
      return ["word,count", ...Array.from(counts).sort((a,b) => b[1] - a[1]).map(([word,count]) => word + "," + count)].join("\n");
    },
  },
  {
    slug: "unique-lines", name: "Remove Duplicate Lines", description: "Keep the first occurrence of each line in its original order.",
    sample: "Jakarta\nBandung\nJakarta", modes: ["Exact match", "Ignore case and surrounding spaces"], extensions: ["txt", "txt"],
    run(source, mode) {
      const seen = new Set<string>();
      return parseLines(source).filter(line => {
        const key = mode ? line.trim().toLowerCase() : line;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      }).join("\n");
    },
  },
  {
    slug: "slug-generator", name: "URL Slug Generator", description: "Make a readable URL slug for each title, including non-Latin titles.",
    sample: "Kopi & Cerita\nCrème Brûlée", modes: ["Hyphens", "Underscores"], extensions: ["txt", "txt"],
    run: (source, mode) => parseLines(source).map(line => (line.normalize("NFKD").replace(/(\p{Script=Latin})\p{M}+/gu, "$1").toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu) ?? []).join(mode ? "_" : "-")).join("\n"),
  },
  {
    slug: "utf8-hex", name: "UTF-8 Hex Converter", description: "Inspect text as hexadecimal bytes or decode bytes back to Unicode text.",
    sample: "Halo 🌏", modes: ["Text to hex", "Hex to text"], extensions: ["txt", "txt"],
    run(source, mode) {
      if (!mode) return Array.from(new TextEncoder().encode(source), byte => byte.toString(16).padStart(2, "0")).join(" ");
      const hex = source.replace(/\s+/g, "");
      if (!/^(?:[\da-f]{2})*$/i.test(hex)) throw new Error("Enter complete hexadecimal byte pairs.");
      return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(hex.match(/../g) ?? [], s => parseInt(s, 16)));
    },
  },
  {
    slug: "unicode-points", name: "Unicode Code Points", description: "Inspect characters as U+ values or reconstruct text from code points.",
    sample: "A🌏", modes: ["Text to U+ values", "U+ values to text"], extensions: ["txt", "txt"],
    run(source, mode) {
      if (!mode) return Array.from(source, char => "U+" + char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")).join(" ");
      return source.trim().split(/\s+/).map(token => {
        if (!/^U\+[\da-f]{1,6}$/i.test(token)) throw new Error("Enter space-separated values such as U+0041.");
        const value = parseInt(token.slice(2), 16);
        if (value > 0x10ffff || (value >= 0xd800 && value <= 0xdfff)) throw new Error("Invalid Unicode scalar value.");
        return String.fromCodePoint(value);
      }).join("");
    },
  },
  {
    slug: "number-base", name: "Integer Base Converter", description: "Convert whole numbers to decimal, binary, octal, and hexadecimal without rounding.",
    sample: "255\n9007199254740993", modes: ["Decimal input", "Binary input", "Octal input", "Hexadecimal input"], extensions: ["csv","csv","csv","csv"],
    run(source, mode) {
      const patterns = [/^\d+$/, /^[01]+$/, /^[0-7]+$/, /^[\da-f]+$/i];
      const rows = source.trim().split(/\s+/).map(token => {
        const digits = token.replace(/^[+-]/, "");
        if (!patterns[mode].test(digits) || digits.length > 4096) throw new Error("Enter valid whole numbers of up to 4096 digits in the selected base.");
        const value = BigInt(["", "0b", "0o", "0x"][mode] + digits) * (token.startsWith("-") ? -BigInt(1) : BigInt(1));
        return [10, 2, 8, 16].map(base => value.toString(base)).join(",");
      });
      return ["decimal,binary,octal,hex", ...rows].join("\n");
    },
  },
  {
    slug: "url-inspector", name: "URL Inspector", description: "Inspect URL components and repeated query parameters locally.",
    sample: "https://example.com/list?tag=pdf&tag=image#top", modes: ["Inspect URL"], extensions: ["json"],
    run(source) {
      const url = new URL(source.trim());
      return JSON.stringify({ protocol: url.protocol, hostname: url.hostname, port: url.port, pathname: url.pathname, query: Array.from(url.searchParams), fragment: url.hash }, null, 2);
    },
  },
];
