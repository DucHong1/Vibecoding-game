import { useState } from "react";

interface StartScreenProps {
  hasSave: boolean;
  onStart: () => void;
  onContinue: () => void;
  onReset: () => void;
}

export function StartScreen({ hasSave, onStart, onContinue, onReset }: StartScreenProps) {
  const [showInstructions, setShowInstructions] = useState(false);

  return (
    <main className="title-screen">
      <div className="title-sky" aria-hidden="true">
        <span className="cloud cloud-one" />
        <span className="cloud cloud-two" />
        <span className="sun" />
        <span className="bird bird-one">⌁</span>
        <span className="bird bird-two">⌁</span>
      </div>
      <div className="title-campus" aria-hidden="true">
        <div className="title-tower"><span>ĐẠI HỌC</span><strong>BÁCH KHOA</strong><i>HÀ NỘI</i></div>
        <div className="title-wing" />
        <div className="title-tree tree-left" />
        <div className="title-tree tree-right" />
        <div className="title-ground" />
      </div>
      <header className="title-brand"><span className="brand-mark">H</span><span>HANOI UNIVERSITY OF SCIENCE AND TECHNOLOGY</span><span className="brand-year">EST. 1956</span></header>
      <section className="title-content">
        <p className="eyebrow"><span className="live-dot" /> MỘT CUỘC ĐỜI MỚI ĐANG CHỜ</p>
        <h1>HUST LIFE<br /><span>SIMULATOR</span></h1>
        <p className="title-subtitle">CUỘC CHIẾN SINH TỒN TẠI BÁCH KHOA</p>
        <div className="title-rule"><span>✦</span></div>
        <p className="title-intro">Chúc mừng! Bạn đã chính thức trở thành tân sinh viên Bách khoa.<br />Từ hôm nay, cuộc sống của bạn sẽ xoay quanh tín chỉ, deadline,<br className="desktop-break" /> tiền trọ và những đêm không ngủ.</p>
        <p className="title-slogan">“Vào Bách khoa bằng thực lực, sống sót bằng nghị lực,<br /> qua môn bằng... nhân phẩm.”</p>
        <div className="title-actions">
          {hasSave ? (
            <>
              <button className="button button-primary" onClick={onContinue}>TIẾP TỤC CUỘC ĐỜI SINH VIÊN <span>→</span></button>
              <button className="button button-outline" onClick={onReset}>BẮT ĐẦU CUỘC ĐỜI MỚI</button>
            </>
          ) : (
            <button className="button button-primary" onClick={onStart}>BẮT ĐẦU CUỘC ĐỜI SINH VIÊN <span>→</span></button>
          )}
          <button className="button button-quiet" onClick={() => setShowInstructions(true)}>HƯỚNG DẪN <span>?</span></button>
        </div>
      </section>
      <footer className="title-footer"><span>✳ BẢN ĐỒNG HÀNH CÙNG TÂN SINH VIÊN</span><span>PHIÊN BẢN 01.01 · HÀ NỘI</span></footer>
      {showInstructions && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowInstructions(false); }}>
          <section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="instructions-title">
            <button className="dialog-close" aria-label="Đóng hướng dẫn" onClick={() => setShowInstructions(false)}>×</button>
            <p className="eyebrow">SỔ TAY TÂN SINH VIÊN</p>
            <h2 id="instructions-title">Chào mừng đến Bách Khoa!</h2>
            <p>Tạo nhân vật của bạn, chọn nơi ở, rồi chính thức nhập học để khám phá bản đồ khuôn viên.</p>
            <p>Hiện tại đây là bản khởi đầu: bạn có thể xem các địa điểm trên bản đồ và trạng thái ban đầu của mình. Các hoạt động khác sẽ đến sau.</p>
            <button className="button button-primary" onClick={() => setShowInstructions(false)}>ĐÃ HIỂU, CHIẾN THÔI!</button>
          </section>
        </div>
      )}
    </main>
  );
}
