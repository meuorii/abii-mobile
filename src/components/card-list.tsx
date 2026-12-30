import { router } from "expo-router";
import { useState } from "react";
import { useSession } from "@/auth/session";
import { nextPage, pageCount, PAGE_SIZE } from "@/subjects/logic";
import type { Flashcard } from "@/subjects/types";
import { FlashcardCard } from "./library-cards";
import { ConfirmSheet, ListSheet } from "./sheets";
import type { ScreenList } from "./tab-screen";

type Props = {
  subjectId: string;
  /** Every card of this view, for stable numbers. */
  all: Flashcard[];
  /** The ones that match the search. */
  cards: Flashcard[];
  query: string;
  onChanged: () => Promise<void>;
};

/** Flashcards with edit and delete, a page at a time: rows for the screen's list, and the sheets to put beside it. */
export function useCardList({ subjectId, all, cards, query, onChanged }: Props): { list: ScreenList; sheets: React.ReactNode } {
  const { request } = useSession();
  const [page, setPage] = useState({ query: "", count: PAGE_SIZE });
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  // Changing the search goes back to the first page, also when an earlier search comes back.
  if (page.query !== query) setPage({ query, count: PAGE_SIZE });
  const toggle = (id: string) => setExpanded((open) => {
    const next = new Set(open);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  const numbers = new Map(all.map((card, index) => [card.id, index + 1]));
  const [open, setOpen] = useState<{ card: Flashcard; mode: "menu" | "delete" }>();
  const close = () => setOpen(undefined);
  const list: ScreenList = {
    rows: cards.slice(0, pageCount(page, query)).map((card) => ({
      id: card.id,
      node: <FlashcardCard card={card} number={numbers.get(card.id) ?? 0} expanded={expanded.has(card.id)} onToggle={() => toggle(card.id)} onMore={() => setOpen({ card, mode: "menu" })} />,
    })),
    onEndReached: () => setPage((current) => nextPage(current, query, cards.length)),
  };
  const sheets = (
    <>
      <ListSheet
        visible={open?.mode === "menu"}
        title="Flashcard"
        options={[{ value: "edit", label: "Edit Flashcard", icon: "edit" }, { value: "delete", label: "Delete Flashcard", icon: "trash" }]}
        onClose={close}
        onPick={(value) => {
          if (!open) return;
          if (value === "delete") return setOpen({ card: open.card, mode: "delete" });
          close();
          router.push({ pathname: "/flashcard-editor", params: { subjectId, cardId: open.card.id } });
        }}
      />
      {open?.mode === "delete" ? (
        <ConfirmSheet
          title="Delete Flashcard?"
          message="This permanently removes the flashcard and its associated review records."
          confirm="Delete"
          success="Flashcard deleted."
          onClose={close}
          onConfirm={async () => {
            await request(`/api/subjects/${subjectId}/flashcards/${open.card.id}`, { method: "DELETE" });
            await onChanged();
          }}
        />
      ) : null}
    </>
  );
  return { list, sheets };
}
