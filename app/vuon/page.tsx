import type { Metadata } from "next";
import GardenGame from "./GardenGame";
import GemShop from "@/components/GemShop";

export const metadata: Metadata = { title: "Vườn học tập – trồng cây, nuôi thú" };

export default function VuonPage() {
  return (
    <div className="wrap narrow">
      <h1>🌳 Vườn học tập</h1>
      <p className="muted">
        Mỗi nỗ lực học đều được đổi thành <b>💧 nước</b> và <b>🌾 thức ăn</b>: ôn 1 thẻ nhớ = 1 💧,
        làm 1 câu bài tập = 1 💧, làm đúng thêm 2 🌾. Tưới cây để cây lớn và ra <b>quả ngọt</b>,
        cho thú cưng ăn uống để nó lớn lên từng ngày.
      </p>
      <GardenGame />
      <GemShop />
    </div>
  );
}
