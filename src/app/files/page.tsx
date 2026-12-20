"use client";

import { FolderArchive } from "lucide-react";
import { UtilityDirectory } from "@/components/layout/utility-directory";
import { filesGroups as groups } from "@/lib/utility-catalog";


export default function FilesToolsPage() {
  return <UtilityDirectory tone="files" title="File tools" description="Manage archives, rename files, and verify their contents on your device." icon={FolderArchive} groups={groups} />;
}
