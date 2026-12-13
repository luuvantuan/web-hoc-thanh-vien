import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import ThachDau from "./ThachDau";

export const metadata: Metadata = { title: "Thách đấu mỗi ngày" };

export default async function ThachDauPage() {
  await requireUser("/thach-dau");
  return (
    <div className="wrap narrow">
      <h1>⚔️ Thách đấu mỗi ngày</h1>
      <ThachDau />
    </div>
  );
}
