import type { AssessmentKind, AssessmentQuestion, CourseDefinition } from "../types/academic";

const calculusQuestions: readonly AssessmentQuestion[] = [
  {
    id: "calculus-q1",
    prompt: "Đạo hàm của hàm số f(x) = x² là gì?",
    options: ["x", "2x", "x²", "2"],
    answerIndex: 1,
    explanation: "Theo quy tắc lũy thừa, đạo hàm của xⁿ là n·xⁿ⁻¹.",
  },
  {
    id: "calculus-q2",
    prompt: "Giới hạn của (x² − 1)/(x − 1) khi x tiến tới 1 bằng bao nhiêu?",
    options: ["0", "1", "2", "Không tồn tại"],
    answerIndex: 2,
    explanation: "Phân tích x² − 1 = (x − 1)(x + 1), nên giới hạn bằng 2.",
  },
  {
    id: "calculus-q3",
    prompt: "Một nguyên hàm của 3x² là gì?",
    options: ["x³ + C", "6x + C", "3x³ + C", "x² + C"],
    answerIndex: 0,
    explanation: "Đạo hàm của x³ là 3x², vì vậy một nguyên hàm là x³ + C.",
  },
  {
    id: "calculus-q4",
    prompt: "Hàm số f(x) = x² có giá trị nhỏ nhất trên R tại đâu?",
    options: ["x = −1", "x = 0", "x = 1", "Không có giá trị nhỏ nhất"],
    answerIndex: 1,
    explanation: "Vì x² ≥ 0 với mọi x và bằng 0 tại x = 0.",
  },
  {
    id: "calculus-q5",
    prompt: "Đạo hàm của sin(x) là gì?",
    options: ["−sin(x)", "cos(x)", "−cos(x)", "tan(x)"],
    answerIndex: 1,
    explanation: "Công thức đạo hàm cơ bản: (sin x)' = cos x.",
  },
  {
    id: "calculus-q6",
    prompt: "Nếu f'(x) > 0 trên một khoảng thì f thường có tính chất nào trên khoảng đó?",
    options: ["Đồng biến", "Nghịch biến", "Luôn bằng 0", "Không xác định"],
    answerIndex: 0,
    explanation: "Đạo hàm dương trên một khoảng là dấu hiệu hàm số đồng biến trên khoảng ấy.",
  },
];

const algebraQuestions: readonly AssessmentQuestion[] = [
  {
    id: "algebra-q1",
    prompt: "Định thức của ma trận [[1, 2], [3, 4]] bằng bao nhiêu?",
    options: ["−2", "2", "10", "−10"],
    answerIndex: 0,
    explanation: "Định thức là 1·4 − 2·3 = −2.",
  },
  {
    id: "algebra-q2",
    prompt: "Hai vectơ khác không vuông góc khi tích vô hướng của chúng bằng bao nhiêu?",
    options: ["1", "−1", "0", "Tổng độ dài"],
    answerIndex: 2,
    explanation: "Hai vectơ vuông góc khi tích vô hướng bằng 0.",
  },
  {
    id: "algebra-q3",
    prompt: "Ma trận đơn vị 2×2 có các phần tử trên đường chéo chính là gì?",
    options: ["0", "1", "−1", "2"],
    answerIndex: 1,
    explanation: "Ma trận đơn vị có 1 trên đường chéo chính và 0 ở vị trí khác.",
  },
  {
    id: "algebra-q4",
    prompt: "Nghiệm của hệ x + y = 5, x − y = 1 có x bằng bao nhiêu?",
    options: ["1", "2", "3", "4"],
    answerIndex: 2,
    explanation: "Cộng hai phương trình được 2x = 6, suy ra x = 3.",
  },
  {
    id: "algebra-q5",
    prompt: "Một tập hợp các vectơ độc lập tuyến tính có đặc điểm nào?",
    options: ["Một vectơ là tổ hợp tuyến tính của các vectơ còn lại", "Chỉ có vectơ không", "Không vectơ nào là tổ hợp của các vectơ còn lại", "Mọi vectơ đều bằng nhau"],
    answerIndex: 2,
    explanation: "Tính độc lập tuyến tính nghĩa là không vectơ nào biểu diễn được từ các vectơ còn lại.",
  },
  {
    id: "algebra-q6",
    prompt: "Hạng của ma trận không thể lớn hơn giá trị nào?",
    options: ["Tổng số hàng và cột", "Số hàng hoặc số cột nhỏ hơn", "Định thức", "Tổng các phần tử"],
    answerIndex: 1,
    explanation: "Hạng ma trận không vượt quá min(số hàng, số cột).",
  },
];

const physicsQuestions: readonly AssessmentQuestion[] = [
  {
    id: "physics-q1",
    prompt: "Đơn vị SI của lực là gì?",
    options: ["Joule", "Newton", "Watt", "Pascal"],
    answerIndex: 1,
    explanation: "Lực được đo bằng Newton (N) trong hệ SI.",
  },
  {
    id: "physics-q2",
    prompt: "Theo định luật II Newton, lực tổng hợp bằng gì?",
    options: ["m/a", "m·a", "m + a", "a/m"],
    answerIndex: 1,
    explanation: "Định luật II Newton viết dưới dạng vectơ: F = m·a.",
  },
  {
    id: "physics-q3",
    prompt: "Một vật đi được 100 m trong 20 s. Tốc độ trung bình là bao nhiêu?",
    options: ["2 m/s", "5 m/s", "20 m/s", "2000 m/s"],
    answerIndex: 1,
    explanation: "Tốc độ trung bình bằng quãng đường chia thời gian: 100/20 = 5 m/s.",
  },
  {
    id: "physics-q4",
    prompt: "Đơn vị SI của công cơ học là gì?",
    options: ["Newton", "Joule", "Ampere", "Kelvin"],
    answerIndex: 1,
    explanation: "Công và năng lượng được đo bằng Joule (J).",
  },
  {
    id: "physics-q5",
    prompt: "Một điện trở 2 Ω có dòng điện 3 A chạy qua. Hiệu điện thế là bao nhiêu?",
    options: ["1.5 V", "5 V", "6 V", "9 V"],
    answerIndex: 2,
    explanation: "Theo định luật Ohm, U = I·R = 3·2 = 6 V.",
  },
  {
    id: "physics-q6",
    prompt: "Nếu bỏ qua lực cản, vật rơi tự do gần mặt đất có gia tốc hướng nào?",
    options: ["Lên trên", "Nằm ngang", "Hướng xuống", "Không có gia tốc"],
    answerIndex: 2,
    explanation: "Gia tốc trọng trường có phương thẳng đứng và chiều hướng xuống.",
  },
];

const programmingQuestions: readonly AssessmentQuestion[] = [
  {
    id: "programming-q1",
    prompt: "Trong hầu hết ngôn ngữ lập trình, vòng lặp for thường dùng để làm gì?",
    options: ["Lặp lại một khối lệnh", "Xóa bộ nhớ", "Tạo mạng Internet", "Dịch văn bản"],
    answerIndex: 0,
    explanation: "Vòng lặp for thực hiện một khối lệnh nhiều lần theo điều kiện hoặc số lần xác định.",
  },
  {
    id: "programming-q2",
    prompt: "Biểu thức 7 % 3 thường trả về giá trị nào?",
    options: ["1", "2", "2.33", "21"],
    answerIndex: 0,
    explanation: "Toán tử % lấy phần dư của phép chia nguyên; 7 chia 3 dư 1.",
  },
  {
    id: "programming-q3",
    prompt: "Một biến dùng để làm gì trong chương trình?",
    options: ["Lưu trữ một giá trị", "Tăng tốc Internet", "In mọi tệp", "Tắt hệ điều hành"],
    answerIndex: 0,
    explanation: "Biến là tên đại diện cho vùng lưu trữ dữ liệu mà chương trình có thể sử dụng.",
  },
  {
    id: "programming-q4",
    prompt: "Trong nhiều ngôn ngữ, chỉ số đầu tiên của mảng thường là bao nhiêu?",
    options: ["−1", "0", "1", "10"],
    answerIndex: 1,
    explanation: "Nhiều ngôn ngữ phổ biến dùng chỉ số bắt đầu từ 0.",
  },
  {
    id: "programming-q5",
    prompt: "Cấu trúc if/else được dùng chủ yếu để làm gì?",
    options: ["Rẽ nhánh theo điều kiện", "Lặp vô hạn", "Sắp xếp tệp", "Khai báo mạng"],
    answerIndex: 0,
    explanation: "if/else chọn nhánh lệnh dựa trên việc điều kiện đúng hay sai.",
  },
  {
    id: "programming-q6",
    prompt: "Nếu một hàm cần trả kết quả về nơi gọi, từ khóa nào thường được dùng?",
    options: ["return", "repeat", "break-all", "import"],
    answerIndex: 0,
    explanation: "return kết thúc hàm và gửi giá trị trả về cho nơi gọi hàm.",
  },
];

const physicalEducationQuestions: readonly AssessmentQuestion[] = [
  {
    id: "physical-education-q1",
    prompt: "Khởi động trước khi vận động giúp ích gì?",
    options: ["Chuẩn bị cơ thể và giảm nguy cơ chấn thương", "Làm cơ thể mất nước ngay lập tức", "Thay thế hoàn toàn việc tập luyện", "Không có tác dụng"],
    answerIndex: 0,
    explanation: "Khởi động nhẹ giúp cơ thể chuẩn bị cho hoạt động vận động.",
  },
  {
    id: "physical-education-q2",
    prompt: "Khi vận động kéo dài, lựa chọn nào hỗ trợ bù nước phù hợp?",
    options: ["Uống nước từng ngụm phù hợp", "Không uống nước cả ngày", "Chỉ uống nước ngọt có ga", "Uống thật nhiều cùng lúc"],
    answerIndex: 0,
    explanation: "Bổ sung nước phù hợp trong và sau vận động giúp duy trì cân bằng nước.",
  },
  {
    id: "physical-education-q3",
    prompt: "Nguyên tắc an toàn hợp lý khi mới tập một bài thể lực là gì?",
    options: ["Tăng cường độ từ từ", "Tập tối đa ngay buổi đầu", "Bỏ qua dấu hiệu đau bất thường", "Không cần nghỉ"],
    answerIndex: 0,
    explanation: "Tăng cường độ dần dần giúp cơ thể thích nghi an toàn hơn.",
  },
  {
    id: "physical-education-q4",
    prompt: "Thời gian nghỉ giữa các hiệp vận động có thể giúp gì?",
    options: ["Cơ thể hồi phục một phần", "Xóa bỏ mọi mệt mỏi vĩnh viễn", "Thay thế giấc ngủ", "Không tạo khác biệt nào"],
    answerIndex: 0,
    explanation: "Nghỉ ngắn phù hợp giúp cơ thể hồi phục giữa các lượt vận động.",
  },
  {
    id: "physical-education-q5",
    prompt: "Nếu cảm thấy chóng mặt khi tập, nên làm gì trước tiên?",
    options: ["Dừng lại, nghỉ và báo người hướng dẫn", "Cố tập nhanh hơn", "Bỏ qua triệu chứng", "Chạy thêm một vòng"],
    answerIndex: 0,
    explanation: "Dừng vận động và nghỉ an toàn là lựa chọn phù hợp khi có triệu chứng bất thường.",
  },
  {
    id: "physical-education-q6",
    prompt: "Tập luyện đều đặn với cường độ phù hợp thường có lợi cho điều gì?",
    options: ["Sức khỏe thể chất", "Điểm số tự động", "Tăng chiều cao tức thì", "Thay thế mọi bữa ăn"],
    answerIndex: 0,
    explanation: "Vận động phù hợp và đều đặn góp phần hỗ trợ sức khỏe thể chất.",
  },
];

export const COURSES: readonly CourseDefinition[] = [
  { id: "calculus", code: "MATH101", credits: 3, academicYear: 1, semester: 1, timetableReference: "calculus", questions: calculusQuestions },
  { id: "algebra", code: "MATH102", credits: 3, academicYear: 1, semester: 1, timetableReference: "algebra", questions: algebraQuestions },
  { id: "physics", code: "PHYS101", credits: 3, academicYear: 1, semester: 1, timetableReference: "physics", questions: physicsQuestions },
  { id: "programming", code: "COMP101", credits: 3, academicYear: 1, semester: 1, timetableReference: "programming", questions: programmingQuestions },
  { id: "physical-education", code: "PE101", credits: 2, academicYear: 1, semester: 1, timetableReference: "physical-education", questions: physicalEducationQuestions },
];

export const ASSESSMENT_RULES: Readonly<Record<AssessmentKind, {
  label: string;
  weight: number;
  questionCount: number;
  timeLimitSeconds: number;
  gameDurationMinutes: number;
  knowledgeScale: number;
}>> = {
  coursework: { label: "Bài tập quá trình", weight: 0.3, questionCount: 3, timeLimitSeconds: 0, gameDurationMinutes: 45, knowledgeScale: 0.75 },
  midterm: { label: "Thi giữa kỳ", weight: 0.2, questionCount: 5, timeLimitSeconds: 180, gameDurationMinutes: 90, knowledgeScale: 1.1 },
  final: { label: "Thi cuối kỳ", weight: 0.5, questionCount: 5, timeLimitSeconds: 300, gameDurationMinutes: 120, knowledgeScale: 1.5 },
};

export const TEACHING_WEEKS = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14] as const;
