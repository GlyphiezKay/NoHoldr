"use client";

import { useState } from "react";
import { Clapperboard, Search } from "lucide-react";
import { ToolDirectoryHeader } from "@/components/layout/tool-directory-header";
import { ToolGroup } from "@/components/layout/tool-group";
import { mediaGroups as groups } from "@/lib/utility-catalog";
import { matchesTool } from "@/lib/tool-directory";
import styles from "@/components/layout/tool-directory.module.css";


export default function MediaToolsPage() {
  const [query, setQuery] = useState("");
  const visibleGroups = groups
    .map(group => ({ ...group, tools: group.tools.filter(tool =>
      matchesTool(tool, query) || group.title.toLowerCase().includes(query.trim().toLowerCase())
    ) }))
    .filter(group => group.tools.length > 0);
  const count = visibleGroups.reduce((total, group) => total + group.tools.length, 0);

  return (
    <main id="main-content" className={styles.directory} data-tone="media">
      <ToolDirectoryHeader
        title="Media tools"
        description="Trim, compress, and convert audio or video right in your browser."
        icon={Clapperboard}
        searchLabel="Find a media tool"
        placeholder="Search trim, convert, WAV…"
        query={query} onChange={setQuery}
      />
      <p role="status" className="sr-only">{count} {count === 1 ? "tool" : "tools"} found</p>
      {count > 0 ? (
        <div className={styles.groups} data-single={visibleGroups.length === 1}>
          {visibleGroups.map(group => <ToolGroup key={group.title} group={group} />)}
        </div>
      ) : (
        <div className={styles.empty}>
          <Search size={24} aria-hidden="true" />
          <p>No media tools match your search.</p>
        </div>
      )}
    </main>
  );
}
