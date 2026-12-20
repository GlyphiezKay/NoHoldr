import { notFound } from "next/navigation";
import { AiWorkflowTool } from "@/components/layout/ai-workflow-tool";
import { aiWorkflows } from "@/lib/ai-workflows";

export const dynamicParams = false;
export function generateStaticParams() {
  return aiWorkflows.map(tool => ({ workflow: tool.slug }));
}

export default async function Page({ params }: { params: Promise<{ workflow: string }> }) {
  const { workflow } = await params;
  const tool = aiWorkflows.find(item => item.slug === workflow);
  if (!tool) notFound();
  return <AiWorkflowTool key={tool.slug} tool={tool} />;
}
