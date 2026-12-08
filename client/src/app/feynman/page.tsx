'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Brain, Send, Sparkles, RotateCcw, Award, Lightbulb,
  MessageCircle, Zap, Gem, CheckCircle2, Loader2, HelpCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { playSfx } from '@/lib/soundFx';
import { addGems, unlockBadge, getEarnedBadges, syncBackendXp, EarnedBadge } from '@/lib/gamification';

type PersonaId = 'alien' | 'kid' | 'robot';
type MoodType = 'confused' | 'thinking' | 'curious' | 'amazed' | 'mindblown';

interface PersonaConfig {
  id: PersonaId;
  name: string;
  role: string;
  avatar: string;
  gradient: string;
  accentText: string;
  openingQuestion: (topic: string) => string;
  badge: { id: string; title: string; icon: string; description: string };
}

const PERSONAS: PersonaConfig[] = [
  {
    id: 'alien',
    name: 'Zorp từ Sao Hỏa',
    role: 'Người ngoài hành tinh ngây ngô',
    avatar: '👽',
    gradient: 'from-emerald-500 to-teal-700',
    accentText: 'text-emerald-500',
    openingQuestion: (topic) =>
      `🛸 Bíp bíp! Trái Đất ơi, tôi là Zorp vừa hạ cánh xuống đây! Nghe nói con người rất hay nhắc tới "${topic}". Cái đó có ăn được như kẹo thiên thạch không? Giải thích cho tôi hiểu theo cách bình dân nhất đi!`,
    badge: {
      id: 'feynman_alien',
      title: 'Sứ Giả Liên Ngân Hà',
      icon: '🛸',
      description: 'Giúp người ngoài hành tinh Zorp thông não 100%!',
    },
  },
  {
    id: 'kid',
    name: 'Bé Bi 8 Tuổi',
    role: 'Hay hỏi vặn "Ủa tại sao ạ?"',
    avatar: '🧒',
    gradient: 'from-amber-500 to-orange-600',
    accentText: 'text-amber-500',
    openingQuestion: (topic) =>
      `🧒 Anh/chị ơiiii! Cô giáo nhắc tới "${topic}" mà em chẳng hiểu mô tê gì hết trơn! Đừng đọc sách giáo khoa nữa, anh/chị ví von giống cái gì dễ thương cho em hiểu với ạ?`,
    badge: {
      id: 'feynman_kid',
      title: 'Bậc Thầy Dụ Con Nít',
      icon: '🍭',
      description: 'Giải thích kiến thức siêu dễ hiểu khiến Bé Bi 8 tuổi gật gù!',
    },
  },
  {
    id: 'robot',
    name: 'Unit-01 (v0.1)',
    role: 'Robot mới khởi tạo hệ điều hành',
    avatar: '🤖',
    gradient: 'from-cyan-500 to-indigo-700',
    accentText: 'text-cyan-500',
    openingQuestion: (topic) =>
      `🤖 [BEEP BOOP - ERROR 404] Dữ liệu về "${topic}" bị thiếu ví dụ thực tế! Yêu cầu Giáo sư truyền đạt lại bằng câu ngắn gọn và phép so sánh đời thường để mở khóa mạch não!`,
    badge: {
      id: 'feynman_robot',
      title: 'Kỹ Sư Chỉnh Mạch Não',
      icon: '⚙️',
      description: 'Nâng cấp firmware tri thức thành công cho Robot Unit-01!',
    },
  },
];

const PRESET_TOPICS = [
  { id: 'present_perfect', title: 'Thì Hiện Tại Hoàn Thành', tag: 'Ngữ pháp EN', starter: 'Tưởng tượng bạn vừa mới làm xong việc gì đó mà kết quả vẫn còn nóng hổi ngay bây giờ...' },
  { id: 'passive_voice', title: 'Câu Bị Động (Passive Voice)', tag: 'Ngữ pháp EN', starter: 'Giống như khi chiếc bánh kem biến mất: ta quan tâm cái bánh BỊ ai đó ăn hơn là thủ phạm!' },
  { id: 'articles', title: 'Cách dùng A / An / The', tag: 'Ngữ pháp EN', starter: 'Nếu bạn bảo "đưa tôi MỘT cây bút bất kỳ" thì dùng a/an, còn chỉ đúng "CÂY BÚT kia" thì dùng the!' },
  { id: 'idioms', title: 'Vì sao người bản xứ thích dùng Idioms?', tag: 'Giao tiếp', starter: 'Giống tiếng Việt mình nói "dễ như ăn kẹo" thay vì chỉ nói "rất dễ" cho câu chuyện sinh động hơn!' },
  { id: 'api', title: 'API trong lập trình là gì?', tag: 'Công nghệ', starter: 'Hãy tưởng tượng bạn đi nhà hàng: bạn là khách, nhà bếp là server, còn anh bồi bàn chạy qua lại chính là API!' },
  { id: 'compound_interest', title: 'Lãi kép (Compound Interest)', tag: 'Tư duy', starter: 'Giống như lăn một quả cầu tuyết từ đỉnh dốc: càng lăn xuống, lớp tuyết mới lại dính vào lớp cũ to phình ra!' },
];

const MOOD_META: Record<MoodType, { emoji: string; label: string; color: string }> = {
  confused: { emoji: '😵‍💫', label: 'Hoang mang tột độ', color: 'bg-rose-500/15 text-rose-500 border-rose-500/30' },
  thinking: { emoji: '🤔', label: 'Đang vắt óc suy nghĩ', color: 'bg-amber-500/15 text-amber-500 border-amber-500/30' },
  curious: { emoji: '🧐', label: 'Bắt đầu tò mò rồi!', color: 'bg-blue-500/15 text-blue-500 border-blue-500/30' },
  amazed: { emoji: '🤩', label: 'Á à! Sáng dạ ra nhiều!', color: 'bg-purple-500/15 text-purple-500 border-purple-500/30' },
  mindblown: { emoji: '🤯', label: 'THÔNG NÃO 100%!', color: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30' },
};

interface DuelMessage {
  role: 'user' | 'assistant';
  content: string;
  tip?: string;
  reaction?: string;
  delta?: number;
}

export default function FeynmanDuelPage() {
  const { user, refreshDbUser } = useAuth();
  const [selectedPersonaId, setSelectedPersonaId] = useState<PersonaId>('alien');
  const [topic, setTopic] = useState(PRESET_TOPICS[0].title);
  const [customTopic, setCustomTopic] = useState('');
  const [clarity, setClarity] = useState(0);
  const [mood, setMood] = useState<MoodType>('confused');
  const [messages, setMessages] = useState<DuelMessage[]>([
    {
      role: 'assistant',
      content: PERSONAS[0].openingQuestion(PRESET_TOPICS[0].title),
      reaction: '❓ Chờ nghe bài giảng đơn giản đầu tiên từ bạn!',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [earnedBadges, setEarnedBadges] = useState<EarnedBadge[]>(() => getEarnedBadges());
  const [recentUnlock, setRecentUnlock] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const activePersona = PERSONAS.find(p => p.id === selectedPersonaId) || PERSONAS[0];

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const resetDuel = (nextPersonaId: PersonaId, nextTopic: string) => {
    playSfx('click');
    const p = PERSONAS.find(x => x.id === nextPersonaId) || PERSONAS[0];
    setSelectedPersonaId(nextPersonaId);
    setTopic(nextTopic);
    setClarity(0);
    setMood('confused');
    setCompleted(false);
    setRecentUnlock(null);
    setMessages([
      {
        role: 'assistant',
        content: p.openingQuestion(nextTopic),
        reaction: '❓ Bắt đầu thử thách Thông Não!',
      },
    ]);
  };

  const handleApplyCustomTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTopic.trim()) return;
    resetDuel(selectedPersonaId, customTopic.trim());
    setCustomTopic('');
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending || completed) return;

    playSfx('click');
    const updatedHistory: DuelMessage[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(updatedHistory);
    setInput('');
    setSending(true);

    try {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const res = await fetch(`${API_BASE}/ai/feynman-duel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          persona: selectedPersonaId,
          userExplanation: trimmed,
          currentClarity: clarity,
          history: updatedHistory.map(m => ({ role: m.role, content: m.content })),
        }),
      });

      const data = res.ok
        ? await res.json()
        : {
            reply: `(${activePersona.name} gãi đầu) Nghe cũng hay đó! Nhưng bạn cho thêm một ví dụ ví von gần gũi hơn được không?`,
            clarityDelta: trimmed.length > 35 ? 24 : 14,
            mood: 'curious',
            feedbackTip: 'Thử dùng phép ẩn dụ "Giống như..." để đạt 100% Thông Não!',
            detectedAnalogy: trimmed.includes('giống') || trimmed.includes('ví dụ'),
            funnyReaction: '💭 Đang tiêu hóa kiến thức...',
          };

      const delta = Number(data.clarityDelta) || 15;
      const nextClarity = Math.max(0, Math.min(100, clarity + delta));
      const nextMood: MoodType = nextClarity >= 100 ? 'mindblown' : (data.mood || 'curious');

      setClarity(nextClarity);
      setMood(nextMood);

      if (delta >= 22 && nextClarity < 100) {
        playSfx('unlock');
      }

      if (data.detectedAnalogy && delta >= 24) {
        const gotAnalogyBadge = unlockBadge({
          id: 'feynman_analogy_master',
          title: 'Thánh Ví Von Bá Đạo',
          icon: '🔥',
          description: 'Dùng ví dụ đời thực tăng >= 24% Thông Não trong 1 câu!',
        });
        if (gotAnalogyBadge) {
          setEarnedBadges(getEarnedBadges());
          setRecentUnlock('🔥 Mở khóa huy hiệu: Thánh Ví Von Bá Đạo!');
        }
      }

      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply,
          tip: data.feedbackTip,
          reaction: data.funnyReaction,
          delta,
        },
      ]);

      if (nextClarity >= 100) {
        playSfx('victory');
        setCompleted(true);
        addGems(45);
        unlockBadge(activePersona.badge);
        setEarnedBadges(getEarnedBadges());
        setRecentUnlock(`${activePersona.badge.icon} Mở khóa huy hiệu: ${activePersona.badge.title} (+120 XP & +45 💎)!`);
        if (user) {
          await syncBackendXp(user, 120, `Feynman Duel Mastered: ${topic}`);
          refreshDbUser?.();
        }
      }
    } catch {
      const fallbackDelta = trimmed.length > 40 ? 25 : 15;
      const nextClarity = Math.min(100, clarity + fallbackDelta);
      setClarity(nextClarity);
      setMood(nextClarity >= 100 ? 'mindblown' : 'amazed');
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: nextClarity >= 100
            ? `🤯 Oaaa! Cuối cùng thì tôi cũng thông não 100% về "${topic}" nhờ cách giải thích quá mượt của bạn!`
            : `🤔 Ồ nghe cũng sáng ra chút rồi! Thế lỡ áp dụng "${topic}" vào tình huống thực tế hàng ngày thì trông nó ra sao?`,
          tip: 'Mạng hơi chập chờn nên hệ thống Feynman Offline đã chấm điểm tự động cho bạn!',
          reaction: '⚡ Phản xạ cục bộ',
          delta: fallbackDelta,
        },
      ]);
      if (nextClarity >= 100) {
        playSfx('victory');
        setCompleted(true);
        addGems(45);
        unlockBadge(activePersona.badge);
        setEarnedBadges(getEarnedBadges());
      }
    } finally {
      setSending(false);
    }
  };

  const activePreset = PRESET_TOPICS.find(t => t.title === topic);
  const currentMoodMeta = MOOD_META[mood] || MOOD_META.confused;

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-500">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl text-white shadow-xl shadow-emerald-500/20">
            <Brain className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl md:text-3xl font-black text-slate-800 dark:text-slate-100 tracking-tight">
                Feynman AI Duel
              </h1>
              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                Đảo Vai Dạy Học
              </span>
            </div>
            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 font-medium">
              Bạn làm Giáo sư — Giải thích thật đời thường để nhân vật &quot;ngây thơ&quot; đạt 100% Thông Não!
            </p>
          </div>
        </div>

        <button
          onClick={() => resetDuel(selectedPersonaId, topic)}
          className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-black text-slate-700 dark:text-slate-200 flex items-center gap-2 transition-all cursor-pointer self-start md:self-auto"
        >
          <RotateCcw className="w-4 h-4" /> Bắt Đầu Lại Màn Này
        </button>
      </header>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar: Persona + Topics + Badges */}
        <div className="lg:col-span-4 space-y-5">
          {/* Choose Naive Student */}
          <div className="premium-card p-5 space-y-3">
            <h2 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
              🎭 Chọn Học Trò &quot;Ngây Thơ&quot;
            </h2>
            <div className="space-y-2.5">
              {PERSONAS.map(p => {
                const isSelected = p.id === selectedPersonaId;
                return (
                  <button
                    key={p.id}
                    onClick={() => resetDuel(p.id, topic)}
                    className={cn(
                      'w-full p-3.5 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer',
                      isSelected
                        ? 'border-primary bg-primary/5 dark:bg-primary/10 shadow-md'
                        : 'border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    )}
                  >
                    <div className={cn('w-11 h-11 rounded-xl bg-gradient-to-br flex items-center justify-center text-2xl shrink-0 shadow', p.gradient)}>
                      {p.avatar}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-black text-sm text-slate-800 dark:text-slate-100 truncate">{p.name}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{p.role}</p>
                    </div>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Topic Selection */}
          <div className="premium-card p-5 space-y-3">
            <h2 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
              📚 Chủ Đề Giảng Dạy
            </h2>
            <div className="flex flex-wrap gap-2">
              {PRESET_TOPICS.map(item => (
                <button
                  key={item.id}
                  onClick={() => resetDuel(selectedPersonaId, item.title)}
                  className={cn(
                    'px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer text-left',
                    topic === item.title
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent shadow'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary/40'
                  )}
                >
                  <span className="opacity-60 text-[10px] mr-1">[{item.tag}]</span>
                  {item.title}
                </button>
              ))}
            </div>

            <form onSubmit={handleApplyCustomTopic} className="flex gap-2 pt-2">
              <input
                type="text"
                value={customTopic}
                onChange={e => setCustomTopic(e.target.value)}
                placeholder="Hoặc nhập chủ đề bất kỳ..."
                className="flex-1 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:border-primary"
              />
              <button
                type="submit"
                className="px-3.5 py-2 bg-primary text-white text-xs font-black rounded-xl hover:opacity-90 cursor-pointer"
              >
                Dạy
              </button>
            </form>
          </div>

          {/* Unlocked Badges */}
          <div className="premium-card p-5 space-y-3">
            <h2 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-500" /> Huy Hiệu Hài Hước Đã Mở ({earnedBadges.length})
            </h2>
            {earnedBadges.length === 0 ? (
              <p className="text-xs text-slate-400 italic">Đạt 100% Thông Não hoặc ví von cực đỉnh để mở khóa huy hiệu đầu tiên!</p>
            ) : (
              <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto no-scrollbar">
                {earnedBadges.map(b => (
                  <div key={b.id} className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40 flex items-center gap-2.5">
                    <span className="text-xl">{b.icon}</span>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-slate-800 dark:text-slate-100 truncate">{b.title}</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{b.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Duel Stage */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          {/* Student Status & Clarity Meter Card */}
          <div className="premium-card p-5 md:p-6 bg-slate-900 text-white border border-slate-800 rounded-3xl relative overflow-hidden space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 relative z-10">
              <div className="flex items-center gap-4">
                <div className={cn('w-16 h-16 rounded-2xl bg-gradient-to-br flex items-center justify-center text-4xl shadow-2xl border-2 border-white/20', activePersona.gradient)}>
                  {mood === 'mindblown' ? '🤯' : activePersona.avatar}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-black text-white">{activePersona.name}</h3>
                    <span className={cn('text-[10px] font-black px-2.5 py-0.5 rounded-full border', currentMoodMeta.color)}>
                      {currentMoodMeta.emoji} {currentMoodMeta.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Chủ đề hiện tại: <strong className="text-amber-300">{topic}</strong>
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Thanh Thông Não</span>
                <span className={cn('text-3xl font-black font-mono', clarity >= 100 ? 'text-emerald-400' : 'text-amber-300')}>
                  {clarity}%
                </span>
              </div>
            </div>

            {/* Clarity Meter Progress */}
            <div className="space-y-1.5 relative z-10">
              <div className="w-full h-4 bg-slate-950 rounded-full overflow-hidden border border-slate-700 p-0.5">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-700',
                    clarity >= 100
                      ? 'bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400'
                      : clarity >= 60
                        ? 'bg-gradient-to-r from-amber-400 to-emerald-400'
                        : 'bg-gradient-to-r from-rose-500 via-orange-400 to-amber-400'
                  )}
                  style={{ width: `${clarity}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-bold text-slate-400">
                <span>0% Mù mờ</span>
                <span>50% Bắt đầu sáng</span>
                <span>100% Thông não (+120 XP &amp; +45 💎)</span>
              </div>
            </div>

            {recentUnlock && (
              <div className="p-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-black flex items-center gap-2 animate-in zoom-in duration-300">
                <Sparkles className="w-4 h-4 text-yellow-300 shrink-0" />
                {recentUnlock}
              </div>
            )}
          </div>

          {/* Chat Dialogue Stream */}
          <div className="premium-card p-5 space-y-4 min-h-[360px] max-h-[460px] overflow-y-auto flex flex-col">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={cn(
                  'flex flex-col max-w-[88%] space-y-1.5 animate-in fade-in duration-300',
                  m.role === 'user' ? 'self-end items-end' : 'self-start items-start'
                )}
              >
                <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 px-1">
                  {m.role === 'user' ? (
                    <span>👨‍🏫 Lời Giảng Của Bạn</span>
                  ) : (
                    <span>{activePersona.avatar} {activePersona.name}</span>
                  )}
                  {typeof m.delta === 'number' && (
                    <span className={cn('px-1.5 py-0.5 rounded text-[9px]', m.delta >= 20 ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-amber-500/15 text-amber-600 dark:text-amber-400')}>
                      {m.delta >= 0 ? `+${m.delta}% Thông Não` : `${m.delta}%`}
                    </span>
                  )}
                </div>

                <div
                  className={cn(
                    'p-4 rounded-2xl text-sm font-medium leading-relaxed shadow-sm',
                    m.role === 'user'
                      ? 'bg-primary text-white rounded-tr-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-sm border border-slate-200/70 dark:border-slate-700'
                  )}
                >
                  {m.content}
                </div>

                {m.reaction && (
                  <p className="text-[11px] font-bold text-indigo-500 dark:text-indigo-400 px-1">{m.reaction}</p>
                )}
                {m.tip && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 px-1">
                    <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0" /> {m.tip}
                  </p>
                )}
              </div>
            ))}

            {sending && (
              <div className="self-start flex items-center gap-2 px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                {activePersona.name} đang nheo mắt suy nghĩ lời giảng của bạn...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Starter Suggestion / Victory Box */}
          {completed ? (
            <div className="premium-card p-6 bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1">
                <h4 className="text-lg font-black flex items-center gap-2">
                  🎉 Thông Não Hoàn Toàn! Bạn là Giảng Viên Thiên Tài!
                </h4>
                <p className="text-xs text-emerald-100 flex items-center gap-2">
                  Nhận thưởng <Zap className="w-3.5 h-3.5 inline text-yellow-300" /> +120 XP &amp; <Gem className="w-3.5 h-3.5 inline text-cyan-200" /> +45 Đá Tri Thức!
                </p>
              </div>
              <button
                onClick={() => resetDuel(selectedPersonaId, topic)}
                className="px-5 py-2.5 bg-white text-emerald-700 font-black text-xs rounded-xl hover:bg-emerald-50 transition-all cursor-pointer shrink-0 shadow-lg"
              >
                Dạy Chủ Đề Khác
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {/* Quick Analogy Starters */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                <span className="text-[10px] font-black uppercase text-slate-400 shrink-0 flex items-center gap-1">
                  <HelpCircle className="w-3.5 h-3.5" /> Gợi ý mở câu:
                </span>
                {[
                  'Hãy tưởng tượng giống như...',
                  'Ví dụ ngoài đời thực là...',
                  'Nói cực kỳ đơn giản thì...',
                  ...(activePreset ? [activePreset.starter] : []),
                ].map((hint, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setInput(hint)}
                    className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-primary/10 hover:text-primary text-[11px] font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap transition-all cursor-pointer"
                  >
                    {hint.length > 52 ? `${hint.slice(0, 52)}...` : hint}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSend} className="flex gap-2.5">
                <div className="relative flex-1">
                  <MessageCircle className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder={`Giải thích "${topic}" thật dễ hiểu cho ${activePersona.name}...`}
                    disabled={sending}
                    className="w-full pl-10 pr-4 py-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium focus:outline-none focus:border-primary shadow-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!input.trim() || sending}
                  className="px-6 py-3.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-black text-sm rounded-2xl hover:opacity-90 disabled:opacity-40 transition-all shadow-lg shadow-emerald-500/20 flex items-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" /> Giảng Bài
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
