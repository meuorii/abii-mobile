import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useSession } from "@/auth/session";
import { SearchToolbar } from "@/components/form";
import { Hero } from "@/components/hero";
import { isPending, Loaded } from "@/components/loaded";
import { PageSkeleton } from "@/components/page-skeleton";
import { NameSheet } from "@/components/sheets";
import { EmptyState } from "@/components/states";
import { SubjectList } from "@/components/subject-list";
import { Rise } from "@/components/entrance";
import { TabScreen } from "@/components/tab-screen";
import { IconButton } from "@/components/ui";
import { useResource } from "@/subjects/data";
import { matches } from "@/subjects/logic";
import type { Folder, Subject } from "@/subjects/types";

export default function FolderScreen() {
  const { folderId } = useLocalSearchParams<{ folderId: string }>();
  const { request } = useSession();
  const folders = useResource<{ folders: Folder[] }>("/api/subject-folders");
  const subjects = useResource<{ subjects: Subject[] }>("/api/mobile/subjects");
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const reload = async () => { await Promise.all([folders.reload(), subjects.reload()]); };

  const folder = folders.data?.folders.find((item) => item.id === folderId);
  const inside = (subjects.data?.subjects ?? []).filter((subject) => subject.subjectFolderId === folderId);

  if (isPending([folders, subjects])) return <PageSkeleton variant="list" back />;

  return (
    <TabScreen hero={<Hero eyebrow="Folder" title={folder?.name ?? "Folder"} description={subjects.data ? `${inside.length} ${inside.length === 1 ? "subject" : "subjects"}` : undefined} mood="hero-subjects" back={{ label: "Folders", onPress: () => router.back() }} />}>
      <SearchToolbar placeholder="Search subjects" value={query} onChangeText={setQuery}>
        <IconButton icon="plus" label="New subject" variant="primary" onPress={() => setCreating(true)} />
      </SearchToolbar>
      <Loaded resources={[folders, subjects]} ownBlocks>
        {() => {
          if (!inside.length) return <Rise><EmptyState title="No subjects in this folder" message="Create one here, or move a subject into this folder." action={{ label: "New Subject", onPress: () => setCreating(true) }} /></Rise>;
          const shown = inside.filter((subject) => matches(subject.name, query));
          if (!shown.length) return <Rise><EmptyState title="No matches" message="Try a different search." /></Rise>;
          return <SubjectList subjects={shown} folders={folders.data?.folders ?? []} onChanged={reload} />;
        }}
      </Loaded>
      {creating ? (
        <NameSheet
          title="Create Subject" label="Subject Name" confirm="Create" success="Subject created."
          folders={folders.data?.folders ?? []} initialFolder={folderId}
          onClose={() => setCreating(false)}
          onSave={async (name, subjectFolderId) => { await request("/api/subjects", { method: "POST", body: { name, subjectFolderId } }); await reload(); }}
        />
      ) : null}
    </TabScreen>
  );
}
