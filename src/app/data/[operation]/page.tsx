import { notFound } from "next/navigation";
import { TextOperationTool } from "@/components/layout/text-operation-tool";
import { textOperations } from "@/lib/text-operations";

import { workshops } from "@/lib/data-workshops";
const tools = [...textOperations, ...workshops];

export const dynamicParams = false;
export function generateStaticParams() {
  return tools.map(({ slug }) => ({ operation: slug }));
}
export default async function Page({ params }: { params: Promise<{ operation: string }> }) {
  const { operation } = await params;
  if (!tools.some(tool => tool.slug === operation)) notFound();
  return <TextOperationTool key={operation} slug={operation} />;
}
