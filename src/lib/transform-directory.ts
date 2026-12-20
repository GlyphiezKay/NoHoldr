import { workshops } from "./data-workshops";
import { Braces, LetterText } from "lucide-react";
import { textOperations } from "./text-operations";
import type { DirectoryGroup } from "./tool-directory";

const writing = new Set(["word-frequency", "unique-lines", "slug-generator"]);
export const transformGroups: DirectoryGroup[] = [
  { title: "Text cleanup and analysis", icon: LetterText, tone: "green", tools: [] },
  { title: "Data interchange", icon: Braces, tone: "sky", tools: [] },
];
for (const { slug, name, description } of textOperations) {
  const group = transformGroups[writing.has(slug) ? 0 : 1];
  group.tools.push({ name, description, icon: group.icon, href: "/data/" + slug });
}

for (const title of new Set(workshops.map(tool => tool.group))) {
  transformGroups.push({ title, tone: "teal", icon: Braces, tools: workshops.filter(tool => tool.group === title).map(
    ({ slug, name, description }) => ({ name, description, icon: Braces, href: "/data/" + slug })) });
}
