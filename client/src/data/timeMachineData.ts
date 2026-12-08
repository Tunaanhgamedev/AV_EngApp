export interface StoryChoice {
  labelVi: string;
  labelEn: string;
  nextNodeId: string;
  deltaFuel?: number;
  deltaTrust?: number;
}

export interface StoryNode {
  id: string;
  timestamp: string;
  radioEn: string;
  narrativeVi: string;
  choices?: StoryChoice[];
  ending?: {
    type: 'legend' | 'hero' | 'paradox';
    title: string;
    summary: string;
    xpReward: number;
    gemReward: number;
  };
}

export interface TimeMission {
  id: string;
  year: string;
  location: string;
  title: string;
  role: string;
  avatar: string;
  gradient: string;
  startNodeId: string;
  nodes: Record<string, StoryNode>;
}

export interface HistoricalFigure {
  id: string;
  name: string;
  role: string;
  era: string;
  avatar: string;
  gradient: string;
  greetingEn: string;
  greetingVi: string;
  starterQuestions: string[];
}

export const TIME_MISSIONS: TimeMission[] = [
  {
    id: 'apollo11',
    year: '1969',
    location: 'Houston Control & Mặt Trăng',
    title: 'Apollo 11: Báo Động Đỏ 1202',
    role: 'Kỹ sư hệ thống dẫn đường NASA (GUIDO)',
    avatar: '🚀',
    gradient: 'from-slate-900 via-blue-950 to-indigo-950',
    startNodeId: 'apollo_start',
    nodes: {
      apollo_start: {
        id: 'apollo_start',
        timestamp: 'T-Minus 03:20 trước khi chạm Mặt Trăng',
        radioEn: '"Houston, we have a Program Alarm. It\'s a 1202! Give us a reading on the 1202 program alarm!" — Neil Armstrong',
        narrativeVi: 'Đèn báo lỗi 1202 bất ngờ chớp đỏ liên hồi trong khoang tàu Eagle ở độ cao chỉ còn 10km! Máy tính dẫn đường AGC đang quá tải tác vụ từ radar cập bến. Cả phòng điều khiển nín thở chờ bạn ra quyết định trong 10 giây!',
        choices: [
          {
            labelVi: 'Tin tưởng kiến trúc ưu tiên tác vụ của Margaret Hamilton — Hét lớn "GO!"',
            labelEn: 'Verify priority scheduling & call "WE ARE GO!"',
            nextNodeId: 'apollo_go',
            deltaFuel: -10,
            deltaTrust: 25,
          },
          {
            labelVi: 'Ra lệnh tắt toàn bộ radar hỗ trợ để giảm tải CPU ngay lập tức',
            labelEn: 'Order shutdown of docking radar to free CPU cycles',
            nextNodeId: 'apollo_radar',
            deltaFuel: -15,
            deltaTrust: 5,
          },
          {
            labelVi: 'Hoảng loạn nhấn hủy nhiệm vụ (ABORT) phóng tầng trên quay về quỹ đạo',
            labelEn: 'Trigger immediate ABORT sequence',
            nextNodeId: 'apollo_abort',
            deltaFuel: -30,
            deltaTrust: -40,
          },
        ],
      },
      apollo_go: {
        id: 'apollo_go',
        timestamp: 'T-Minus 01:15 • Độ cao 200 mét',
        radioEn: '"1202 cleared! Wait — we are heading straight toward a boulder field the size of a football stadium! Fuel at 60 seconds!"',
        narrativeVi: 'Tuyệt vời! Cơ chế Executive Priority Scheduling của Margaret Hamilton tự động bỏ qua tác vụ phụ và giữ tàu bay ổn định! Nhưng giờ Armstrong phát hiện bãi đá ngầm khổng lồ ngay điểm hạ cánh, nhiên liệu chỉ còn 60 giây!',
        choices: [
          {
            labelVi: 'Cho phép Armstrong chuyển lái tay bay ngang tìm bãi đáp bằng phẳng',
            labelEn: 'Authorize manual hover override across crater',
            nextNodeId: 'apollo_land_legend',
            deltaFuel: -25,
            deltaTrust: 25,
          },
          {
            labelVi: 'Ép hạ cánh tự động thẳng xuống rìa miệng hố để tiết kiệm xăng',
            labelEn: 'Force immediate autopilot descent',
            nextNodeId: 'apollo_crater_risk',
            deltaFuel: -5,
            deltaTrust: -20,
          },
        ],
      },
      apollo_radar: {
        id: 'apollo_radar',
        timestamp: 'T-Minus 01:30 • Độ cao 400 mét',
        radioEn: '"Radar offline! Computer stabilized, but altitude telemetry is flickering!"',
        narrativeVi: 'CPU nhẹ hẳn nhưng phi hành đoàn mất bớt dữ liệu đo khoảng cách mặt đất. Buzz Aldrin phải đọc tay từng thông số độ cao qua cửa sổ kính!',
        choices: [
          {
            labelVi: 'Phối hợp nhịp nhàng đọc tốc độ rơi bằng tiếng Anh chuẩn xác cho Buzz',
            labelEn: 'Call crisp vertical velocity readouts continuously',
            nextNodeId: 'apollo_land_hero',
            deltaFuel: -20,
            deltaTrust: 15,
          },
        ],
      },
      apollo_abort: {
        id: 'apollo_abort',
        timestamp: 'Mission Aborted',
        radioEn: '"Abort sequence engaged. Eagle returning to Command Module Columbia."',
        narrativeVi: 'Các phi hành gia an toàn quay về quỹ đạo, nhưng giấc mơ bước chân lên Mặt Trăng năm 1969 bị trì hoãn!',
        ending: {
          type: 'paradox',
          title: 'Rẽ Nhánh Lịch Sử: Chuyến Bay Tạm Hoãn',
          summary: 'Bạn đã bảo toàn sinh mạng phi hành đoàn, nhưng bỏ lỡ khoảnh khắc "One giant leap for mankind" năm 1969!',
          xpReward: 70,
          gemReward: 15,
        },
      },
      apollo_crater_risk: {
        id: 'apollo_crater_risk',
        timestamp: 'Touchdown Hazard',
        radioEn: '"Engine shutdown! Tilt angle at 14 degrees on crater slope!"',
        narrativeVi: 'Tàu đáp xuống nghiêng chênh vênh trên sườn đá hố thiên thạch! May mắn khung chân nhện vẫn trụ vững.',
        ending: {
          type: 'hero',
          title: 'Hạ Cánh Thót Tim (Narrow Escape)',
          summary: 'Tàu Eagle chạm đất nghiêng 14 độ nhưng nhiệm vụ vẫn hoàn thành nghẹt thở!',
          xpReward: 120,
          gemReward: 25,
        },
      },
      apollo_land_hero: {
        id: 'apollo_land_hero',
        timestamp: '20/07/1969 • Sea of Tranquility',
        radioEn: '"Contact light! Houston, Tranquility Base here. The Eagle has landed!"',
        narrativeVi: 'Nhờ sự bình tĩnh điều phối thông tin chính xác bằng tiếng Anh hàng không vũ trụ, Eagle đã đáp an toàn chỉ còn 25 giây nhiên liệu!',
        ending: {
          type: 'hero',
          title: 'Anh Hùng Trạm Kiểm Soát NASA',
          summary: 'Bạn giải nguy thành công khi radar tạm tắt và dẫn đường an toàn cho Apollo 11!',
          xpReward: 150,
          gemReward: 35,
        },
      },
      apollo_land_legend: {
        id: 'apollo_land_legend',
        timestamp: '20/07/1969 • Sea of Tranquility',
        radioEn: '"Houston, Tranquility Base here. The Eagle has landed! That\'s one small step for a man..."',
        narrativeVi: 'HOÀN HẢO! Toàn thể trạm kiểm soát Houston vỡ òa trong tiếng reo hò! Bạn đã tái hiện chính xác 100% khoảnh khắc vĩ đại nhất thế kỷ 20!',
        ending: {
          type: 'legend',
          title: 'HUYỀN THOẠI TRANQUILITY BASE (TRUE ENDING)',
          summary: 'Khôi phục lịch sử hoàn mỹ! Bạn hiểu sâu sắc tinh thần bình tĩnh, khoa học phần mềm của Margaret Hamilton & NASA!',
          xpReward: 200,
          gemReward: 50,
        },
      },
    },
  },
  {
    id: 'enigma1941',
    year: '1941',
    location: 'Bletchley Park, Anh Quốc',
    title: 'Hut 8: Bẻ Khóa Cỗ Máy Enigma',
    role: 'Nhà giải mã mật mã học (Codebreaker)',
    avatar: '🕵️',
    gradient: 'from-emerald-950 via-teal-900 to-slate-950',
    startNodeId: 'enigma_start',
    nodes: {
      enigma_start: {
        id: 'enigma_start',
        timestamp: '06:00 AM • Sương mù Bletchley Park',
        radioEn: '"We keep hitting dead ends checking every rotor setting. We need a crib—a predictable phrase!" — Alan Turing',
        narrativeVi: 'Mỗi nửa đêm, hệ thống Enigma lại đổi 158 triệu tỷ tổ hợp phím! Alan Turing đang hoàn thiện cỗ máy Bombe và cần tìm một cụm từ lặp lại cố định ("Crib") trong bức điện để thu hẹp tìm kiếm!',
        choices: [
          {
            labelVi: 'Kiểm tra bản tin dự báo thời tiết lúc 6h sáng: tìm từ "WETTERBERICHT" / "HEIL HITLER"',
            labelEn: 'Exploit daily 6 AM weather report pattern ("WETTER")',
            nextNodeId: 'enigma_crib',
            deltaFuel: 0,
            deltaTrust: 30,
          },
          {
            labelVi: 'Thử vét cạn (Brute-force) bằng tay từng bảng cắm dây plugboard',
            labelEn: 'Manually brute-force plugboard cables',
            nextNodeId: 'enigma_manual',
            deltaFuel: -35,
            deltaTrust: -10,
          },
        ],
      },
      enigma_manual: {
        id: 'enigma_manual',
        timestamp: '11:30 PM • Đã quá nửa đêm',
        radioEn: '"Midnight reset incoming! Our manual combinations were wiped out!"',
        narrativeVi: 'Chỉ thử bằng tay là bất khả thi trước ngưỡng 0 giờ reset! May thay Turing nhắc bạn chuyển ngay sang ý tưởng nhận diện mẫu câu (Crib Analysis) & dùng lỗ hổng Enigma không bao giờ mã hóa 1 chữ cái thành chính nó!',
        choices: [
          {
            labelVi: 'Áp dụng quy luật: Chữ cái không tự mã hóa thành chính nó để loại trừ nhanh',
            labelEn: 'Apply No-Self-Encryption Theorem on the Bombe',
            nextNodeId: 'enigma_crib',
            deltaFuel: -10,
            deltaTrust: 25,
          },
        ],
      },
      enigma_crib: {
        id: 'enigma_crib',
        timestamp: 'T+18 Giờ • Cỗ Máy Bombe Reo Chuông',
        radioEn: '"BINGO! The Bombe halted on Rotor IV-II-V! We have the exact convoy coordinates!"',
        narrativeVi: 'THÀNH CÔNG RỰC RỠ! Bạn đã bẻ khóa toàn bộ điện tín hôm nay và biết rõ vị trí 3 tàu ngầm đối phương. Nhưng quyết định khó khăn nhất tới: nếu đánh chìm cả 3 tàu ngay, đối phương sẽ phát hiện Enigma đã bị giải mã và đổi sang cỗ máy mới!',
        choices: [
          {
            labelVi: 'Chỉ cho máy bay trinh sát bay lượn công khai trước khi tấn công 1 mục tiêu hợp lý',
            labelEn: 'Stage decoy reconnaissance flight to protect the secret',
            nextNodeId: 'enigma_legend',
            deltaTrust: 30,
          },
          {
            labelVi: 'Đánh chìm ồ ạt cả 3 tàu ngay lập tức',
            labelEn: 'Strike all targets immediately without cover story',
            nextNodeId: 'enigma_compromised',
            deltaTrust: -25,
          },
        ],
      },
      enigma_compromised: {
        id: 'enigma_compromised',
        timestamp: '1 Tuần Sau',
        radioEn: '"Signal lost. Enemy changed their entire cipher architecture overnight."',
        narrativeVi: 'Đối phương nghi ngờ và thay đổi hệ thống mật mã khiến công sức bẻ khóa bị gián đoạn nhiều tháng!',
        ending: {
          type: 'hero',
          title: 'Chiến Thắng Ngắn Hạn (Security Leak)',
          summary: 'Bạn phá được mã nhưng làm lộ nguồn tin tình báo ULTRA tối mật.',
          xpReward: 120,
          gemReward: 25,
        },
      },
      enigma_legend: {
        id: 'enigma_legend',
        timestamp: 'Chiến Dịch ULTRA Bí Mật',
        radioEn: '"Brilliant operational security. Enigma remains our invisible shield." — Alan Turing',
        narrativeVi: 'Đỉnh cao trí tuệ! Nguồn tin tình báo được bảo vệ tuyệt mật trong suốt nhiều năm, góp phần rút ngắn chiến tranh và khai sinh kỷ nguyên Khoa học Máy tính!',
        ending: {
          type: 'legend',
          title: 'BẬC THẦY MẬT MÃ HUT 8 (TRUE ENDING)',
          summary: 'Sắc sảo cả toán học lẫn chiến lược tình báo cùng Alan Turing!',
          xpReward: 200,
          gemReward: 50,
        },
      },
    },
  },
];

export const HISTORICAL_FIGURES: HistoricalFigure[] = [
  {
    id: 'turing',
    name: 'Alan Turing',
    role: 'Cha đẻ Khoa học Máy tính & AI',
    era: 'Anh Quốc, 1950',
    avatar: '🧠',
    gradient: 'from-cyan-500 to-blue-700',
    greetingEn: 'Good day! I am contemplating whether machines can truly think. What question brings you across time to my study?',
    greetingVi: 'Chào bạn! Tôi đang suy ngẫm liệu máy móc có thực sự biết tư duy hay không. Điều gì đưa bạn vượt thời gian tới phòng làm việc của tôi?',
    starterQuestions: [
      'How does the Turing Test actually work?',
      'What was the hardest part of cracking Enigma?',
      'What do you think about modern AI like chatbots?',
    ],
  },
  {
    id: 'curie',
    name: 'Marie Curie',
    role: 'Nhà Vật lý & Hóa học (2 Giải Nobel)',
    era: 'Paris, 1903',
    avatar: '⚗️',
    gradient: 'from-emerald-500 to-teal-700',
    greetingEn: 'Bonjour! Look at the faint blue glow inside these glass vials. Nothing in life is to be feared, it is only to be understood.',
    greetingVi: 'Xin chào! Hãy nhìn ánh sáng xanh dịu trong lọ thủy tinh này xem. Trên đời không có gì đáng sợ, chỉ có những điều cần ta thấu hiểu.',
    starterQuestions: [
      'Why did you choose not to patent Radium?',
      'How did you stay resilient in a freezing lab shed?',
      'How do you balance intense curiosity with patience?',
    ],
  },
  {
    id: 'einstein',
    name: 'Albert Einstein',
    role: 'Cha đẻ Thuyết Tương Đối',
    era: 'Princeton, 1935',
    avatar: '🌌',
    gradient: 'from-violet-500 to-purple-800',
    greetingEn: 'Hello my young friend! Imagination is more important than knowledge. Let us ride a beam of light together today!',
    greetingVi: 'Chào người bạn trẻ! Trí tưởng tượng quan trọng hơn kiến thức. Hôm nay chúng ta hãy cùng cưỡi trên một tia sáng xem sao nhé!',
    starterQuestions: [
      'Explain E = mc² in simple everyday words!',
      'Does time really slow down near black holes?',
      'What advice do you give when failing an exam?',
    ],
  },
  {
    id: 'davinci',
    name: 'Leonardo da Vinci',
    role: 'Thiên tài Phục Hưng (Họa sĩ & Kỹ sư)',
    era: 'Florence, 1505',
    avatar: '🎨',
    gradient: 'from-amber-500 to-orange-700',
    greetingEn: 'Salve! Look closely at my notebook—every wing, gear, and brushstroke belongs to the same harmony of nature.',
    greetingVi: 'Chào bạn! Hãy nhìn kỹ cuốn sổ tay của ta — mỗi đôi cánh, bánh răng hay nét cọ đều chung một bản hòa ca của tự nhiên.',
    starterQuestions: [
      'Why did you write your notebooks backwards in mirror script?',
      'How do art and science connect to each other?',
      'How did you design flying machines centuries before airplanes?',
    ],
  },
];
