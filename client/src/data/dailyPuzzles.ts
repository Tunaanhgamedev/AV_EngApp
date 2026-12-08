export interface EmojiWordlePuzzle {
  id: string;
  word: string; // Always 5 uppercase letters
  emojis: string[];
  meaningVi: string;
  hint: string;
  category: string;
}

export interface ConnectionsGroup {
  title: string;
  explanationVi: string;
  difficulty: 'yellow' | 'green' | 'blue' | 'purple';
  words: [string, string, string, string];
}

export interface ConnectionsBoard {
  id: string;
  title: string;
  groups: [ConnectionsGroup, ConnectionsGroup, ConnectionsGroup, ConnectionsGroup];
}

export const EMOJI_WORDLE_PUZZLES: EmojiWordlePuzzle[] = [
  {
    id: 'w_debug',
    word: 'DEBUG',
    emojis: ['💻', '🐛', '🔍'],
    meaningVi: 'Tìm và sửa lỗi trong mã nguồn phần mềm',
    hint: 'Hành động săn con bọ (bug) trong code!',
    category: 'Công nghệ',
  },
  {
    id: 'w_orbit',
    word: 'ORBIT',
    emojis: ['🪐', '🛸', '🔄'],
    meaningVi: 'Quỹ đạo chuyển động quanh thiên thể',
    hint: 'Đường bay khép kín của hành tinh/vệ tinh quanh Mặt Trời.',
    category: 'Vũ trụ',
  },
  {
    id: 'w_prism',
    word: 'PRISM',
    emojis: ['🔺', '☀️', '🌈'],
    meaningVi: 'Lăng kính tách ánh sáng thành cầu vồng',
    hint: 'Khối thủy tinh tam giác tán sắc ánh sáng trắng.',
    category: 'Vật lý',
  },
  {
    id: 'w_logic',
    word: 'LOGIC',
    emojis: ['🧠', '⚖️', '🧩'],
    meaningVi: 'Tư duy suy luận chặt chẽ, hợp lý',
    hint: 'Nền tảng của toán học và lập trình.',
    category: 'Tư duy',
  },
  {
    id: 'w_idiom',
    word: 'IDIOM',
    emojis: ['💬', '🍰', '✨'],
    meaningVi: 'Thành ngữ (ví dụ: A piece of cake)',
    hint: 'Cụm từ mang nghĩa bóng không đoán từng chữ được.',
    category: 'Tiếng Anh',
  },
  {
    id: 'w_sound',
    word: 'SOUND',
    emojis: ['🎵', '〰️', '🔊'],
    meaningVi: 'Âm thanh, sóng âm lan truyền trong không khí',
    hint: 'Thứ rung động đi tới tai bạn khi nghe nhạc.',
    category: 'Âm học',
  },
  {
    id: 'w_vault',
    word: 'VAULT',
    emojis: ['🏦', '🔐', '🪙'],
    meaningVi: 'Hầm ngầm kiên cố hoặc két sắt bảo mật',
    hint: 'Nơi cất giữ kho báu an toàn nhất.',
    category: 'Từ vựng',
  },
  {
    id: 'w_bloom',
    word: 'BLOOM',
    emojis: ['🌱', '💧', '🌸'],
    meaningVi: 'Nở hoa rực rỡ, sự phát triển bừng nở',
    hint: 'Khoảnh khắc nụ hoa bung cánh vào mùa xuân.',
    category: 'Thiên nhiên',
  },
  {
    id: 'w_focus',
    word: 'FOCUS',
    emojis: ['🎯', '⏱️', '🧘'],
    meaningVi: 'Sự tập trung cao độ vào một mục tiêu',
    hint: 'Kỹ năng cốt lõi khi bật đồng hồ Pomodoro.',
    category: 'Học tập',
  },
  {
    id: 'w_tense',
    word: 'TENSE',
    emojis: ['⏪', '⏸️', '⏩'],
    meaningVi: 'Thì của động từ (Quá khứ, Hiện tại, Tương lai)',
    hint: 'Kiến thức ngữ pháp quan trọng nhất trong chia động từ.',
    category: 'Tiếng Anh',
  },
];

export const CONNECTIONS_BOARDS: ConnectionsBoard[] = [
  {
    id: 'conn_english_1',
    title: 'Bảng #1: Ngôn Ngữ & Công Sở',
    groups: [
      {
        title: 'Động từ bất quy tắc (V2 giống V3)',
        explanationVi: 'Cả 4 động từ đều có dạng Quá khứ (V2) và Quá khứ phân từ (V3) giống hệt nhau: bought, caught, taught, thought.',
        difficulty: 'yellow',
        words: ['BUY', 'CATCH', 'TEACH', 'THINK'],
      },
      {
        title: 'Từ vựng phòng kế toán TOEIC',
        explanationVi: 'Các thuật ngữ tài chính văn phòng kinh điển: Hóa đơn, Doanh thu, Ngân sách, Bồi hoàn.',
        difficulty: 'green',
        words: ['INVOICE', 'REVENUE', 'BUDGET', 'REIMBURSE'],
      },
      {
        title: 'Điền sau "LOOK ___" (Phrasal Verbs)',
        explanationVi: 'Tạo thành cụm động từ phổ biến: look after (chăm sóc), look into (điều tra), look forward (mong đợi), look up (tra cứu).',
        difficulty: 'blue',
        words: ['AFTER', 'INTO', 'FORWARD', 'UP'],
      },
      {
        title: 'Từ giấu tên con vật ngay phần đầu',
        explanationVi: 'Mỗi từ đều giấu tên một con vật ở đầu từ: CATalog (Mèo), DOGma (Chó), BEEhive (Ong), COWboy (Bò)!',
        difficulty: 'purple',
        words: ['CATALOG', 'DOGMA', 'BEEHIVE', 'COWBOY'],
      },
    ],
  },
  {
    id: 'conn_tech_2',
    title: 'Bảng #2: Khoa Học & Công Nghệ',
    groups: [
      {
        title: 'Trạng thái phản hồi HTTP',
        explanationVi: 'Các nhóm mã HTTP quen thuộc: OK (200), CREATED (201), NOT FOUND (404), TIMEOUT (408/504).',
        difficulty: 'yellow',
        words: ['OK', 'CREATED', 'NOT FOUND', 'TIMEOUT'],
      },
      {
        title: 'Cấu trúc dữ liệu kinh điển',
        explanationVi: 'Ngăn xếp (Stack), Hàng đợi (Queue), Cây (Tree), Đồ thị (Graph).',
        difficulty: 'green',
        words: ['STACK', 'QUEUE', 'TREE', 'GRAPH'],
      },
      {
        title: 'Các dạng sóng âm học & synth',
        explanationVi: '4 dạng sóng cơ bản trong Web Audio Synthesizer: Sine, Square, Sawtooth, Triangle.',
        difficulty: 'blue',
        words: ['SINE', 'SQUARE', 'SAWTOOTH', 'TRIANGLE'],
      },
      {
        title: 'Khái niệm xuất hiện cùng "QUANTUM ___"',
        explanationVi: 'Quantum Computing, Quantum Leap, Quantum Entanglement, Quantum Mechanics.',
        difficulty: 'purple',
        words: ['COMPUTING', 'LEAP', 'MECHANICS', 'REALM'],
      },
    ],
  },
  {
    id: 'conn_vocab_3',
    title: 'Bảng #3: Học Thuật IELTS & Thiên Nhiên',
    groups: [
      {
        title: 'Động từ mô tả biểu đồ IELTS Task 1',
        explanationVi: 'Biến động (Fluctuate), Tăng vọt (Soar), Giảm mạnh (Plummet), Chạm đỉnh (Peak).',
        difficulty: 'yellow',
        words: ['FLUCTUATE', 'SOAR', 'PLUMMET', 'PEAK'],
      },
      {
        title: 'Hiện tượng quang học & thiên nhiên',
        explanationVi: 'Cực quang (Aurora), Nhật thực (Eclipse), Lăng kính (Prism), Ảo ảnh (Mirage).',
        difficulty: 'green',
        words: ['AURORA', 'ECLIPSE', 'PRISM', 'MIRAGE'],
      },
      {
        title: 'Tính từ mang nghĩa "Rất nhiều / Dồi dào"',
        explanationVi: 'Abundant, Plentiful, Ample, Copious đều miêu tả sự phong phú dư dả.',
        difficulty: 'blue',
        words: ['ABUNDANT', 'PLENTIFUL', 'AMPLE', 'COPIOUS'],
      },
      {
        title: 'Ghép thành Idiom về thời tiết (___ WEATHER / STORM)',
        explanationVi: 'Under the WEATHER, BrainSTORM, Fair-WEATHER, Calm before the STORM.',
        difficulty: 'purple',
        words: ['UNDER', 'BRAIN', 'FAIR', 'CALM'],
      },
    ],
  },
];

export const DIFFICULTY_STYLES: Record<ConnectionsGroup['difficulty'], { bg: string; label: string }> = {
  yellow: { bg: 'bg-amber-300 text-slate-950 border-amber-400', label: 'Dễ' },
  green: { bg: 'bg-emerald-400 text-slate-950 border-emerald-500', label: 'Trung bình' },
  blue: { bg: 'bg-sky-400 text-slate-950 border-sky-500', label: 'Khá hóc' },
  purple: { bg: 'bg-purple-400 text-slate-950 border-purple-500', label: 'Siêu xoắn' },
};
