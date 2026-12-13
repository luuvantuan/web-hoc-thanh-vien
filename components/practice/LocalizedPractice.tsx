"use client";
// Bài tập và thẻ nhớ theo ngôn ngữ đang chọn. Ngôn ngữ chưa có bản dịch thì dùng bản tiếng Việt.
// id câu hỏi/thẻ giữ theo bản tiếng Việt nên đổi ngôn ngữ không mất bài đang làm và tiến độ ôn.
import type { Card, Item } from "@/lib/practice";
import Practice from "./Practice";
import Flashcards from "./Flashcards";
import { usePxLocale, type PxLocale } from "./px-text";

export type PxSet = { items: Item[]; cards: Card[] };

export default function LocalizedPractice({ vi, tr, slug, lop, deck, href }: {
  vi: PxSet; tr: Partial<Record<PxLocale, PxSet>>; slug: string; lop?: number; deck: string; href: string;
}) {
  const set = tr[usePxLocale()] ?? vi;
  return (
    <>
      {set.items.length > 0 && <Practice items={set.items} slug={slug} lop={lop} />}
      {set.cards.length > 0 && <Flashcards cards={set.cards} deck={deck} href={href} />}
    </>
  );
}
