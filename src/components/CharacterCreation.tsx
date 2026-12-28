import type { Accommodation, Appearance, CharacterDraft } from "../types/game";
import { PixelCharacter } from "./PixelCharacter";

interface CharacterCreationProps {
  draft: CharacterDraft;
  onChange: (draft: CharacterDraft) => void;
  onBack: () => void;
  onContinue: () => void;
}

export function CharacterCreation({ draft, onChange, onBack, onContinue }: CharacterCreationProps) {
  const update = (patch: Partial<CharacterDraft>) => onChange({ ...draft, ...patch });

  return (
    <main className="creation-screen">
      <header className="subpage-header">
        <button className="text-back" onClick={onBack}>← TIÊU ĐỀ</button>
        <span className="step-indicator"><i className="active" /><i /><i /> BƯỚC 01 / 03</span>
      </header>
      <div className="creation-layout">
        <section className="creation-form-panel">
          <p className="eyebrow">HỒ SƠ TÂN SINH VIÊN · 01</p>
          <h1>Tạo nhân vật</h1>
          <p className="section-lead">Hành trình Bách Khoa bắt đầu từ đây. Nhớ chọn tên để bạn cùng phòng còn biết đường gọi đi ăn nhé.</p>
          <label className="field-label" htmlFor="student-name">TÊN SINH VIÊN <span>*</span></label>
          <input
            id="student-name"
            className="name-input"
            type="text"
            placeholder="Nhập tên sinh viên..."
            maxLength={20}
            value={draft.name}
            onChange={(event) => update({ name: event.target.value })}
            autoComplete="name"
          />
          <p className="field-hint">Tối đa 20 ký tự <span>{draft.name.length}/20</span></p>

          <fieldset className="choice-fieldset">
            <legend className="field-label">DIỆN MẠO NHÂN VẬT</legend>
            <div className="appearance-options">
              {(["male", "female"] as Appearance[]).map((appearance) => (
                <button key={appearance} type="button" className={`appearance-card ${draft.appearance === appearance ? "selected" : ""}`} onClick={() => update({ appearance })} aria-pressed={draft.appearance === appearance}>
                  <span className="appearance-preview"><PixelCharacter appearance={appearance} size="small" /></span>
                  <span>{appearance === "male" ? "Nam" : "Nữ"}</span>
                  <span className="selection-check">{draft.appearance === appearance ? "✓" : ""}</span>
                </button>
              ))}
            </div>
            <p className="field-hint">Lựa chọn này chỉ thay đổi diện mạo.</p>
          </fieldset>

          <fieldset className="choice-fieldset accommodation-field">
            <legend className="field-label">NƠI Ở NĂM NHẤT</legend>
            <div className="accommodation-options">
              {([
                { id: "dormitory", title: "Ký túc xá", icon: "⌂", description: "Tiết kiệm tiền, tăng cơ hội gặp những người bạn cùng phòng khó đoán." },
                { id: "rental", title: "Phòng trọ", icon: "▤", description: "Tự do hơn, nhưng tiền nhà sẽ không tự trả." },
              ] as { id: Accommodation; title: string; icon: string; description: string }[]).map((place) => (
                <button key={place.id} type="button" className={`accommodation-card ${draft.accommodation === place.id ? "selected" : ""}`} onClick={() => update({ accommodation: place.id })} aria-pressed={draft.accommodation === place.id}>
                  <span className="accommodation-icon">{place.icon}</span>
                  <span className="accommodation-copy"><strong>{place.title}</strong><small>{place.description}</small></span>
                  <span className="selection-check">{draft.accommodation === place.id ? "✓" : ""}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <div className="form-actions">
            <button className="button button-outline" onClick={onBack}>QUAY LẠI</button>
            <button className="button button-primary" disabled={!draft.name.trim()} onClick={onContinue}>TIẾP TỤC <span>→</span></button>
          </div>
        </section>
        <aside className="character-preview-panel">
          <div className="preview-topline"><span>HỒ SƠ NHÂN VẬT</span><span>NO. 001</span></div>
          <div className="preview-stage">
            <span className="preview-sun" />
            <span className="preview-cloud preview-cloud-a" />
            <span className="preview-cloud preview-cloud-b" />
            <span className="preview-building"><i /><i /><i /><i /><b>H</b></span>
            <div className="preview-ground" />
            <PixelCharacter appearance={draft.appearance} />
          </div>
          <div className="preview-name">{draft.name.trim() || "TÂN SINH VIÊN"}</div>
          <div className="preview-detail"><span>DIỆN MẠO</span><strong>{draft.appearance === "male" ? "Nam" : "Nữ"}</strong></div>
          <div className="preview-detail"><span>NƠI Ở</span><strong>{draft.accommodation === "dormitory" ? "Ký túc xá" : "Phòng trọ"}</strong></div>
          <div className="preview-stamp">TÂN BINH<br />2026</div>
          <p className="preview-note">“Bách Khoa không hứa dễ dàng.<br />Nhưng hứa là sẽ đáng nhớ.”</p>
        </aside>
      </div>
      <footer className="subpage-footer"><span>HUST LIFE SIMULATOR</span><span>THIẾT KẾ NHÂN VẬT · 01</span></footer>
    </main>
  );
}
