"use client";
// Nút "Cài app". Android / Chrome: bấm một lần là hiện hộp cài đặt.
// iOS không cho web tự cài, nên hiện hướng dẫn: Chia sẻ → Thêm vào MH chính.
import { useEffect, useState } from "react";
import { M } from "@/components/Ml";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
type Help = "ios" | "inapp" | "other";

const HELP: Record<Help, { vi: string; en: string; zh: string; es: string }> = {
  ios: {
    vi: "Trên iPhone/iPad: bấm nút Chia sẻ (ô vuông có mũi tên lên), chọn “Thêm vào MH chính”, rồi bấm “Thêm”.",
    en: "On iPhone/iPad: tap the Share button (square with an up arrow), choose “Add to Home Screen”, then “Add”.",
    zh: "在 iPhone/iPad 上：点按“分享”按钮（带向上箭头的方框），选择“添加到主屏幕”，再点“添加”。",
    es: "En iPhone/iPad: toca Compartir (cuadrado con flecha), elige “Añadir a pantalla de inicio” y luego “Añadir”.",
  },
  inapp: {
    vi: "Bạn đang mở web bên trong Facebook/Zalo. Bấm menu ⋯ chọn “Mở bằng trình duyệt” (Safari hoặc Chrome), rồi bấm “Cài app” lần nữa.",
    en: "You are inside an in-app browser. Open the ⋯ menu, choose “Open in browser” (Safari or Chrome), then tap “Install app” again.",
    zh: "您正在应用内浏览器中。请点 ⋯ 菜单，选择“在浏览器中打开”（Safari 或 Chrome），然后再点“安装应用”。",
    es: "Estás en el navegador de otra app. Abre el menú ⋯, elige “Abrir en el navegador” (Safari o Chrome) y vuelve a tocar “Instalar app”.",
  },
  other: {
    vi: "Mở menu của trình duyệt (⋮) rồi chọn “Cài đặt ứng dụng” hoặc “Thêm vào màn hình chính”.",
    en: "Open the browser menu (⋮) and choose “Install app” or “Add to Home screen”.",
    zh: "打开浏览器菜单（⋮），选择“安装应用”或“添加到主屏幕”。",
    es: "Abre el menú del navegador (⋮) y elige “Instalar aplicación” o “Añadir a pantalla de inicio”.",
  },
};

export default function InstallApp() {
  const [prompt, setPrompt] = useState<PromptEvent | null>(null);
  const [show, setShow] = useState(false);
  const [help, setHelp] = useState<Help | null>(null);

  useEffect(() => {
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
    if (standalone) return;
    setShow(true);
    const before = (e: Event) => { e.preventDefault(); setPrompt(e as PromptEvent); };
    const done = () => setShow(false);
    window.addEventListener("beforeinstallprompt", before);
    window.addEventListener("appinstalled", done);
    return () => { window.removeEventListener("beforeinstallprompt", before); window.removeEventListener("appinstalled", done); };
  }, []);

  async function install() {
    if (prompt) {
      await prompt.prompt();
      if ((await prompt.userChoice).outcome === "accepted") setShow(false);
      setPrompt(null);
      return;
    }
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    setHelp(/FBAN|FBAV|Instagram|Zalo|Line\//i.test(ua) ? "inapp" : ios ? "ios" : "other");
  }

  if (!show) return null;
  return (
    <>
      <button type="button" className="btn small install-btn" aria-label="Cài app" onClick={install}>
        📲<span className="install-label"> <M f={{ vi: "Cài app", en: "Install app", zh: "安装应用", es: "Instalar app" }} /></span>
      </button>
      {help && (
        <div className="install-help" role="dialog" aria-modal="true" onClick={() => setHelp(null)}>
          <div className="card" onClick={(e) => e.stopPropagation()}>
            <p><M f={HELP[help]} /></p>
            <button type="button" className="btn small" onClick={() => setHelp(null)}>OK</button>
          </div>
        </div>
      )}
    </>
  );
}
