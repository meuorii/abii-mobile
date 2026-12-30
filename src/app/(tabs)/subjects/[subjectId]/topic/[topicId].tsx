import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { CardList } from "@/components/card-list";
import { SearchToolbar } from "@/components/form";
import { Hero } from "@/components/hero";
import { isPending, Loaded } from "@/components/loaded";
import { PageSkeleton } from "@/components/page-skeleton";
import { EmptyState } from "@/components/states";
import { TabScreen } from "@/components/tab-screen";
import { IconButton } from "@/components/ui";
import { useResource } from "@/subjects/data";
import { matches } from "@/subjects/logic";
import type { Flashcard, Topic } from "@/subjects/types";

export default function TopicScreen() {
  const { subjectId, topicId } = useLocalSearchParams<{ subjectId: string; topicId: string }>();
  const topics = useResource<{ topics: Topic[] }>(`/api/subjects/${subjectId}/topics`);
  const cards = useResource<{ cards: Flashcard[] }>(`/api/subjects/${subjectId}/flashcards`);
  const [query, setQuery] = useState("");
  const topic = topics.data?.topics.find((item) => item.id === topicId);
  const inside = (cards.data?.cards ?? []).filter((card) => card.topicId === topicId);
  const add = () => router.push({ pathname: "/flashcard-editor", params: { subjectId, topicId } });
  const paste = () => router.push({ pathname: "/paste", params: { subjectId, topicId } });
  const reload = async () => { await Promise.all([topics.reload(), cards.reload()]); };

  if (isPending([topics, cards])) return <PageSkeleton variant="list" back />;

  return (
    <TabScreen hero={<Hero title={topic?.name ?? "Topic"} description={cards.data ? `${inside.length} ${inside.length === 1 ? "flashcard" : "flashcards"}` : undefined} mood="hero-review" back={{ label: "Topics", onPress: () => router.back() }} />}>
      <SearchToolbar placeholder="Search cards" value={query} onChangeText={setQuery}>
        <IconButton icon="plus" label="New flashcard" variant="primary" onPress={add} />
        <IconButton icon="clipboard" label="Paste and import" onPress={paste} />
        <IconButton icon="play" label="Study this topic" onPress={() => router.push({ pathname: "/review-setup", params: { subjectId, topicId } })} />
      </SearchToolbar>
      <Loaded resources={[topics, cards]}>
        {() => {
          if (!inside.length) return <EmptyState title="No flashcards yet" message="Write one, or paste questions and answers from your notes." action={{ label: "New Flashcard", onPress: add }} />;
          const shown = inside.filter((card) => matches(`${card.question} ${card.answer}`, query));
          if (!shown.length) return <EmptyState title="No matches" message="Try a different search." />;
          return <CardList subjectId={subjectId} cards={shown} onChanged={reload} />;
        }}
      </Loaded>
    </TabScreen>
  );
}
