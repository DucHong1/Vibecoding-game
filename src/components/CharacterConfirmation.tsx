import type { CharacterDraft } from "../types/game";
import { PixelCharacter } from "./PixelCharacter";

interface CharacterConfirmationProps {
  draft: CharacterDraft;
  onEdit: () => void;
  onConfirm: () => void;
}

export function CharacterConfirmation({ draft, onEdit, onConfirm }: CharacterConfirmationProps) {
  return (
    <main className="confirmation-screen">
      <header className="subpage-header">
        <button className="text-back" onClick={onEdit}>← CHỈNH SỬA HỒ SƠ</button>
        <span className="step-indicator"><i className="done" /><i className="done" /><i className="active" /> BƯỚC 02 / 03</span>
      </header>
      <section className="confirmation-card">
        <p className="eyebrow">XÁC NHẬN NHẬP HỌC · 02</p>
        <h1>Đây là bạn?</h1>
        <p className="confirmation-intro">Bạn sắp bước qua cánh cổng Bách Khoa.</p>
        <div className="confirmation-portrait"><span className="portrait-grid" /><PixelCharacter appearance={draft.appearance} /></div>
        <h2 className="confirmation-name">{draft.name}</h2>
        <div className="confirmation-facts">
          <div><span>DIỆN MẠO</span><strong>{draft.appearance === "male" ? "Nam" : "Nữ"}</strong></div>
          <div><span>NƠI Ở</span><strong>{draft.accommodation === "dormitory" ? "Ký túc xá" : "Phòng trọ"}</strong></div>
          <div><span>NĂM HỌC</span><strong>Năm nhất</strong></div>
          <div><span>THỜI LƯỢNG</span><strong>2 học kỳ / 1 năm học</strong></div>
        </div>
        <p className="confirmation-quote">“Bạn có chắc chắn muốn bước vào hành trình này không?<br />Một khi đã vào Bách Khoa, deadline sẽ không bao giờ buông tha bạn.”</p>
        <div className="confirmation-actions">
          <button className="button button-outline" onClick={onEdit}>CHỈNH SỬA</button>
          <button className="button button-primary" onClick={onConfirm}>CHÍNH THỨC NHẬP HỌC <span>→</span></button>
        </div>
      </section>
      <footer className="subpage-footer"><span>HUST LIFE SIMULATOR</span><span>HỒ SƠ ĐÃ SẴN SÀNG</span></footer>
    </main>
  );
}
