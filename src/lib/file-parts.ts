export function splitFile(file: File, partSize: number) {
  if (!Number.isSafeInteger(partSize) || partSize < 1 || !file.size) throw new Error("Choose a non-empty file and a positive part size.");
  const count = Math.ceil(file.size / partSize);
  if (count > 1000) throw new Error("Choose a larger part size to create at most 1000 parts.");
  return Array.from({ length: count }, (_, index) => ({
    name: file.name + ".part" + String(index + 1).padStart(4, "0") + "-of-" + String(count).padStart(4, "0"),
    blob: file.slice(index * partSize, (index + 1) * partSize),
  }));
}

export function joinParts(files: File[]) {
  if (!files.length) throw new Error("Choose the numbered parts.");
  const parts = files.map(file => {
    const match = file.name.match(/^([\s\S]+)\.part(\d{4})-of-(\d{4})$/);
    if (!match) throw new Error("Choose numbered parts created by NoHoldr.");
    return { file, base: match[1], index: Number(match[2]), count: Number(match[3]) };
  }).sort((a, b) => a.index - b.index);
  const { base, count } = parts[0];
  if (count !== parts.length || parts.some((p, i) => p.base !== base || p.count !== count || p.index !== i + 1 || !p.file.size)) {
    throw new Error("Select the complete set. Check for missing, empty, mixed, or duplicate parts.");
  }
  return { name: base, blob: new Blob(parts.map(p => p.file)) };
}
