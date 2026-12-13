"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Review } from "@/components/practice/Flashcards";
import {
  addCards, backupAll, cardsOf, createDeck, deleteCard, deleteDeck, download, exportTxt,
  loadDecks, parsePairs, renameDeck, restoreAll, unesc, updateCard, type MyDeck,
} from "@/lib/my-decks";
import { SYNCED, type SrsCard } from "@/lib/srs";
import { SYNC_NOW, SYNC_STATE, readState, type SyncState } from "@/components/DeckSync";

const slug = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[đĐ]/g, "d").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "") || "bo-the";

export default function MyDecks() {
  const [decks, setDecks] = useState<MyDeck[] | null>(null);
  const [open, setOpen] = useState<MyDeck | null>(null);
  const [study, setStudy] = useState<SrsCard[] | null>(null);
  const [name, setName] = useState("");
  const [tick, setTick] = useState(0);
  const refresh = () => { setDecks(loadDecks()); setTick((t) => t + 1); };

  useEffect(() => { setDecks(loadDecks()); }, []);
  useEffect(() => {
    const f = () => { if (!study && !open) refresh(); };
    window.addEventListener(SYNCED, f);
    return () => window.removeEventListener(SYNCED, f);
  }, [study, open]);
  if (!decks) return null;

  if (study) return <Review queue={study} onDone={() => { setStudy(null); refresh(); }} />;
  if (open) return <DeckEditor deck={open} onBack={() => { setOpen(null); refresh(); }} onStudy={setStudy} />;

  const now = Date.now();
  return (
    <>
      <form className="card md-new" onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        const d = createDeck(name);
        setName(""); refresh(); setOpen(d);
      }}>
        <label htmlFor="md-name"><b>Tạo bộ thẻ mới</b></label>
        <div className="md-inline">
          <input id="md-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ví dụ: Từ vựng HSK 1, Công thức Lý 12, Chữ Hán bài 3…" maxLength={80} />
          <button className="btn" type="submit">+ Tạo</button>
        </div>
      </form>

      {decks.length === 0 ? (
        <p className="muted">Bạn chưa có bộ thẻ riêng nào. Tạo một bộ, gõ từng thẻ hoặc dán cả danh sách (mỗi dòng <code>mặt trước :: mặt sau</code>), hoặc nhập file .txt xuất từ Anki.</p>
      ) : (
        <table className="fc-decks" key={tick}>
          <thead><tr><th>Bộ thẻ</th><th>Cần ôn</th><th>Tổng</th><th /></tr></thead>
          <tbody>
            {decks.map((d) => {
              const cs = cardsOf(d);
              const due = cs.filter((c) => c.due <= now);
              return (
                <tr key={d.id}>
                  <td><button type="button" className="linklike" onClick={() => setOpen(d)}>{d.name}</button></td>
                  <td>{due.length}</td>
                  <td>{cs.length}</td>
                  <td className="md-actions">
                    <button type="button" className="btn small" disabled={!cs.length} onClick={() => setStudy(due.length ? due : cs)}>
                      {due.length ? "▶ Ôn" : "Học trước"}
                    </button>
                    <button type="button" className="btn ghost small" onClick={() => setOpen(d)}>Sửa</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <SyncCard />
      <Backup onDone={refresh} />
    </>
  );
}

function DeckEditor({ deck, onBack, onStudy }: { deck: MyDeck; onBack: () => void; onStudy: (q: SrsCard[]) => void }) {
  const [cards, setCards] = useState<SrsCard[]>([]);
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [bulk, setBulk] = useState("");
  const [edit, setEdit] = useState<string | null>(null);
  const [title, setTitle] = useState(deck.name);
  const [note, setNote] = useState("");
  const reload = () => setCards(cardsOf(deck));
  useEffect(reload, [deck]);

  const now = Date.now();
  const due = cards.filter((c) => c.due <= now);

  function addOne(e: React.FormEvent) {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;
    if (edit) { updateCard(edit, front, back); setEdit(null); }
    else addCards(deck, [[front, back]]);
    setFront(""); setBack(""); reload();
    document.getElementById("md-front")?.focus();
  }

  function importText(text: string) {
    const pairs = parsePairs(text);
    if (!pairs.length) { setNote("Không đọc được thẻ nào. Mỗi dòng cần dạng: mặt trước :: mặt sau (hoặc cách nhau bằng phím Tab)."); return; }
    addCards(deck, pairs);
    setBulk(""); setNote(`Đã thêm ${pairs.length} thẻ.`); reload();
  }

  return (
    <div className="md-editor">
      <p><button type="button" className="btn ghost small" onClick={onBack}>← Tất cả bộ thẻ</button></p>
      <div className="md-inline">
        <input value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Tên bộ thẻ" maxLength={80} className="md-title" />
        {title.trim() && title.trim() !== deck.name && (
          <button type="button" className="btn small" onClick={() => { renameDeck(deck, title); deck.name = title.trim(); reload(); }}>Lưu tên</button>
        )}
      </div>
      <div className="card fc-today">
        <div><b style={{ fontSize: 28 }}>{due.length}</b> thẻ cần ôn · tổng {cards.length} thẻ</div>
        <button type="button" className="btn" disabled={!cards.length} onClick={() => onStudy(due.length ? due : cards)}>
          {due.length ? "▶ Ôn ngay" : "Học trước"}
        </button>
      </div>

      <form className="card md-add" onSubmit={addOne}>
        <b>{edit ? "Sửa thẻ" : "Thêm thẻ"}</b>
        <label htmlFor="md-front" className="small muted">Mặt trước (câu hỏi, từ, chữ Hán…)</label>
        <textarea id="md-front" rows={2} value={front} onChange={(e) => setFront(e.target.value)} maxLength={1000} />
        <label htmlFor="md-back" className="small muted">Mặt sau (đáp án, nghĩa, pinyin…)</label>
        <textarea id="md-back" rows={3} value={back} onChange={(e) => setBack(e.target.value)} maxLength={2000}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) addOne(e); }} />
        <div className="md-inline">
          <button className="btn" type="submit">{edit ? "Lưu thẻ" : "+ Thêm thẻ"}</button>
          {edit && <button type="button" className="btn ghost" onClick={() => { setEdit(null); setFront(""); setBack(""); }}>Huỷ</button>}
          <span className="muted small">Mẹo: Ctrl + Enter để thêm nhanh</span>
        </div>
      </form>

      <details className="card md-bulk">
        <summary><b>Dán nhiều thẻ / nhập file Anki</b></summary>
        <p className="small muted">Mỗi dòng một thẻ: <code>mặt trước :: mặt sau</code> hoặc hai cột cách nhau bằng phím Tab (đúng định dạng file .txt xuất từ Anki, Quizlet). Dòng bắt đầu bằng # được bỏ qua.</p>
        <textarea rows={6} value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder={"学习 :: xué xí – học tập\n你好 :: nǐ hǎo – xin chào\nsin²x + cos²x :: 1"} />
        <div className="md-inline">
          <button type="button" className="btn small" onClick={() => importText(bulk)}>Thêm các thẻ này</button>
          <label className="btn ghost small">
            Chọn file .txt / .csv
            <input type="file" accept=".txt,.csv,.tsv,text/plain" hidden onChange={async (e) => {
              const f = e.target.files?.[0]; if (f) importText(await f.text()); e.target.value = "";
            }} />
          </label>
        </div>
      </details>
      {note && <p className="small">{note}</p>}

      <h2>Các thẻ ({cards.length})</h2>
      <table className="fc-decks md-cards">
        <thead><tr><th>Mặt trước</th><th>Mặt sau</th><th>Ôn lại</th><th /></tr></thead>
        <tbody>
          {cards.map((c) => (
            <tr key={c.id}>
              <td dangerouslySetInnerHTML={{ __html: c.front }} />
              <td dangerouslySetInnerHTML={{ __html: c.back }} />
              <td className="small muted">{c.reps === 0 ? "mới" : c.due <= now ? "hôm nay" : `${Math.max(1, Math.round((c.due - now) / 86_400_000))} ngày`}</td>
              <td className="md-actions">
                <button type="button" className="btn ghost small" onClick={() => { setEdit(c.id); setFront(unesc(c.front)); setBack(unesc(c.back)); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Sửa</button>
                <button type="button" className="btn ghost small" onClick={() => { if (confirm("Xoá thẻ này?")) { deleteCard(c.id); reload(); } }}>Xoá</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="md-inline md-foot">
        <button type="button" className="btn ghost small" disabled={!cards.length} onClick={() => download(`${slug(deck.name)}.txt`, exportTxt(deck))}>⬇ Xuất .txt (mở được bằng Anki)</button>
        <button type="button" className="btn ghost small" onClick={() => { if (confirm(`Xoá hẳn bộ "${deck.name}" và ${cards.length} thẻ?`)) { deleteDeck(deck); onBack(); } }}>Xoá bộ thẻ</button>
      </div>
    </div>
  );
}

function Backup({ onDone }: { onDone: () => void }) {
  const [msg, setMsg] = useState("");
  return (
    <div className="card md-backup">
      <b>Sao lưu và chuyển máy</b>
      <p className="small muted">Thẻ và tiến độ ôn được lưu ngay trên trình duyệt này. Khi đổi máy hoặc xoá dữ liệu trình duyệt, hãy tải file sao lưu rồi khôi phục ở máy mới.</p>
      <div className="md-inline">
        <button type="button" className="btn ghost small" onClick={() => download(`the-nho-sao-luu-${new Date().toISOString().slice(0, 10)}.json`, backupAll(), "application/json")}>⬇ Tải file sao lưu</button>
        <label className="btn ghost small">
          ⬆ Khôi phục từ file
          <input type="file" accept=".json,application/json" hidden onChange={async (e) => {
            const f = e.target.files?.[0]; e.target.value = "";
            if (!f) return;
            try { setMsg(`Đã khôi phục ${restoreAll(await f.text())} thẻ.`); onDone(); } catch (err) { setMsg((err as Error).message); }
          }} />
        </label>
      </div>
      {msg && <p className="small">{msg}</p>}
      <p className="small"><Link href="/on-tap">← Về Ôn tập hôm nay</Link></p>
    </div>
  );
}

function SyncCard() {
  const [st, setSt] = useState<SyncState | null>(null);
  useEffect(() => {
    const f = () => setSt(readState());
    f();
    window.addEventListener(SYNC_STATE, f);
    return () => window.removeEventListener(SYNC_STATE, f);
  }, []);
  if (!st) return null;
  const signedOut = !st.ok && st.msg.startsWith("Đăng nhập");
  return (
    <div className="card md-backup">
      <b>☁ Đồng bộ giữa các máy</b>
      {signedOut ? (
        <p className="small muted">
          <Link href="/login?next=/on-tap/bo-the">Đăng nhập</Link> để bộ thẻ và tiến độ ôn tự động có mặt trên mọi máy (điện thoại, máy tính…) dùng cùng tài khoản.
        </p>
      ) : (
        <p className="small muted">
          Bộ thẻ, thẻ và tiến độ ôn được tự động lưu vào tài khoản của bạn và đồng bộ sang các máy khác khi bạn đăng nhập cùng tài khoản.
          <br />
          {st.at ? <>{st.ok ? "✓" : "⚠"} {st.msg} · {new Date(st.at).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}</> : "Đang đồng bộ…"}
        </p>
      )}
      {!signedOut && (
        <button type="button" className="btn ghost small" onClick={() => window.dispatchEvent(new Event(SYNC_NOW))}>↻ Đồng bộ ngay</button>
      )}
    </div>
  );
}
