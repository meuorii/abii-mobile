import { router } from "expo-router";
import { useState } from "react";
import { useSession } from "@/auth/session";
import type { Flashcard } from "@/subjects/types";
import { FlashcardCard } from "./library-cards";
import { ConfirmSheet, ListSheet } from "./sheets";

/** Flashcards with edit and delete. */
export function CardList({ subjectId, cards, onChanged }: { subjectId: string; cards: Flashcard[]; onChanged: () => Promise<void> }) {
  const { request } = useSession();
  const [open, setOpen] = useState<{ card: Flashcard; mode: "menu" | "delete" }>();
  const close = () => setOpen(undefined);
  return (
    <>
      {cards.map((card) => <FlashcardCard key={card.id} card={card} onMore={() => setOpen({ card, mode: "menu" })} />)}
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
}
