import type { BuildingData, BuildingId } from "../types/buildings";

export const BUILDING_DATA = {
  gate: {
    id: "gate",
    title: "Cổng trường",
    category: "ĐẠI HỌC BÁCH KHOA HÀ NỘI",
    welcome: "Chào mừng bạn đến với nơi GPA là niềm tin, deadline là động lực.",
    introduction: "Đại học Bách khoa Hà Nội là điểm khởi đầu cho hành trình học tập và khám phá của bạn.",
    information: [
      "Chào mừng tân sinh viên đến với khuôn viên Bách Khoa.",
      "Bản đồ trong game được hư cấu hóa, không mô tả chính xác vị trí thực tế.",
    ],
  },
  hall: {
    id: "hall",
    title: "Giảng đường",
    category: "LỊCH HỌC MẪU",
    courses: ["Giải tích", "Đại số", "Vật lý", "Nhập môn lập trình", "Giáo dục thể chất"],
    timetable: [
      { id: "calculus", day: "Thứ Hai", time: "08:00", course: "Giải tích" },
      { id: "algebra", day: "Thứ Ba", time: "10:00", course: "Đại số" },
      { id: "physics", day: "Thứ Tư", time: "07:00", course: "Vật lý" },
      { id: "programming", day: "Thứ Năm", time: "13:00", course: "Nhập môn lập trình" },
      { id: "physical-education", day: "Thứ Sáu", time: "09:00", course: "Giáo dục thể chất" },
      { id: "saturday-free", day: "Thứ Bảy", time: "—", course: "Tự do" },
      { id: "sunday-rest", day: "Chủ Nhật", time: "—", course: "Nghỉ ngơi" },
    ],
  },
  library: {
    id: "library",
    title: "Thư viện Tạ Quang Bửu",
    category: "KHÔNG GIAN HỌC TẬP",
    introduction: "Một điểm hẹn yên tĩnh trong khuôn viên, với nhiều tầng sách và góc ngồi tập trung.",
    hours: "07:00 – 22:00",
    hoursNote: "Giờ tham khảo trong game, không phải giờ hoạt động chính thức.",
    message: "Nơi sinh viên tìm thấy tri thức, ổ cắm và đôi khi là cả sự tuyệt vọng.",
  },
  canteen: {
    id: "canteen",
    title: "Căng tin",
    category: "THỰC ĐƠN THAM KHẢO",
    menu: [
      { id: "fried-rice", name: "Cơm rang", price: 30000, illustration: "rice" },
      { id: "stir-fried-noodles", name: "Mì xào", price: 25000, illustration: "noodles" },
      { id: "banh-mi", name: "Bánh mì", price: 20000, illustration: "bread" },
      { id: "iced-tea", name: "Trà đá", price: 5000, illustration: "tea" },
    ],
  },
  dorm: {
    id: "dorm",
    title: "Ký túc xá",
    category: "NƠI Ở CỦA SINH VIÊN",
    accommodationDescriptions: {
      dormitory: "Bạn đã chọn Ký túc xá khi tạo nhân vật.",
      rental: "Bạn đã chọn Phòng trọ khi tạo nhân vật; khu ký túc xá chỉ là điểm tham quan.",
    },
    introduction: "Một lựa chọn chỗ ở thân quen của sinh viên, nơi những câu chuyện cùng phòng luôn phong phú.",
    message: "Nơi bạn tiết kiệm tiền thuê nhà nhưng không chắc tiết kiệm được giấc ngủ.",
  },
  club: {
    id: "club",
    title: "Khu vực câu lạc bộ",
    category: "THỬ TÌM MỘT SỞ THÍCH MỚI",
    clubs: [
      { id: "computer", name: "CLB Tin học", description: "Chia sẻ niềm vui với máy tính và những dòng code.", icon: "01" },
      { id: "robotics", name: "CLB Robotics", description: "Ý tưởng cơ khí, cảm biến và robot.", icon: "⚙" },
      { id: "english", name: "CLB Tiếng Anh", description: "Luyện giao tiếp qua những buổi sinh hoạt.", icon: "A" },
      { id: "music", name: "CLB Âm nhạc", description: "Gặp gỡ những người bạn yêu âm nhạc.", icon: "♫" },
      { id: "sports", name: "CLB Thể thao", description: "Vận động và cổ vũ tinh thần đồng đội.", icon: "★" },
    ],
  },
} satisfies Record<BuildingId, BuildingData>;
