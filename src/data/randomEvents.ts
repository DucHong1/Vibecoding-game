import { GAME_DAY_MINUTES } from "./gameTime";
import type {
  EventChoiceDefinition,
  EventEffects,
  RandomEventDefinition,
} from "../types/event";

const noEffects: EventEffects = {
  money: 0,
  energy: 0,
  health: 0,
  mental: 0,
  knowledge: 0,
  timeMinutes: 0,
};

function choice(
  id: string,
  label: string,
  effects: Partial<EventEffects>,
  resultMessage: string,
  followUpEventId?: string,
): EventChoiceDefinition {
  return {
    id,
    label,
    effects: { ...noEffects, ...effects },
    resultMessage,
    ...(followUpEventId ? { followUpEventId } : {}),
  };
}

function event(
  id: string,
  title: string,
  description: string,
  category: RandomEventDefinition["category"],
  rarity: RandomEventDefinition["rarity"],
  choices: readonly EventChoiceDefinition[],
  triggerConditions: RandomEventDefinition["triggerConditions"] = {},
  maximumOccurrences = 2,
): RandomEventDefinition {
  return {
    id,
    title,
    description,
    category,
    rarity,
    triggerConditions,
    choices,
    cooldownMinutes: 4 * GAME_DAY_MINUTES,
    maximumOccurrences,
  };
}

export const RANDOM_EVENTS: readonly RandomEventDefinition[] = [
  event("wallet-sos", "Ví tiền phát tín hiệu SOS", "Bạn mở ví ra và nhận thấy số tiền còn lại đang ít đến mức báo động. Cái ví im lặng, nhưng ánh mắt nó thì không.", "financial", "common", [
    choice("save-more", "Tiết kiệm tối đa", { mental: 3 }, "Bạn lập tức chuyển sang chế độ chi tiêu có kế hoạch. Mì gói cũng được tính là một kế hoạch."),
    choice("ask-family", "Nhắn tin xin gia đình hỗ trợ", { money: 100000 }, "Gia đình gửi bạn 100.000 VNĐ kèm lời dặn: nhớ ăn uống tử tế."),
    choice("ignore-wallet", "Mặc kệ cuộc đời", { mental: -5 }, "Bạn đóng ví lại. Vấn đề tài chính chưa biến mất, nhưng ít nhất cái ví đã im."),
  ], { maximumMoney: 200000 }),
  event("roommate-transfer", "Bạn cùng phòng nhờ chuyển khoản", "Bạn cùng phòng nhờ chuyển hộ một khoản tiền. Gương mặt bạn ấy chân thành, còn nội dung tin nhắn thì hơi ngắn.", "financial", "common", [
    choice("transfer", "Chuyển tiền", { money: -50000, mental: 2 }, "Bạn đã chuyển 50.000 VNĐ. Tình bạn vẫn ổn, số dư thì cần thời gian hồi phục."),
    choice("decline-transfer", "Từ chối lịch sự", { mental: -1 }, "Bạn từ chối nhẹ nhàng. Hai bên vẫn nói chuyện bình thường, chỉ có không khí hơi im vài giây."),
    choice("ask-reason", "Hỏi rõ lý do", {}, "Hóa ra bạn ấy nhờ chuyển hộ tiền mua giấy vệ sinh. Câu chuyện kết thúc bằng một cái gật đầu đầy tính đồng đội."),
  ]),
  event("discount-food", "Săn được đồ ăn giảm giá", "Một món ăn đang giảm giá đúng lúc bạn đi ngang qua. Đây có thể là định mệnh, hoặc chỉ là tờ áp phích.", "financial", "uncommon", [
    choice("buy-discount", "Mua ngay", { money: -15000, energy: 10 }, "Bạn mua được món ăn giảm giá. Ví nhẹ đi, năng lượng có thêm lý do để ở lại."),
    choice("skip-discount", "Không mua", {}, "Bạn đi tiếp, giữ được tiền và cả quyền tự hào vì không mua theo cảm xúc."),
  ]),
  event("surprise-quiz", "Giảng viên thông báo kiểm tra đột xuất", "Thông báo vừa xuất hiện trên lớp: sẽ có một bài kiểm tra ngắn. Cả phòng đồng loạt nhìn nhau như vừa nghe tiếng boss cuối.", "academic", "uncommon", [
    choice("cram-now", "Ôn tập ngay", { knowledge: 5, energy: -10 }, "Bạn tranh thủ ôn nhanh. Não bộ đã nhận được bản cập nhật, pin thì giảm một vạch."),
    choice("try-challenge", "Chấp nhận thử thách", { knowledge: 2, mental: -3 }, "Bạn quyết định bình tĩnh làm bài. Tinh thần hơi căng nhưng vẫn còn trong vùng kiểm soát."),
    choice("skip-quiz", "Bỏ qua", { knowledge: -1, mental: 2 }, "Bạn tạm gác việc ôn tập. Tinh thần đỡ căng, kiến thức hụt nhẹ; không có điểm số nào bị sửa."),
  ], { minimumWeek: 1, maximumWeek: 14 }),
  event("deadline-near", "Deadline đang đến gần", "Danh sách việc cần làm vừa nhắc bạn rằng deadline không tự biến mất chỉ vì bạn không mở danh sách.", "academic", "common", [
    choice("work-now", "Làm bài ngay", { knowledge: 5, energy: -15 }, "Bạn bắt tay vào làm và hoàn thành được một phần đáng kể. Năng lượng gửi đơn xin nghỉ phép."),
    choice("ask-friend", "Xin bạn hỗ trợ", { mental: 3, money: -20000 }, "Bạn nhờ bạn góp ý bài làm, đổi lại một cốc nước và lời cảm ơn thật lòng."),
    choice("delay-work", "Trì hoãn", { mental: -5 }, "Bạn trì hoãn thêm một chút. Deadline cũng vừa tiến gần thêm một chút."),
  ], { requiresPendingDeadline: true }),
  event("study-notes", "Bạn cùng lớp gửi tài liệu ôn tập", "Một người bạn gửi bộ tài liệu ôn tập và nhắn: “Mình lọc ý chính rồi đó.” Tin nhắn này đáng được trân trọng.", "academic", "common", [
    choice("read-notes", "Đọc tài liệu", { knowledge: 6, energy: -5 }, "Bạn đọc được vài ý hữu ích. Năng lượng giảm nhẹ, kiến thức tăng vừa đẹp."),
    choice("save-notes", "Lưu lại để sau", {}, "Tài liệu đã được lưu. Thư mục “Học sau” của bạn lại có thêm một thành viên."),
  ], { minimumWeek: 2 }),
  event("sudden-sleepiness", "Cơn buồn ngủ bất ngờ", "Mí mắt bắt đầu nặng như đang mang theo toàn bộ giáo trình. Bạn vẫn còn vài lựa chọn.", "health", "common", [
    choice("water-and-rest", "Uống nước và nghỉ ngắn", { energy: 5, mental: 2 }, "Bạn uống nước, nghỉ một nhịp và quay lại tỉnh táo hơn đôi chút."),
    choice("keep-studying", "Cố gắng học tiếp", { knowledge: 2, energy: -8 }, "Bạn cố học thêm một phần. Kiến thức nhích lên, năng lượng nhắc bạn đừng lạm dụng."),
  ], { maximumEnergy: 70 }),
  event("rain-after-class", "Trời mưa đúng lúc tan học", "Mưa bắt đầu rơi đúng lúc bạn vừa ra khỏi lớp. Thời tiết có vẻ cũng biết chọn thời điểm.", "campus", "common", [
    choice("run-home", "Chạy về", { energy: -5 }, "Bạn chạy một mạch về nơi trú. Tóc có thể hơi ướt, năng lượng cũng vậy theo nghĩa bóng."),
    choice("buy-raincoat", "Mua áo mưa", { money: -15000 }, "Bạn mua áo mưa và về an toàn. Khoản chi này ít nhất có lý do rõ ràng."),
    choice("wait-rain", "Chờ mưa tạnh", { timeMinutes: 30, mental: 2 }, "Bạn đợi mưa dịu xuống. Mưa tạnh, kế hoạch trong ngày chỉ trễ một chút."),
  ]),
  event("overloaded-day", "Một ngày quá tải", "Việc học, tin nhắn và lịch hẹn cùng xuất hiện một lúc. Não bộ đang hiện thông báo “quá nhiều tab”.", "health", "uncommon", [
    choice("take-a-break", "Nghỉ ngơi", { energy: 10, knowledge: -1 }, "Bạn nghỉ một lát để hồi sức. Một chi tiết nhỏ có thể phải xem lại sau."),
    choice("push-through", "Tiếp tục cố gắng", { knowledge: 3, mental: -8 }, "Bạn xử lý thêm được một việc, nhưng tinh thần cũng cần được nạp lại."),
  ], { maximumMental: 65 }),
  event("late-night-food", "Bạn rủ đi ăn đêm", "Một người bạn nhắn: “Đi ăn chút không?” Câu hỏi ngắn, nhưng ảnh hưởng tới ví tiền thì có thể dài.", "social", "common", [
    choice("go-eat", "Đi ăn", { money: -30000, mental: 8, energy: -5 }, "Bạn có một bữa ăn vui vẻ cùng bạn. Ví nhẹ hơn, tinh thần ấm hơn."),
    choice("decline-food", "Từ chối", { mental: -1 }, "Bạn từ chối vì cần nghỉ. Hai người hẹn dịp khác, không ai bị block."),
    choice("reschedule-food", "Hẹn hôm khác", { mental: 2 }, "Bạn hẹn hôm khác và nhận lại một tin nhắn “chốt kèo nhé”."),
  ]),
  {
    ...event("group-study", "Nhóm bài tập đang họp", "Nhóm đang bàn cách chia bài tập. Mọi người đều có mặt, kể cả người chỉ bật mic để nói “mình nghe rõ”.", "academic", "uncommon", [
      choice("join-seriously", "Tham gia nghiêm túc", { knowledge: 5, mental: -3 }, "Bạn tập trung trao đổi và nắm rõ phần việc. Nhóm trưởng ghi nhận sự có mặt của bạn.", "group-member-issue"),
      choice("share-idea", "Đóng góp ý tưởng", { knowledge: 3, mental: 3 }, "Ý tưởng của bạn giúp nhóm tháo gỡ được một nút thắt."),
      choice("skip-meeting", "Không tham gia", { mental: -5 }, "Bạn bỏ lỡ buổi họp và cần đọc lại tin nhắn nhóm sau đó."),
    ]),
    cooldownMinutes: 5 * GAME_DAY_MINUTES,
  },
  event("old-friend-visits", "Bạn cũ bất ngờ ghé thăm", "Một người bạn cũ xuất hiện ở gần trường. Hai người có rất nhiều chuyện để kể và không ít chuyện để cười.", "social", "uncommon", [
    choice("chat-friend", "Đi trò chuyện", { mental: 10, timeMinutes: 30 }, "Buổi trò chuyện giúp tinh thần nhẹ nhàng hơn. Ba mươi phút trôi qua nhanh như một đoạn video ngắn."),
    choice("continue-work", "Tiếp tục công việc", { knowledge: 2 }, "Bạn hoàn thành thêm một việc rồi nhắn hẹn bạn cũ lần tới."),
  ]),
  event("library-socket-taken", "Ổ cắm thư viện đã có chủ", "Bạn tìm được một chỗ ngồi đẹp, rồi phát hiện ổ cắm đã có chủ. Trận chiến giành điện bắt đầu.", "campus", "common", [
    choice("find-another-seat", "Tìm chỗ khác", { mental: -1 }, "Bạn chuyển sang chỗ khác. Không hoàn hảo, nhưng máy tính vẫn còn pin."),
    choice("wait-turn", "Chờ đến lượt", { timeMinutes: 15 }, "Bạn chờ một lúc rồi cũng có chỗ sạc."),
    choice("ask-for-socket", "Mượn ổ cắm từ bạn khác", { mental: 2 }, "Bạn hỏi lịch sự và được chia sẻ ổ cắm. Tình người vẫn còn, pin cũng vậy."),
  ]),
  event("computer-freeze", "Máy tính bất ngờ bị treo", "Con trỏ đứng im, quạt máy quay đều. Máy tính đang suy nghĩ về những quyết định cuộc đời.", "campus", "common", [
    choice("restart-computer", "Khởi động lại", { timeMinutes: 15, mental: -2 }, "Máy khởi động lại sau một lúc. Bạn mất ít thời gian và thêm một chút kiên nhẫn."),
    choice("calm-troubleshooting", "Bình tĩnh xử lý", { knowledge: 2, mental: 1 }, "Bạn thử xử lý từng bước và máy hoạt động trở lại. Bình tĩnh đúng là một kỹ năng."),
  ]),
  event("canteen-crowded", "Căng tin hôm nay quá đông", "Hàng người trước quầy dài đến mức bạn bắt đầu tự hỏi liệu đây có phải một môn học thực hành.", "campus", "common", [
    choice("queue-up", "Xếp hàng", { timeMinutes: 20 }, "Bạn kiên nhẫn xếp hàng. Món ăn cuối cùng cũng tới lượt bạn."),
    choice("choose-other-food", "Chọn món khác", { money: -20000, energy: 10 }, "Bạn chọn món khác nhanh hơn. Năng lượng được bổ sung, ví tiền vừa nhắc khẽ."),
    choice("leave-canteen", "Rời đi", { mental: -2 }, "Bạn rời căng tin để tìm phương án khác. Hàng người vẫn tiếp tục dài ra."),
  ]),
  event("tomorrow-deadline", "Bạn vừa phát hiện ngày mai có deadline", "Bạn nhìn lịch và thấy deadline ngày mai. Có vẻ lịch đã ở đó từ trước, chỉ là hôm nay bạn mới nhìn thấy.", "humor", "uncommon", [
    choice("start-deadline", "Làm ngay", { knowledge: 5, energy: -15, mental: -5 }, "Bạn bắt đầu xử lý ngay. Công việc tiến lên, pin và tinh thần cùng giảm."),
    choice("pray-deadline", "Cầu nguyện", { mental: -3 }, "Bạn cầu nguyện cho một phép màu. Phép màu chưa xác nhận, nhưng deadline thì có."),
    choice("find-assignment", "Tìm lại đề bài", { timeMinutes: 15, mental: 2 }, "Bạn tìm thấy đề bài trong đúng thư mục đã mở ba lần. Tinh thần được cộng điểm vì sự kiên nhẫn."),
  ], { requiresPendingDeadline: true }),
  event("windows-update", "Máy tính quyết định cập nhật Windows", "Thông báo cập nhật xuất hiện đúng lúc bạn đang định làm việc. Máy tính chọn thời điểm rất có cá tính.", "humor", "common", [
    choice("wait-update", "Chờ cập nhật", { timeMinutes: 30, mental: -3 }, "Máy cập nhật xong. Bạn có thêm một phiên bản mới và bớt đi một chút kiên nhẫn."),
    choice("defer-update", "Hoãn cập nhật", {}, "Bạn hoãn cập nhật. Máy tính đồng ý, nhưng sẽ hỏi lại vào lúc khác."),
  ]),
  event("easy-question", "Một người bạn hỏi: “Bài này dễ mà?”", "Bạn cùng lớp nhìn bài tập rồi nói: “Bài này dễ mà?” Câu nói ấy không giúp bài dễ hơn.", "humor", "common", [
    choice("pretend-understand", "Giả vờ hiểu", { mental: -2 }, "Bạn gật đầu đầy tự tin. Nội tâm đang mở một tab tìm kiếm lời giải."),
    choice("ask-from-start", "Hỏi lại từ đầu", { knowledge: 2, mental: 2 }, "Bạn hỏi lại từng bước và hiểu thêm một chút. Không ai bị trừ điểm vì hỏi cả."),
    choice("awkward-laugh", "Cười trừ", { mental: 1 }, "Bạn cười trừ. Tình huống trôi qua, bài tập vẫn ở đó."),
  ]),
  event("tomorrow-test-message", "Bạn nhận được tin nhắn: “Mai kiểm tra nhé!”", "Một tin nhắn vừa xuất hiện trong nhóm lớp. Dấu chấm than cuối câu đang làm việc rất chăm chỉ.", "academic", "uncommon", [
    choice("review-test", "Ôn tập", { knowledge: 5, energy: -10 }, "Bạn ôn lại kiến thức chính. Tinh thần đã sẵn sàng hơn cho ngày mai."),
    choice("confirm-test", "Hỏi lại cho chắc", { timeMinutes: 10 }, "Bạn xác nhận lại lịch kiểm tra. Tin nhắn được trả lời bằng một biểu tượng ngón tay cái."),
    choice("turn-off-phone", "Tắt điện thoại", { mental: 3 }, "Bạn tắt thông báo để nghỉ ngơi. Bài kiểm tra vẫn ở đó, nhưng tiếng rung đã dừng."),
  ], { minimumWeek: 3, maximumWeek: 14 }),
  event("electricity-bill", "Cuối tháng và hóa đơn tiền điện", "Hóa đơn tiền điện vừa được nhắc tới. Quạt, đèn và chiếc máy tính đều đang nhìn bạn.", "financial", "uncommon", [
    choice("pay-electricity", "Thanh toán", { money: -100000, mental: 2 }, "Bạn đã thanh toán phần hóa đơn. Ít nhất việc này không còn nằm trong danh sách chờ."),
    choice("check-usage", "Kiểm tra lại mức tiêu thụ", { knowledge: 2 }, "Bạn xem lại cách dùng điện và tìm được vài chỗ có thể tiết kiệm."),
    choice("pay-later", "Để mai tính", { mental: -3 }, "Bạn để sang mai. Hóa đơn không phản đối, nhưng cũng không biến mất."),
  ], { minimumDay: 20 }),
  {
    ...event("group-member-issue", "Một thành viên nhóm chưa gửi phần việc", "Nhóm trưởng nhắn rằng một phần việc vẫn chưa có. Bạn đã tham gia buổi họp nghiêm túc nên được hỏi ý kiến trước.", "social", "rare", [
      choice("redistribute-work", "Cùng chia lại phần việc", { knowledge: 2, mental: -3 }, "Nhóm thống nhất lại phần việc. Mọi người có kế hoạch rõ ràng hơn, dù vẫn còn chút áp lực."),
      choice("send-reminder", "Nhắn nhắc nhẹ", { mental: 1 }, "Bạn nhắn nhắc lịch sự. Thành viên đó phản hồi và hứa gửi phần việc sớm."),
    ], {}, 1),
    cooldownMinutes: 12 * GAME_DAY_MINUTES,
    chainPrerequisite: { eventId: "group-study", choiceId: "join-seriously" },
  },
];
