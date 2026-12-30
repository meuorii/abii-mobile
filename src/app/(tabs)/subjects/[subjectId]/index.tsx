import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useSession } from "@/auth/session";
import { useCardList } from "@/components/card-list";
import { ListRise, Rise } from "@/components/entrance";
import { SearchToolbar } from "@/components/form";
import { Hero } from "@/components/hero";
import { TopicCard } from "@/components/library-cards";
import { isPending, Loaded } from "@/components/loaded";
import { PageSkeleton } from "@/components/page-skeleton";
import { SegmentedTabs } from "@/components/segmented-tabs";
import { ConfirmSheet, ListSheet, NameSheet } from "@/components/sheets";
import { EmptyState } from "@/components/states";
import { TabScreen } from "@/components/tab-screen";
import { IconButton } from "@/components/ui";
import { ifMatch, useResource } from "@/subjects/data";
import { matches } from "@/subjects/logic";
import type { Flashcard, Subject, Topic } from "@/subjects/types";
import { spacing } from "@/theme";

type Tab = "topics" | "cards";
type Open = { topic: Topic; mode: "menu" | "rename" | "delete" };

export default function SubjectScreen() {
  const { subjectId } = useLocalSearchParams<{ subjectId: string }>();
  const { request } = useSession();
  const subjects = useResource<{ subjects: Subject[] }>("/api/mobile/subjects");
  const topics = useResource<{ topics: Topic[] }>(`/api/subjects/${subjectId}/topics`);
  const cards = useResource<{ cards: Flashcard[] }>(`/api/subjects/${subjectId}/flashcards`);
  const [tab, setTab] = useState<Tab>("topics");
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState<Open>();
  const close = () => setOpen(undefined);
  const reload = async () => { await Promise.all([topics.reload(), cards.reload(), subjects.reload()]); };

  const subject = subjects.data?.subjects.find((item) => item.id === subjectId);
  const summary = topics.data && cards.data ? `${topics.data.topics.length} topics · ${cards.data.cards.length} flashcards` : undefined;

  const every = cards.data?.cards ?? [];
  const { list, sheets } = useCardList({ subjectId, all: every, cards: tab === "cards" ? every.filter((card) => matches(`${card.question} ${card.answer}`, query)) : [], query, onChanged: reload });

  if (isPending([subjects, topics, cards])) return <PageSkeleton variant="detail" back />;

  return (
    <TabScreen section={tab} list={list} hero={<Hero title={subject?.name ?? "Subject"} description={summary} mood="hero-subjects" back={{ label: "My Subjects", onPress: () => router.back() }} />}>
      <SegmentedTabs options={[{ value: "topics", label: "Topics" }, { value: "cards", label: "All Flashcards" }]} value={tab} onChange={(next: Tab) => { setTab(next); setQuery(""); }} />
      <SearchToolbar placeholder={tab === "topics" ? "Search topics" : "Search cards"} value={query} onChangeText={setQuery}>
        <IconButton icon="play" label="Study this subject" onPress={() => router.push({ pathname: "/review-setup", params: { subjectId } })} />
        {tab === "topics" ? <IconButton icon="plus" label="New topic" variant="primary" onPress={() => setCreating(true)} /> : null}
      </SearchToolbar>
      <Loaded resources={[topics, cards]} ownBlocks>
        {() => {
          if (tab === "cards") {
            const all = cards.data?.cards ?? [];
            const shown = all.filter((card) => matches(`${card.question} ${card.answer}`, query));
            if (!all.length) return <Rise><EmptyState title="No flashcards yet" message="Open a topic to add your first flashcard." /></Rise>;
            if (!shown.length) return <Rise><EmptyState title="No matches" message="Try a different search." /></Rise>;
            // The cards themselves are the rows of the screen's list.
            return null;
          }
          const all = topics.data?.topics ?? [];
          const shown = all.filter((topic) => matches(topic.name, query));
          if (!all.length) return <Rise><EmptyState title="No topics yet" message="Topics hold the flashcards of this subject." action={{ label: "New Topic", onPress: () => setCreating(true) }} /></Rise>;
          if (!shown.length) return <Rise><EmptyState title="No matches" message="Try a different search." /></Rise>;
          return (
            <View style={{ gap: spacing.md }}>
              {shown.map((topic, index) => (
                <ListRise key={topic.id} id={topic.id} index={index}>
                <TopicCard
                  name={topic.name}
                  cards={topic.flashcardCount}
                  onPress={() => router.push({ pathname: "/subjects/[subjectId]/topic/[topicId]", params: { subjectId, topicId: topic.id } })}
                  onMore={() => setOpen({ topic, mode: "menu" })}
                />
                </ListRise>
              ))}
            </View>
          );
        }}
      </Loaded>

      {sheets}
      {creating ? (
        <NameSheet
          title="New Topic" label="Topic Name" confirm="Create" success="Topic created."
          onClose={() => setCreating(false)}
          onSave={async (name) => { await request(`/api/subjects/${subjectId}/topics`, { method: "POST", body: { name } }); await reload(); }}
        />
      ) : null}
      <ListSheet
        visible={open?.mode === "menu"}
        title={open?.topic.name ?? ""}
        options={[{ value: "rename", label: "Rename Topic", icon: "edit" }, { value: "delete", label: "Delete Topic", icon: "trash" }]}
        onClose={close}
        onPick={(mode) => open && setOpen({ topic: open.topic, mode: mode as Open["mode"] })}
      />
      {open?.mode === "rename" ? (
        <NameSheet
          title="Rename Topic" label="Topic Name" initial={open.topic.name} confirm="Save" success="Topic renamed."
          onClose={close}
          onSave={async (name) => { await request(`/api/subjects/${subjectId}/topics/${open.topic.id}`, { method: "PATCH", body: { name }, headers: ifMatch(open.topic.updatedAt) }); await reload(); }}
        />
      ) : null}
      {open?.mode === "delete" ? (
        <ConfirmSheet
          title="Delete This Topic?"
          message={open.topic.flashcardCount ? `Delete ${open.topic.name} and its ${open.topic.flashcardCount} ${open.topic.flashcardCount === 1 ? "flashcard" : "flashcards"}? Their review progress will also be removed. This cannot be undone.` : `Delete the empty topic ${open.topic.name}? Your subject and its other topics will stay.`}
          confirm="Delete"
          success="Topic deleted."
          onClose={close}
          onConfirm={async () => {
            const { id, flashcardCount, updatedAt } = open.topic;
            await request(`/api/subjects/${subjectId}/topics/${id}`, { method: "DELETE", body: { confirm: true, ...(flashcardCount ? { deleteFlashcards: true, flashcardCount } : {}) }, headers: ifMatch(updatedAt) });
            await reload();
          }}
        />
      ) : null}
    </TabScreen>
  );
}
