import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { useSession } from "@/auth/session";
import { useSubmit } from "@/subjects/data";
import { groupByFolder } from "@/subjects/logic";
import type { Folder, Subject } from "@/subjects/types";
import { spacing, type } from "@/theme";
import { ListRise } from "./entrance";
import { SubjectCard } from "./library-cards";
import { ConfirmSheet, ListSheet, NameSheet } from "./sheets";
import { useToast } from "./toast";

type Open = { subject: Subject; mode: "menu" | "rename" | "move" | "delete" };

/** Subject cards with rename, move and delete. `grouped` puts them under their folders. */
export function SubjectList({ subjects, folders, onChanged, grouped = false }: { subjects: Subject[]; folders: Folder[]; onChanged: () => Promise<void>; grouped?: boolean }) {
  const { request } = useSession();
  const [open, setOpen] = useState<Open>();
  const close = () => setOpen(undefined);
  const submit = useSubmit();
  const toast = useToast();

  async function change(subject: Subject, body: object) {
    await request(`/api/subjects/${subject.id}`, { method: "PATCH", body });
    await onChanged();
  }

  const card = (subject: Subject, index: number) => (
    <ListRise key={subject.id} id={subject.id} index={index}>
      <SubjectCard
        name={subject.name}
        topics={subject.topicCount}
        cards={subject.flashcardCount}
        onPress={() => router.push({ pathname: "/subjects/[subjectId]", params: { subjectId: subject.id } })}
        onMore={() => setOpen({ subject, mode: "menu" })}
      />
    </ListRise>
  );
  const groups = grouped ? groupByFolder(subjects, folders) : null;

  return (
    <>
      {groups ? groups.map((group, at) => {
        const before = groups.slice(0, at).reduce((sum, item) => sum + item.subjects.length, 0);
        return (
          <View key={group.id || "none"} style={{ gap: spacing.md }}>
            <ListRise id={`group-${group.id}`} index={before}>
              <Text style={type.label} accessibilityRole="header">{`${group.name} · ${group.subjects.length}`}</Text>
            </ListRise>
            {group.subjects.map((subject, index) => card(subject, before + index))}
          </View>
        );
      }) : <View style={{ gap: spacing.md }}>{subjects.map(card)}</View>}
      <ListSheet
        visible={open?.mode === "menu"}
        title={open?.subject.name ?? ""}
        options={[{ value: "rename", label: "Rename Subject", icon: "edit" }, { value: "move", label: "Move Subject", icon: "folder" }, { value: "delete", label: "Delete Subject", icon: "trash" }]}
        onClose={close}
        onPick={(mode) => open && setOpen({ subject: open.subject, mode: mode as Open["mode"] })}
      />
      <ListSheet
        visible={open?.mode === "move"}
        title="Move Subject"
        value={open?.subject.subjectFolderId ?? ""}
        options={[{ value: "", label: "No folder" }, ...folders.map((folder) => ({ value: folder.id, label: folder.name }))]}
        onClose={close}
        onPick={(id) => {
          const subject = open?.subject;
          if (!subject) return;
          void submit.run(() => change(subject, { subjectFolderId: id || null }), "Subject moved.").then((moved) => {
            if (!moved) toast("error", "The subject could not be moved. Try again.");
          });
        }}
      />
      {open?.mode === "rename" ? (
        <NameSheet title="Rename Subject" label="Subject Name" initial={open.subject.name} confirm="Save" success="Subject renamed." onClose={close} onSave={(name) => change(open.subject, { name })} />
      ) : null}
      {open?.mode === "delete" ? (
        <ConfirmSheet
          title="Delete Subject?"
          message="This permanently deletes the subject, its topics, flashcards, and associated review records."
          confirm="Delete"
          success="Subject deleted."
          onClose={close}
          onConfirm={async () => {
            await request(`/api/subjects/${open.subject.id}`, { method: "DELETE" });
            await onChanged();
          }}
        />
      ) : null}
    </>
  );
}
