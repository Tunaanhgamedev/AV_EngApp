'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  X, Lock, Unlock, KeyRound, Clock, Lightbulb,
  RotateCcw, AlertTriangle, Code2, ScrollText, ShieldAlert, Gem
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { SimpleGameProps } from './shared';
import { playSfx } from '@/lib/soundFx';
import { addGems, unlockBadge } from '@/lib/gamification';

interface EscapeRoomConfig {
  id: 'vault' | 'server' | 'chronos';
  name: string;
  subtitle: string;
  icon: string;
  durationSec: number;
  gradient: string;
  finalPin: string;
  pinCluePrompt: string;
  stages: {
    cipher: {
      title: string;
      prompt: string;
      sample: string;
      answer: string;
      placeholder: string;
      hint: string;
      rewardClue: string;
    };
    bugOrGrammar: {
      title: string;
      prompt: string;
      lines: { code: string; label: string }[];
      correctLineIdx: number;
      explanation: string;
      hint: string;
      rewardClue: string;
    };
    sequence: {
      title: string;
      prompt: string;
      pieces: string[];
      correctOrder: string[];
      hint: string;
      rewardClue: string;
    };
  };
}

const ESCAPE_ROOMS: EscapeRoomConfig[] = [
  {
    id: 'vault',
    name: 'Hầm Mộ Ngôn Ngữ Cổ',
    subtitle: 'Giải mật mã từ vựng, vá lỗi ngữ pháp & sắp câu để thoát!',
    icon: '🏛️',
    durationSec: 240,
    gradient: 'from-amber-600 via-orange-700 to-stone-900',
    finalPin: '4927',
    pinCluePrompt: 'Ghép 4 con số từ 3 manh mối vừa thu được theo đúng thứ tự Stage 1 -> Stage 2 -> Stage 3!',
    stages: {
      cipher: {
        title: 'Chặng 1/4: Mật Thư Dịch Chuyển',
        prompt: 'Trên bức tường đá có khắc dãy ký tự bị dịch tiến +1 chữ cái trong bảng Alphabet (A→B, B→C...). Hãy giải mã bằng cách lùi 1 chữ để tìm từ khóa tiếng Anh 4 chữ cái:',
        sample: 'U - J - N - F   (Mẹo: U lùi 1 chữ = T)',
        answer: 'TIME',
        placeholder: 'Nhập từ khóa tiếng Anh (4 chữ)...',
        hint: 'U→T, J→I, N→M, F→E. Chữ viết hoa không dấu!',
        rewardClue: 'Số đầu tiên của PIN là số chữ cái trong từ vừa giải: [ 4 ]',
      },
      bugOrGrammar: {
        title: 'Chặng 2/4: Phẫu Thuật Ngữ Pháp',
        prompt: 'Cánh cửa thép bị kẹt vì có 1 câu tiếng Anh viết SAI NGỮ PHÁP trầm trọng. Hãy chạm vào đúng câu BỊ LỖI:',
        lines: [
          { code: 'A. She has lived in Hanoi since 2020.', label: 'Câu 1' },
          { code: 'B. Look! The bus is arriving right now.', label: 'Câu 2' },
          { code: 'C. Neither Tom nor his friends was invited yesterday.', label: 'Câu 3' },
          { code: 'D. If I were you, I would accept that job offer.', label: 'Câu 4' },
        ],
        correctLineIdx: 2,
        explanation: 'Câu C sai! Với "Neither A nor B", động từ phải chia theo danh từ gần nhất "his friends" (số nhiều) -> phải là "WERE"!',
        hint: 'Kiểm tra quy tắc hòa hợp chủ-vị với cấu trúc "Neither ... nor ...".',
        rewardClue: 'Cặp số giữa của PIN chính là [ 92 ]',
      },
      sequence: {
        title: 'Chặng 3/4: Ghép Mảnh Lời Thề',
        prompt: 'Chạm lần lượt 4 mảnh ghép dưới đây để tạo thành một câu hoàn chỉnh đúng chuẩn ngữ pháp:',
        pieces: ['unlock the truth', 'to', 'Knowledge', 'is the key'],
        correctOrder: ['Knowledge', 'is the key', 'to', 'unlock the truth'],
        hint: 'Chủ ngữ "Knowledge" đứng đầu, theo sau là "is the key to...".',
        rewardClue: 'Số cuối cùng của PIN là số may mắn: [ 7 ]',
      },
    },
  },
  {
    id: 'server',
    name: 'Phòng Lab Lỗi Hệ Thống 404',
    subtitle: 'Sửa nhanh dòng code bug, giải mã binary & khôi phục giao thức mạng!',
    icon: '💻',
    durationSec: 270,
    gradient: 'from-cyan-700 via-blue-800 to-slate-950',
    finalPin: '2048',
    pinCluePrompt: 'Nhập mã PIN 4 chữ số ghép từ các gói tin giải mã (Stage 1: 20, Stage 2: 4, Stage 3: 8)!',
    stages: {
      cipher: {
        title: 'Chặng 1/4: Giải Mã Lệnh Nhị Phân',
        prompt: 'Màn hình terminal đang khóa nhập từ khóa 3 chữ cái. Gợi ý mã ASCII: 65=A, 66=B, 67=C... Hãy chuyển dãy số sau thành từ viết tắt quen thuộc của lập trình viên:',
        sample: '65 - 80 - 73',
        answer: 'API',
        placeholder: 'Nhập từ viết tắt 3 chữ cái...',
        hint: '65=A, Đếm thứ tự chữ cái tới 80 (P) và 73 (I)!',
        rewardClue: 'Phần đầu Root PIN được giải khóa: [ 20 ]',
      },
      bugOrGrammar: {
        title: 'Chặng 2/4: Sửa Nhanh Code Lỗi (Debug)',
        prompt: 'Hệ thống kiểm tra quyền Admin đang cho TẤT CẢ mọi người đi qua vì 1 dòng code sai! Chạm vào dòng chứa bug:',
        lines: [
          { code: 'const user = await fetchUser(id);', label: 'Line 1' },
          { code: 'if (!user) return res.status(404).end();', label: 'Line 2' },
          { code: 'if (user.role = "admin") { grantAccess(); }', label: 'Line 3' },
          { code: 'return res.json({ ok: true });', label: 'Line 4' },
        ],
        correctLineIdx: 2,
        explanation: 'Line 3 dùng dấu "=" (gán giá trị) thay vì "===" (so sánh)! Điều này khiến điều kiện luôn true!',
        hint: 'Để ý phép so sánh trong JavaScript/TypeScript ở câu lệnh if!',
        rewardClue: 'Chữ số thứ ba của Root PIN là: [ 4 ]',
      },
      sequence: {
        title: 'Chặng 3/4: Sắp Xếp Luồng Request Web',
        prompt: 'Sắp xếp đúng thứ tự 4 bước khi trình duyệt mở một trang web an toàn:',
        pieces: ['4. Render HTML', '2. Bắt tay TLS/HTTPS', '1. Phân giải DNS', '3. Nhận JSON/HTML từ Server'],
        correctOrder: ['1. Phân giải DNS', '2. Bắt tay TLS/HTTPS', '3. Nhận JSON/HTML từ Server', '4. Render HTML'],
        hint: 'Tìm IP (DNS) -> Thiết lập bảo mật (TLS) -> Tải dữ liệu -> Hiển thị!',
        rewardClue: 'Chữ số cuối cùng của Root PIN là: [ 8 ]',
      },
    },
  },
  {
    id: 'chronos',
    name: 'Cỗ Máy Khởi Nguyên Chronos',
    subtitle: 'Ghép cột mốc lịch sử & giải câu đố logic để khởi động cổng dịch chuyển!',
    icon: '⏳',
    durationSec: 240,
    gradient: 'from-violet-700 via-purple-800 to-slate-950',
    finalPin: '1969',
    pinCluePrompt: 'Mật mã là năm con người đặt chân lên Mặt Trăng (nhận đủ từ 3 manh mối: 1, 9, 6, 9)!',
    stages: {
      cipher: {
        title: 'Chặng 1/4: Câu Đố Cổ (English Riddle)',
        prompt: 'Cỗ máy đọc câu đố tiếng Anh sau: "I speak without a mouth and hear without ears. I have nobody, but I come alive with wind. What am I?" (4 chữ cái):',
        sample: 'Gợi ý: Tiếng vang khi bạn hét giữa thung lũng',
        answer: 'ECHO',
        placeholder: 'Nhập đáp án 4 chữ cái tiếng Anh...',
        hint: 'Tiếng vang trong tiếng Anh bắt đầu bằng chữ E...',
        rewardClue: 'Hai số đầu của năm lịch sử: [ 19 ]',
      },
      bugOrGrammar: {
        title: 'Chặng 2/4: Lỗi Logic Thời Gian (Paradox)',
        prompt: 'Trong 4 nhận định lịch sử/khoa học dưới đây, chỉ có 1 câu chứa MÂU THUẪN LOGIC (Sai sự thật). Chạm vào câu sai đó:',
        lines: [
          { code: 'Marie Curie là người đầu tiên giành 2 giải Nobel ở 2 lĩnh vực khác nhau.', label: 'Dữ kiện 1' },
          { code: 'Alan Turing đặt nền móng cho Khoa học Máy tính hiện đại.', label: 'Dữ kiện 2' },
          { code: 'Johannes Gutenberg phát minh ra động cơ phản lực siêu thanh.', label: 'Dữ kiện 3' },
          { code: 'Ada Lovelace được xem là lập trình viên máy tính đầu tiên.', label: 'Dữ kiện 4' },
        ],
        correctLineIdx: 2,
        explanation: 'Gutenberg phát minh ra máy in chữ rời (khoảng năm 1440), không phải động cơ phản lực!',
        hint: 'Tìm nhân vật bị gắn nhầm phát minh ở thế kỷ 15 với công nghệ hàng không hiện đại!',
        rewardClue: 'Số thứ ba của mật mã cổng là: [ 6 ]',
      },
      sequence: {
        title: 'Chặng 3/4: Khôi Phục Dòng Thời Gian',
        prompt: 'Chạm chọn đúng thứ tự phát minh từ XƯA NHẤT tới MỚI NHẤT:',
        pieces: ['Điện thoại (1876)', 'Máy in Gutenberg (1440)', 'World Wide Web (1989)', 'Máy hơi nước Watt (1776)'],
        correctOrder: ['Máy in Gutenberg (1440)', 'Máy hơi nước Watt (1776)', 'Điện thoại (1876)', 'World Wide Web (1989)'],
        hint: '1440 -> 1776 -> 1876 -> 1989!',
        rewardClue: 'Số cuối cùng kích hoạt cổng Chronos: [ 9 ]',
      },
    },
  },
];

export default function EscapeRoomGame({ onClose, awardXp }: SimpleGameProps) {
  const [roomIdx, setRoomIdx] = useState(0);
  const room = ESCAPE_ROOMS[roomIdx];

  const [stage, setStage] = useState<1 | 2 | 3 | 4>(1);
  const [timeLeft, setTimeLeft] = useState(room.durationSec);
  const [clues, setClues] = useState<string[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  // Stage-specific interactive state
  const [cipherInput, setCipherInput] = useState('');
  const [sequencePicked, setSequencePicked] = useState<string[]>([]);
  const [pinInput, setPinInput] = useState('');

  const [escaped, setEscaped] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  const resetRoom = (nextRoomIdx: number) => {
    playSfx('click');
    const r = ESCAPE_ROOMS[nextRoomIdx];
    setRoomIdx(nextRoomIdx);
    setStage(1);
    setTimeLeft(r.durationSec);
    setClues([]);
    setShowHint(false);
    setFeedback(null);
    setCipherInput('');
    setSequencePicked([]);
    setPinInput('');
    setEscaped(false);
    setTimedOut(false);
  };

  // Countdown timer
  const timeoutRef = useRef<() => void>(() => {});
  useEffect(() => {
    timeoutRef.current = () => {
      playSfx('defeat');
      setTimedOut(true);
    };
  }, []);

  useEffect(() => {
    if (escaped || timedOut) return;
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          setTimeout(() => timeoutRef.current(), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [escaped, timedOut, roomIdx]);

  const handleUseHint = () => {
    if (showHint || escaped || timedOut) return;
    playSfx('click');
    setShowHint(true);
    setTimeLeft(t => Math.max(5, t - 20));
  };

  const advanceToStage = (nextStage: 2 | 3 | 4, rewardClue: string, okMsg: string) => {
    playSfx('unlock');
    setClues(prev => [...prev, rewardClue]);
    setShowHint(false);
    setFeedback({ text: okMsg, ok: true });
    setTimeout(() => {
      setFeedback(null);
      setStage(nextStage);
    }, 900);
  };

  // Stage 1: Cipher submit
  const handleCipherSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cipherInput.trim().toUpperCase() === room.stages.cipher.answer) {
      advanceToStage(2, room.stages.cipher.rewardClue, '🔓 Giải mã chính xác! Cửa số 1 đã mở!');
    } else {
      playSfx('hurt');
      setTimeLeft(t => Math.max(1, t - 10));
      setFeedback({ text: '❌ Sai mật mã! (-10 giây)', ok: false });
    }
  };

  // Stage 2: Bug/Grammar selection
  const handleSelectBugLine = (idx: number) => {
    if (idx === room.stages.bugOrGrammar.correctLineIdx) {
      advanceToStage(3, room.stages.bugOrGrammar.rewardClue, `🛠️ Chuẩn xác! ${room.stages.bugOrGrammar.explanation}`);
    } else {
      playSfx('hurt');
      setTimeLeft(t => Math.max(1, t - 10));
      setFeedback({ text: '❌ Dòng này hoàn toàn hợp lệ! Hãy kiểm tra kỹ lại (-10s)', ok: false });
    }
  };

  // Stage 3: Sequence piece click
  const handlePickPiece = (piece: string) => {
    playSfx('click');
    if (sequencePicked.includes(piece)) {
      setSequencePicked(prev => prev.filter(p => p !== piece));
      return;
    }
    const next = [...sequencePicked, piece];
    setSequencePicked(next);

    if (next.length === room.stages.sequence.correctOrder.length) {
      const isMatch = next.every((val, i) => val === room.stages.sequence.correctOrder[i]);
      if (isMatch) {
        advanceToStage(4, room.stages.sequence.rewardClue, '🧩 Ghép mạch hoàn hảo! Hãy nhập mã PIN cuối cùng!');
      } else {
        playSfx('hurt');
        setTimeLeft(t => Math.max(1, t - 10));
        setFeedback({ text: '❌ Thứ tự chưa chính xác! Thử sắp xếp lại (-10s)', ok: false });
        setTimeout(() => setSequencePicked([]), 600);
      }
    }
  };

  // Stage 4: Keypad Input
  const handleKeypadPress = (digit: string) => {
    if (pinInput.length >= 4 || escaped || timedOut) return;
    playSfx('tick');
    const next = pinInput + digit;
    setPinInput(next);

    if (next.length === 4) {
      if (next === room.finalPin) {
        playSfx('victory');
        setEscaped(true);
        addGems(40);
        unlockBadge({
          id: `escape_${room.id}`,
          title: `Thoát Hiểm: ${room.name}`,
          icon: room.icon,
          description: 'Vượt qua Phòng Thoát Hiểm Kiến Thức trong thời gian giới hạn!',
        });
        awardXp?.(180, `Escape Room Cleared: ${room.name}`);
      } else {
        playSfx('hurt');
        setTimeLeft(t => Math.max(1, t - 15));
        setFeedback({ text: `🚨 Mã PIN "${next}" không khớp! (-15s)`, ok: false });
        setTimeout(() => setPinInput(''), 550);
      }
    }
  };

  const formatClock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const rank = timeLeft >= 130 ? 'S' : timeLeft >= 70 ? 'A' : 'B';

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 md:p-4 animate-in fade-in duration-300">
      <div className="bg-slate-900 border border-slate-700 rounded-[2rem] shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[94vh] text-white">

        {/* Header */}
        <div className={cn('px-6 py-4 bg-gradient-to-r flex flex-wrap items-center justify-between gap-3 border-b border-white/10', room.gradient)}>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-black/30 border border-white/20 flex items-center justify-center text-2xl">
              {escaped ? <Unlock className="w-6 h-6 text-emerald-300" /> : <Lock className="w-6 h-6 text-amber-300" />}
            </div>
            <div>
              <h2 className="text-lg md:text-xl font-black flex items-center gap-2">
                {room.name}
                <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-black/30 border border-white/20">STAGE {stage}/4</span>
              </h2>
              <p className="text-xs text-white/80">{room.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className={cn(
              'px-4 py-1.5 rounded-xl font-mono font-black text-lg border flex items-center gap-2',
              timeLeft <= 45 ? 'bg-rose-600/80 border-rose-300 animate-pulse text-white' : 'bg-black/40 border-white/20 text-amber-300'
            )}>
              <Clock className="w-4 h-4" />
              {formatClock(timeLeft)}
            </div>
            <button onClick={onClose} className="p-2 bg-black/30 hover:bg-black/50 rounded-full text-white transition-all cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Room Switcher */}
        <div className="px-6 py-2.5 bg-slate-950/80 border-b border-slate-800 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 shrink-0">Chọn Căn Phòng:</span>
          {ESCAPE_ROOMS.map((r, idx) => (
            <button
              key={r.id}
              onClick={() => resetRoom(idx)}
              className={cn(
                'px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all shrink-0 cursor-pointer',
                roomIdx === idx
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              )}
            >
              <span>{r.icon}</span>
              <span>{r.name}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto no-scrollbar flex-1">
          {/* Collected Clues Inventory */}
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5" /> Manh Mối Đã Thu Thập ({clues.length}/3)
              </span>
              {!escaped && !timedOut && (
                <button
                  onClick={handleUseHint}
                  disabled={showHint}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 border transition-all',
                    showHint
                      ? 'bg-slate-800 border-slate-700 text-slate-500'
                      : 'bg-amber-500/15 border-amber-400/40 text-amber-300 hover:bg-amber-500/25 cursor-pointer'
                  )}
                >
                  <Lightbulb className="w-3.5 h-3.5" /> Gợi ý (-20s)
                </button>
              )}
            </div>
            {clues.length === 0 ? (
              <p className="text-xs text-slate-500 italic">Giải quyết từng chặng để thu thập các mảnh mật mã két sắt...</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {clues.map((c, i) => (
                  <span key={i} className="px-3 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                    ✓ {c}
                  </span>
                ))}
              </div>
            )}
          </div>

          {feedback && (
            <div className={cn(
              'p-4 rounded-2xl border text-sm font-black animate-in zoom-in-95 duration-200',
              feedback.ok
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                : 'bg-rose-500/20 border-rose-400 text-rose-200'
            )}>
              {feedback.text}
            </div>
          )}

          {escaped ? (
            <div className="p-8 bg-gradient-to-b from-emerald-950 to-slate-900 border border-emerald-500/40 rounded-3xl text-center space-y-4 animate-in zoom-in duration-400">
              <div className="text-6xl animate-bounce">🎉</div>
              <div className="inline-block px-4 py-1 rounded-full bg-amber-400 text-slate-950 font-black text-sm">
                XẾP HẠNG THOÁT HIỂM: HẠNG {rank}
              </div>
              <h3 className="text-3xl font-black text-emerald-300">BẠN ĐÃ THOÁT HIỂM THÀNH CÔNG!</h3>
              <p className="text-sm text-slate-300">
                Thời gian còn lại: <strong className="text-white">{formatClock(timeLeft)}</strong> • Phần thưởng: <strong className="text-amber-300">+180 XP</strong> &amp; <strong className="text-cyan-300"><Gem className="w-3.5 h-3.5 inline" /> +40 Đá Tri Thức</strong>!
              </p>
              <div className="flex justify-center gap-3 pt-2">
                <button
                  onClick={() => resetRoom((roomIdx + 1) % ESCAPE_ROOMS.length)}
                  className="px-6 py-3 bg-emerald-500 text-slate-950 rounded-xl font-black hover:bg-emerald-400 cursor-pointer"
                >
                  Thử Phòng Tiếp Theo ➜
                </button>
                <button onClick={onClose} className="px-6 py-3 bg-slate-800 rounded-xl font-bold hover:bg-slate-700 cursor-pointer">
                  Đóng
                </button>
              </div>
            </div>
          ) : timedOut ? (
            <div className="p-8 bg-gradient-to-b from-rose-950 to-slate-900 border border-rose-500/40 rounded-3xl text-center space-y-4 animate-in zoom-in duration-400">
              <ShieldAlert className="w-16 h-16 text-rose-500 mx-auto animate-pulse" />
              <h3 className="text-3xl font-black text-rose-400">HẾT GIỜ! CỬA ĐÃ KHÓA CHẶT!</h3>
              <p className="text-sm text-slate-300">Bạn đã dừng ở Chặng {stage}/4. Hãy thử phá đảo lại căn phòng này thật nhanh nhé!</p>
              <button
                onClick={() => resetRoom(roomIdx)}
                className="px-6 py-3 bg-rose-600 text-white rounded-xl font-black hover:bg-rose-500 flex items-center gap-2 mx-auto cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Thử Lại Phòng Này
              </button>
            </div>
          ) : (
            <div className="p-6 rounded-3xl bg-slate-800/60 border border-slate-700 space-y-5">
              {/* STAGE 1 */}
              {stage === 1 && (
                <form onSubmit={handleCipherSubmit} className="space-y-4">
                  <h3 className="text-base font-black text-amber-300 flex items-center gap-2">
                    <ScrollText className="w-5 h-5" /> {room.stages.cipher.title}
                  </h3>
                  <p className="text-sm text-slate-200 leading-relaxed">{room.stages.cipher.prompt}</p>
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-700 text-center font-mono text-xl font-black tracking-widest text-cyan-300">
                    {room.stages.cipher.sample}
                  </div>
                  {showHint && (
                    <p className="text-xs text-amber-300 bg-amber-500/10 p-3 rounded-xl border border-amber-500/30">
                      💡 Gợi ý: {room.stages.cipher.hint}
                    </p>
                  )}
                  <div className="flex gap-3">
                    <input
                      type="text"
                      value={cipherInput}
                      onChange={e => setCipherInput(e.target.value)}
                      placeholder={room.stages.cipher.placeholder}
                      className="flex-1 px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono uppercase tracking-widest focus:outline-none focus:border-amber-400"
                    />
                    <button type="submit" className="px-6 py-3 bg-amber-500 text-slate-950 font-black rounded-xl hover:bg-amber-400 cursor-pointer">
                      Giải Mã
                    </button>
                  </div>
                </form>
              )}

              {/* STAGE 2 */}
              {stage === 2 && (
                <div className="space-y-4">
                  <h3 className="text-base font-black text-cyan-300 flex items-center gap-2">
                    <Code2 className="w-5 h-5" /> {room.stages.bugOrGrammar.title}
                  </h3>
                  <p className="text-sm text-slate-200 leading-relaxed">{room.stages.bugOrGrammar.prompt}</p>
                  {showHint && (
                    <p className="text-xs text-amber-300 bg-amber-500/10 p-3 rounded-xl border border-amber-500/30">
                      💡 Gợi ý: {room.stages.bugOrGrammar.hint}
                    </p>
                  )}
                  <div className="space-y-2.5">
                    {room.stages.bugOrGrammar.lines.map((line, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSelectBugLine(idx)}
                        className="w-full p-4 rounded-2xl bg-slate-950 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-400 text-left flex items-center gap-3 transition-all cursor-pointer group"
                      >
                        <span className="text-[10px] font-black px-2 py-1 rounded bg-slate-800 text-slate-400 group-hover:bg-rose-500 group-hover:text-white shrink-0">
                          {line.label}
                        </span>
                        <code className="text-sm font-mono text-slate-100">{line.code}</code>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* STAGE 3 */}
              {stage === 3 && (
                <div className="space-y-4">
                  <h3 className="text-base font-black text-purple-300 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" /> {room.stages.sequence.title}
                  </h3>
                  <p className="text-sm text-slate-200">{room.stages.sequence.prompt}</p>
                  {showHint && (
                    <p className="text-xs text-amber-300 bg-amber-500/10 p-3 rounded-xl border border-amber-500/30">
                      💡 Gợi ý: {room.stages.sequence.hint}
                    </p>
                  )}

                  {/* Selected Slots */}
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-700 min-h-[68px] flex flex-wrap gap-2 items-center">
                    {sequencePicked.length === 0 ? (
                      <span className="text-xs text-slate-500 italic">Chạm các mảnh ghép bên dưới theo đúng thứ tự 1 → 4...</span>
                    ) : (
                      sequencePicked.map((p, idx) => (
                        <button
                          key={p}
                          onClick={() => handlePickPiece(p)}
                          className="px-3.5 py-2 rounded-xl bg-purple-600 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                        >
                          <span className="opacity-70">{idx + 1}.</span> {p}
                        </button>
                      ))
                    )}
                  </div>

                  {/* Available Pieces */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {room.stages.sequence.pieces.map(piece => {
                      const used = sequencePicked.includes(piece);
                      return (
                        <button
                          key={piece}
                          onClick={() => handlePickPiece(piece)}
                          className={cn(
                            'p-3.5 rounded-xl border text-left text-xs font-black transition-all cursor-pointer',
                            used
                              ? 'bg-purple-500/20 border-purple-500/50 text-purple-300 opacity-50'
                              : 'bg-slate-900 hover:bg-slate-700 border-slate-700 text-white'
                          )}
                        >
                          {piece}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STAGE 4: Final Keypad */}
              {stage === 4 && (
                <div className="space-y-5 text-center max-w-sm mx-auto">
                  <h3 className="text-base font-black text-emerald-300">Chặng 4/4: Két Sắt Mật Mã Cuối</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{room.pinCluePrompt}</p>

                  {/* PIN Slots */}
                  <div className="flex justify-center gap-3">
                    {[0, 1, 2, 3].map(i => (
                      <div
                        key={i}
                        className="w-14 h-16 rounded-2xl bg-slate-950 border-2 border-emerald-500/50 flex items-center justify-center text-2xl font-mono font-black text-emerald-300 shadow-inner"
                      >
                        {pinInput[i] || '_'}
                      </div>
                    ))}
                  </div>

                  {/* Numeric Keypad */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Xóa', '0', '⌫'].map(btn => (
                      <button
                        key={btn}
                        onClick={() => {
                          if (btn === 'Xóa') setPinInput('');
                          else if (btn === '⌫') setPinInput(p => p.slice(0, -1));
                          else handleKeypadPress(btn);
                        }}
                        className="py-3.5 rounded-xl bg-slate-900 hover:bg-slate-700 border border-slate-700 font-mono font-black text-base transition-all cursor-pointer active:scale-95"
                      >
                        {btn}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
