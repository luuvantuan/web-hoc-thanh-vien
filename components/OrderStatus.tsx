"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// Hỏi server mỗi 3 giây xem đơn đã được thanh toán chưa.
export default function OrderStatus({ code, done = "/account?paid=1" }: { code: string; done?: string }) {
  const router = useRouter();
  const [dots, setDots] = useState(0);

  useEffect(() => {
    const t = setInterval(async () => {
      setDots((d) => (d + 1) % 4);
      const res = await fetch(`/api/orders/${code}`, { cache: "no-store" });
      if (!res.ok) return;
      const { status } = await res.json();
      if (status === "paid") {
        clearInterval(t);
        router.push(done);
      }
    }, 3000);
    return () => clearInterval(t);
  }, [code, done, router]);

  return (
    <div className="alert" style={{ marginTop: 20 }}>
      ⏳ Đang chờ tiền về{".".repeat(dots)} Trang sẽ tự chuyển khi nhận được (thường dưới 1 phút).
    </div>
  );
}
