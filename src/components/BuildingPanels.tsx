import type { Accommodation, GameTimeState, Weekday } from "../types/game";
import type {
  DormitoryData,
  GateData,
  LectureHallData,
  LibraryData,
} from "../types/buildings";

const VIETNAMESE_WEEKDAYS: Record<Weekday, string> = {
  Monday: "Thứ Hai",
  Tuesday: "Thứ Ba",
  Wednesday: "Thứ Tư",
  Thursday: "Thứ Năm",
  Friday: "Thứ Sáu",
  Saturday: "Thứ Bảy",
  Sunday: "Chủ Nhật",
};

interface LectureHallPanelProps {
  data: LectureHallData;
  time: GameTimeState;
}

export function MainGatePanel({ data }: { data: GateData }) {
  return (
    <div className="building-panel gate-panel">
      <div className="gate-logo" aria-label="Biểu trưng HUST">H</div>
      <h3>Đại học Bách khoa Hà Nội</h3>
      <p className="building-welcome-quote">“{data.welcome}”</p>
      <p>{data.introduction}</p>
      <ul className="building-info-list">
        {data.information.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </div>
  );
}

export function LectureHallPanel({ data, time }: LectureHallPanelProps) {
  const today = VIETNAMESE_WEEKDAYS[time.weekday];

  return (
    <div className="building-panel lecture-panel">
      <div className="lecture-current">
        <span>NĂM {time.academicYear} · HỌC KỲ {time.semester}</span>
        <strong>Tuần {time.week} · Ngày {time.day} · {today}</strong>
      </div>
      <h3>Thời khóa biểu tuần (mẫu)</h3>
      <div className="lecture-table-wrap">
        <table className="lecture-table">
          <thead><tr><th>Ngày</th><th>Giờ</th><th>Môn học</th></tr></thead>
          <tbody>
            {data.timetable.map((entry) => (
              <tr className={entry.day === today ? "is-today" : ""} key={entry.day}>
                <td>{entry.day}</td><td>{entry.time}</td><td>{entry.course}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>Các môn học trong học kỳ</h3>
      <ul className="course-list">{data.courses.map((course) => <li key={course}>{course}</li>)}</ul>
      <p className="building-disclaimer">Lịch hư cấu dùng làm nội dung mẫu, không phải thời khóa biểu chính thức.</p>
    </div>
  );
}

export function LibraryPanel({ data }: { data: LibraryData }) {
  return (
    <div className="building-panel library-panel">
      <div className="building-artwork library-artwork" aria-hidden="true">
        <span className="library-art-roof" /><span className="library-art-windows" /><span className="library-art-door" />
      </div>
      <p>{data.introduction}</p>
      <div className="hours-card"><span>GIỜ MỞ CỬA THAM KHẢO</span><strong>{data.hours}</strong></div>
      <p className="building-disclaimer">{data.hoursNote}</p>
      <p className="building-welcome-quote">“{data.message}”</p>
    </div>
  );
}

export function CanteenPanel() {
  return (
    <div className="building-panel canteen-panel">
      <p>Chọn món bên dưới để xem giá, thời gian và năng lượng nhận được trước khi xác nhận.</p>
    </div>
  );
}

export function DormitoryPanel({ data, accommodation }: { data: DormitoryData; accommodation: Accommodation }) {
  return (
    <div className="building-panel dormitory-panel">
      <div className="building-artwork dormitory-artwork" aria-hidden="true">
        <span className="dorm-art-roof" /><span className="dorm-art-windows" /><span className="dorm-art-door" />
      </div>
      <div className="accommodation-card"><span>LỰA CHỌN CHỖ Ở CỦA BẠN</span><strong>{accommodation === "dormitory" ? "Ký túc xá" : "Phòng trọ"}</strong><p>{data.accommodationDescriptions[accommodation]}</p></div>
      <p>{data.introduction}</p>
      <p className="building-welcome-quote">“{data.message}”</p>
      <p className="building-disclaimer">Thông tin chỉ mang tính giới thiệu; chưa có hoạt động nghỉ ngơi.</p>
    </div>
  );
}

export function ClubPanel() {
  return (
    <div className="building-panel club-panel">
      <p>Chọn một buổi sinh hoạt bên dưới. Đây là hoạt động đơn lẻ, chưa có hệ thống thành viên.</p>
    </div>
  );
}
