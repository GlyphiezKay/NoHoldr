"use client";

import { Database } from "lucide-react";
import { UtilityDirectory } from "@/components/layout/utility-directory";
import { dataGroups as groups } from "@/lib/utility-catalog";


export default function DataToolsPage() {
  return <UtilityDirectory tone="data" title="Data tools" description="Format files, inspect text, and generate everyday utilities in your browser." icon={Database} groups={groups} />;
}
