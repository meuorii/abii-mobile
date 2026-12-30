import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useSession } from "@/auth/session";
import { SearchToolbar } from "@/components/form";
import { Hero } from "@/components/hero";
import { FolderCard } from "@/components/library-cards";
import { isPending, Loaded } from "@/components/loaded";
import { PageSkeleton } from "@/components/page-skeleton";
import { SegmentedTabs } from "@/components/segmented-tabs";
import { ConfirmSheet, ListSheet, NameSheet } from "@/components/sheets";
import { EmptyState } from "@/components/states";
import { SubjectList } from "@/components/subject-list";
import { ListRise, Rise } from "@/components/entrance";
import { TabScreen } from "@/components/tab-screen";
import { IconButton } from "@/components/ui";
import { ifMatch, useResource } from "@/subjects/data";
import { matches } from "@/subjects/logic";
import { spacing } from "@/theme";
import type { Folder, Subject } from "@/subjects/types";

type Tab = "folders" | "subjects";
type Open = { folder: Folder; mode: "menu" | "rename" | "delete" };

export default function SubjectsTab() {
  const { request } = useSession();
  const folders = useResource<{ folders: Folder[] }>("/api/subject-folders");
  const subjects = useResource<{ subjects: Subject[] }>("/api/mobile/subjects");
  const [tab, setTab] = useState<Tab>("folders");
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState<Open>();
  const close = () => setOpen(undefined);
  const reload = async () => { await Promise.all([folders.reload(), subjects.reload()]); };

  if (isPending([folders, subjects])) return <PageSkeleton variant="subjects" />;

  return (
    <TabScreen section={tab} hero={<Hero eyebrow="Your study library" title="Your subjects, your progress." description="Organize your subjects and topics." mood="hero-subjects" />}>
      <SegmentedTabs options={[{ value: "folders", label: "Folders" }, { value: "subjects", label: "Subjects" }]} value={tab} onChange={(next: Tab) => { setTab(next); setQuery(""); }} />
      <SearchToolbar placeholder={tab === "folders" ? "Search folders" : "Search subjects"} value={query} onChangeText={setQuery}>
        <IconButton icon={tab === "folders" ? "folderPlus" : "plus"} label={tab === "folders" ? "New folder" : "New subject"} variant="primary" onPress={() => setCreating(true)} />
      </SearchToolbar>
      <Loaded resources={[folders, subjects]} ownBlocks>
        {() => {
          const allFolders = folders.data?.folders ?? [];
          const allSubjects = subjects.data?.subjects ?? [];
          if (tab === "subjects") {
            const shown = allSubjects.filter((subject) => matches(subject.name, query));
            if (!allSubjects.length) return <Rise><EmptyState title="No subjects yet" message="Create a subject and add flashcards to track your learning." action={{ label: "New Subject", onPress: () => setCreating(true) }} /></Rise>;
            if (!shown.length) return <Rise><EmptyState title="No matches" message="Try a different search." /></Rise>;
            return <SubjectList grouped subjects={shown} folders={allFolders} onChanged={reload} />;
          }
          const shown = allFolders.filter((folder) => matches(folder.name, query));
          if (!allFolders.length) return <Rise><EmptyState title="No folders yet" message="Folders group your subjects, for example by semester." action={{ label: "New Folder", onPress: () => setCreating(true) }} /></Rise>;
          if (!shown.length) return <Rise><EmptyState title="No matches" message="Try a different search." /></Rise>;
          return (
            <View style={{ gap: spacing.lg }}>
              {shown.map((folder, index) => (
                <ListRise key={folder.id} id={folder.id} index={index}>
                <FolderCard
                  name={folder.name}
                  subjects={folder.subjectCount}
                  onPress={() => router.push({ pathname: "/subjects/folder/[folderId]", params: { folderId: folder.id } })}
                  onMore={() => setOpen({ folder, mode: "menu" })}
                />
                </ListRise>
              ))}
            </View>
          );
        }}
      </Loaded>

      {creating && tab === "subjects" ? (
        <NameSheet
          title="Create Subject" label="Subject Name" confirm="Create" success="Subject created."
          folders={folders.data?.folders ?? []}
          onClose={() => setCreating(false)}
          onSave={async (name, subjectFolderId) => { await request("/api/subjects", { method: "POST", body: { name, subjectFolderId } }); await reload(); }}
        />
      ) : null}
      {creating && tab === "folders" ? (
        <NameSheet
          title="Create Folder" label="Folder Name" confirm="Create" success="Folder created."
          onClose={() => setCreating(false)}
          onSave={async (name) => { await request("/api/subject-folders", { method: "POST", body: { name } }); await reload(); }}
        />
      ) : null}
      <ListSheet
        visible={open?.mode === "menu"}
        title={open?.folder.name ?? ""}
        options={[{ value: "rename", label: "Rename Folder", icon: "edit" }, { value: "delete", label: "Delete Folder", icon: "trash" }]}
        onClose={close}
        onPick={(mode) => open && setOpen({ folder: open.folder, mode: mode as Open["mode"] })}
      />
      {open?.mode === "rename" ? (
        <NameSheet
          title="Rename Folder" label="Folder Name" initial={open.folder.name} confirm="Save" success="Folder renamed."
          onClose={close}
          onSave={async (name) => { await request(`/api/subject-folders/${open.folder.id}`, { method: "PATCH", body: { name }, headers: ifMatch(open.folder.updatedAt) }); await reload(); }}
        />
      ) : null}
      {open?.mode === "delete" ? (
        <ConfirmSheet
          title="Delete Folder?" message="The folder is removed. Its subjects are kept and moved to No folder." confirm="Delete" success="Folder deleted."
          onClose={close}
          onConfirm={async () => { await request(`/api/subject-folders/${open.folder.id}`, { method: "DELETE", body: { confirm: true }, headers: ifMatch(open.folder.updatedAt) }); await reload(); }}
        />
      ) : null}
    </TabScreen>
  );
}
