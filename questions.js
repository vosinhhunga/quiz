const tin6Questions = [
  {
    id: "tin6_q1",
    prompt: "Thế nào là nghiện chơi game trên mạng?",
    type: "single",
    options: [
      {
        key: "A",
        text: "Là tình trạng dành quá nhiều thời gian vào các trò chơi trên máy tính, trên mạng ảnh hưởng đến cuộc sống hàng ngày.",
      },
      {
        key: "B",
        text: "Là tình trạng chơi game liên tục không kiểm soát được, dù biết điều này đang tổn hại đến sức khỏe của chúng.",
      },
      {
        key: "C",
        text: "Tiếp tục hoặc chơi game ngày càng nhiều, bất chấp sự xuất hiện của những hậu quả tiêu cực.",
      },
      { key: "D", text: "Tất cả các đáp án trên." },
    ],
    correctKeys: ["D"],
  },
  {
    id: "tin6_q2",
    prompt:
      "Phương án nào sau đây không phải là quy tắc an toàn khi sử dụng Internet?",
    type: "single",
    options: [
      { key: "A", text: "Giữ an toàn thông tin cá nhân và gia đình." },
      {
        key: "B",
        text: "Không được một mình gặp gỡ người mà em chỉ mới quen qua mạng.",
      },
      {
        key: "C",
        text: "Im lặng, không chia sẻ với gia đình khi bị đe dọa, bắt nạt qua mạng.",
      },
      {
        key: "D",
        text: "Đừng chấp nhận các lời mời vào các nhóm trên mạng mà em không biết.",
      },
    ],
    correctKeys: ["C"],
  },
  {
    id: "tin6_q3",
    prompt:
      "Minh thấy rằng gần đây máy tính của bạn ấy chạy chậm hơn. Bạn ấy nghi ngờ rằng có điều gì đó không ổn với máy tính của mình. Khi mở các ổ đĩa Minh thấy có những Folder mờ và những shortcut. Điều gì có thể đã xảy ra và bạn ấy nên làm gì?",
    type: "single",
    options: [
      { key: "A", text: "Máy tính của Minh có thể bị nhiễm virus." },
      { key: "B", text: "Máy tính của Minh bị người lạ truy cập." },
      { key: "C", text: "Máy tính của Minh bị hỏng ổ cứng." },
      { key: "D", text: "Máy tính của Minh bị lỗi phần mềm." },
    ],
    correctKeys: ["A"],
  },
  {
    id: "tin6_q4",
    prompt:
      "Bạn của em nói cho em biết một số thông tin riêng tư không tốt về một bạn khác cùng lớp. Em nên làm gì?",
    type: "single",
    options: [
      {
        key: "A",
        text: "Bỏ qua không để ý vỉ thông tin đó có thể không đúng, nếu đúng thì cũng không nên xâm phạm vào những thông tin riêng tư của bạn.",
      },
      {
        key: "B",
        text: "Đăng thông tin đó lên mạng nhưng giới hạn chì để bạn bè đọc được.",
      },
      {
        key: "C",
        text: "Đi hỏi thêm thông tin, nếu đúng thì sẽ đăng lên mạng cho mọi người biết.",
      },
      {
        key: "D",
        text: "Đăng thông tin đó lên mạng để mọi người đều đọc được.",
      },
    ],
    correctKeys: ["A"],
  },
  {
    id: "tin6_q5",
    prompt:
      "Trong một buổi họp mặt gia đình, một người chú là họ hàng của em đã quay một đoạn phim về em và nói rằng sẽ đưa lên mạng cho mọi người xem. Em không thích hình ảnh của mình bị đưa lên mạng, em có thể làm gì để ngăn cản việc đó?",
    type: "single",
    options: [
      {
        key: "A",
        text: "Cứ để chú ấy đưa lên mạng, nếu có việc gì thì sẽ yêu cầu chú ấy xoá.",
      },
      {
        key: "B",
        text: "Tức giận và to tiếng yêu cầu chú ấy xoá ngay đoạn phim trong máy quay.",
      },
      {
        key: "C",
        text: "Không làm được gì, đoạn phim là của chú ấy quay và chú ấy có quyền sử dụng.",
      },
      {
        key: "D",
        text: "Nói với bố mẹ về sự việc, nhờ bố mẹ nói với chú ấy không được đưa lên mạng mà chỉ để xem lại mỗi khi họp gia đình.",
      },
    ],
    correctKeys: ["D"],
  },
  {
    id: "tin6_q6",
    prompt: "Chọn phương án sai. Khi sử dụng internet, có thể?",
    type: "single",
    options: [
      { key: "A", text: "Bị lôi kéo vào các hoạt động không lành mạnh." },
      { key: "B", text: "Tin tưởng mọi nguồn thông tin trên mạng." },
      { key: "C", text: "Máy tính bị nhiễm virus hay mã độc." },
      { key: "D", text: "Bị lừa đảo hoặc lợi dụng." },
    ],
    correctKeys: ["B"],
  },
  {
    id: "tin6_q7",
    prompt: "Đâu không phải là quy tắc sử dụng Internet an toàn là?",
    type: "single",
    options: [
      { key: "A", text: "Giữ an toàn." },
      { key: "B", text: "Gặp gỡ thường xuyên." },
      { key: "C", text: "Kiểm tra độ tin cậy." },
      { key: "D", text: "Đừng chấp nhận." },
    ],
    correctKeys: ["B"],
  },
  {
    id: "tin6_q8",
    prompt: "Hành động nào sau đây là đúng?",
    type: "single",
    options: [
      { key: "A", text: "Luôn chấp nhận lời mời kết bạn của người lạ." },
      { key: "B", text: "Chia sẻ cho các bạn những video bạo lực." },
      {
        key: "C",
        text: "Đăng thông tin không đúng về một người bạn cùng lớp lên mạng xã hội.",
      },
      {
        key: "D",
        text: "Nói với bố mẹ và thầy cô về việc em bị đe dọa qua mạng.",
      },
    ],
    correctKeys: ["D"],
  },
  {
    id: "tin6_q9",
    prompt: "Em nên sử dụng webcam khi nào?",
    type: "single",
    options: [
      { key: "A", text: "Không bao giờ sử dụng webcam." },
      {
        key: "B",
        text: "Khi nói chuyện với những người em biết trong thế giới thực như bạn học, người thân,...",
      },
      {
        key: "C",
        text: "Khi nói chuyện với những người em chỉ biết qua mạng.",
      },
      { key: "D", text: "Khi nói chuyện với bất kì ai." },
    ],
    correctKeys: ["B"],
  },
  {
    id: "tin6_q10",
    prompt: "Cấu trúc một sơ đồ tư duy gồm?",
    type: "single",
    options: [
      { key: "A", text: "Các ý chi tiết của chủ đề nhánh." },
      {
        key: "B",
        text: "Tên của các chủ đề phụ (triển khai từ ý của chủ đề chính).",
      },
      { key: "C", text: "Tên của chủ đề trung tâm (chủ đề chính)." },
      { key: "D", text: "Cả 3 ý trên." },
    ],
    correctKeys: ["D"],
  },
];

const hoa7Questions = [
  {
    id: "hoa7_q1",
    prompt: "Đơn chất là những chất được tạo nên từ bao nhiêu nguyên tố hóa học?",
    type: "single",
    options: [
      { key: "A", text: "Từ 1 nguyên tố." },
      { key: "B", text: "Từ 2 nguyên tố trở lên." },
      { key: "C", text: "Từ 3 nguyên tố." },
      { key: "D", text: "Từ 4 nguyên tố." },
    ],
    correctKeys: ["A"],
  },
  {
    id: "hoa7_q2",
    prompt: "Điền từ còn thiếu vào chỗ trống: \"Công thức hóa học dùng để biểu diễn cho chất, gồm một hoặc nhiều (1)... của nguyên tố kèm theo (2)... ở phía dưới (3)... kí hiệu hóa học\"",
    type: "single",
    options: [
      { key: "A", text: "(1) kí hiệu hóa học; (2) chỉ số; (3) bên trái." },
      { key: "B", text: "(1) kí hiệu hình học; (2) chỉ số; (3) bên phải." },
      { key: "C", text: "(1) kí hiệu hóa học; (2) chỉ số; (3) bên phải." },
      { key: "D", text: "(1) kí hiệu hình học; (2) chỉ số; (3) bên trái." },
    ],
    correctKeys: ["C"],
  },
  {
    id: "hoa7_q3",
    prompt: "Hoá trị của một nguyên tố là con số biểu thị khả năng liên kết của nguyên tử nguyên tố này với",
    type: "single",
    options: [
      { key: "A", text: "nguyên tử oxygen." },
      { key: "B", text: "nguyên tử hydrogen." },
      { key: "C", text: "nguyên tử của nguyên tố khác." },
      { key: "D", text: "nguyên tử helium." },
    ],
    correctKeys: ["C"],
  },
  {
    id: "hoa7_q4",
    prompt: "Các nguyên tố xếp ở chu kì 3 có số lớp electron trong nguyên tử là?",
    type: "single",
    options: [
      { key: "A", text: "3." },
      { key: "B", text: "4." },
      { key: "C", text: "5." },
      { key: "D", text: "6." },
    ],
    correctKeys: ["A"],
  },
  {
    id: "hoa7_q5",
    prompt: "Liên kết hóa học giữa các nguyên tử oxygen và hydrogen trong phân tử nước được hình thành bằng cách",
    type: "single",
    options: [
      { key: "A", text: "nguyên tử oxygen nhận electron, nguyên tử hydrogen nhường electron." },
      { key: "B", text: "nguyên tử oxygen nhường electron, nguyên tử hydrogen nhận electron." },
      { key: "C", text: "nguyên tử oxygen và nguyên tử hydrogen góp chung electron." },
      { key: "D", text: "nguyên tử oxygen và nguyên tử hydrogen góp chung proton." },
    ],
    correctKeys: ["C"],
  },
  {
    id: "hoa7_q6",
    prompt: "Nhóm hợp chất nào sau đây đều là hợp chất ion?",
    type: "single",
    options: [
      { key: "A", text: "H2S, Na2O." },
      { key: "B", text: "CaO, KCl." },
      { key: "C", text: "CH4, CO2." },
      { key: "D", text: "SO2, NaCl." },
    ],
    correctKeys: ["B"],
  },
  {
    id: "hoa7_q7",
    prompt: "Phát biểu nào sau đây là đúng về chất ion?",
    type: "single",
    options: [
      { key: "A", text: "Chất ion là chất được tạo bởi các ion dương và ion âm." },
      { key: "B", text: "Chất ion dễ bay hơi, kém bền nhiệt." },
      { key: "C", text: "Ở điều kiện thường, chất ion thường ở thể rắn, lỏng, khí." },
      { key: "D", text: "Chất ion không tan được trong nước." },
    ],
    correctKeys: ["A"],
  },
  {
    id: "hoa7_q8",
    prompt: "Trong phân tử Magnesium oxide, có 1 nguyên tử Magnesium liên kết với 1 nguyên tử Oxygen. Biết Oxygen có hóa trị II. Hóa trị của Magnesium bằng",
    type: "single",
    options: [
      { key: "A", text: "II." },
      { key: "B", text: "III." },
      { key: "C", text: "IV." },
      { key: "D", text: "V." },
    ],
    correctKeys: ["A"],
  },
  {
    id: "hoa7_q9",
    prompt: "Phân tử Aluminium Chloride có 1 nguyên tử Aluminium (Aluminium có hóa trị III) liên kết với 3 nguyên tử Chloride (Chloride có hóa trị I). Biểu thức theo quy tắc hóa trị là",
    type: "single",
    options: [
      { key: "A", text: "1 x II = 3 x I." },
      { key: "B", text: "2 x III = 3 x I." },
      { key: "C", text: "1 x III = 3 x I." },
      { key: "D", text: "1 x III = 3 x II." },
    ],
    correctKeys: ["C"],
  },
  {
    id: "hoa7_q10",
    prompt: "Hóa trị của nguyên tố Carbon, nguyên tố Oxygen lần lượt trong phân tử Carbon Oxide(CO)",
    type: "single",
    options: [
      { key: "A", text: "IV; II." },
      { key: "B", text: "IV; III." },
      { key: "C", text: "V; I." },
      { key: "D", text: "II; II." },
    ],
    correctKeys: ["D"],
  },
];

// For backward compatibility and default quiz loading
const questions = tin6Questions;

// Quiz metadata
const defaultQuizzes = [
  {
    id: "tin6-quiz",
    title: "Tin học 6",
    subject: "Tin học",
    className: "Lớp 6",
    questions: tin6Questions,
    isAdmin: false,
  },
  {
    id: "hoa7-quiz",
    title: "Hóa học 7",
    subject: "Hóa học",
    className: "Lớp 7",
    questions: hoa7Questions,
    isAdmin: false,
  },
];
