'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Clock, Compass, Mic, Send, Volume2, Sparkles, RotateCcw,
  Gem, Fuel, ShieldCheck, Loader2, CheckCircle2, History
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { TIME_MISSIONS, HISTORICAL_FIGURES, HistoricalFigure } from '@/data/timeMachineData';
import { playSfx } from '@/lib/soundFx';
import { addGems, unlockBadge, syncBackendXp } from '@/lib/gamification';
import { playAudioText } from '@/lib/ttsService';

interface InterviewMessage {
  role: 'user' | 'assistant';
  textEn: string;
  textVi?: string;
  funFact?: string;
  suggestions?: string[];
}

export default function TimeMachinePage() {
  const { user, refreshDbUser } = useAuth();
  const [tab, setTab] = useState<'adventure' | 'interview'>('adventure');

  // ── TAB 1: BRANCHING ADVENTURE STATE ──
  const [missionIdx, setMissionIdx] = useState(0);
  const mission = TIME_MISSIONS[missionIdx];
  const [nodeId, setNodeId] = useState(mission.startNodeId);
  const [fuel, setFuel] = useState(80);
  const [trust, setTrust] = useState(60);
  const [pathLog, setPathLog] = useState<string[]>([]);
  const [endingRewarded, setEndingRewarded] = useState(false);

  const currentNode = mission.nodes[nodeId] || mission.nodes[mission.startNodeId];

  const startMission = (idx: number) => {
    playSfx('click');
    const target = TIME_MISSIONS[idx];
    setMissionIdx(idx);
    setNodeId(target.startNodeId);
    setFuel(80);
    setTrust(60);
    setPathLog([]);
    setEndingRewarded(false);
  };

  const handleChooseBranch = async (choiceIdx: number) => {
    const choice = currentNode.choices?.[choiceIdx];
    if (!choice) return;
    playSfx('click');

    const nextFuel = Math.max(0, Math.min(100, fuel + (choice.deltaFuel || 0)));
    const nextTrust = Math.max(0, Math.min(100, trust + (choice.deltaTrust || 0)));
    setFuel(nextFuel);
    setTrust(nextTrust);
    setPathLog(prev => [...prev, choice.labelVi]);
    setNodeId(choice.nextNodeId);

    const nextNode = mission.nodes[choice.nextNodeId];
    if (nextNode?.ending && !endingRewarded) {
      setEndingRewarded(true);
      playSfx(nextNode.ending.type === 'paradox' ? 'unlock' : 'victory');
      addGems(nextNode.ending.gemReward);
      unlockBadge({
        id: `timemachine_${mission.id}`,
        title: `Nhà Du Hành ${mission.year}`,
        icon: mission.avatar,
        description: `Hoàn thành nhiệm vụ lịch sử "${mission.title}"`,
      });
      if (user) {
        await syncBackendXp(user, nextNode.ending.xpReward, `Time Machine: ${mission.title}`);
        refreshDbUser?.();
      }
    }
  };

  // ── TAB 2: LIVE AI HISTORICAL INTERVIEW STATE ──
  const [figureIdx, setFigureIdx] = useState(0);
  const figure: HistoricalFigure = HISTORICAL_FIGURES[figureIdx];
  const [langMode, setLangMode] = useState<'bilingual' | 'vi' | 'en'>('bilingual');
  const [interviewMsgs, setInterviewMsgs] = useState<InterviewMessage[]>([
    {
      role: 'assistant',
      textEn: HISTORICAL_FIGURES[0].greetingEn,
      textVi: HISTORICAL_FIGURES[0].greetingVi,
      suggestions: HISTORICAL_FIGURES[0].starterQuestions,
    },
  ]);
  const [questionInput, setQuestionInput] = useState('');
  const [interviewing, setInterviewing] = useState(false);
  const [questionsAskedCount, setQuestionsAskedCount] = useState(0);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [interviewMsgs, interviewing]);

  const switchFigure = (idx: number) => {
    playSfx('click');
    const f = HISTORICAL_FIGURES[idx];
    setFigureIdx(idx);
    setInterviewMsgs([
      {
        role: 'assistant',
        textEn: f.greetingEn,
        textVi: f.greetingVi,
        suggestions: f.starterQuestions,
      },
    ]);
    setQuestionInput('');
  };

  const handleAskFigure = async (overrideQ?: string) => {
    const q = (overrideQ ?? questionInput).trim();
    if (!q || interviewing) return;
    playSfx('click');

    const updatedHistory: InterviewMessage[] = [...interviewMsgs, { role: 'user', textEn: q }];
    setInterviewMsgs(updatedHistory);
    if (!overrideQ) setQuestionInput('');
    setInterviewing(true);

    try {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const res = await fetch(`${API_BASE}/ai/historical-interview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          figureName: figure.name,
          figureRole: figure.role,
          era: figure.era,
          question: q,
          languageMode: langMode,
          history: updatedHistory.map(m => ({ role: m.role, content: m.textEn })),
        }),
      });

      const data = res.ok
        ? await res.json()
        : {
            replyEn: `Ah, what a thoughtful question from the future! Here in ${figure.era}, every breakthrough begins when we stay curious and never stop testing our ideas.`,
            replyVi: `Một câu hỏi thật sâu sắc từ tương lai! Ở thời đại ${figure.era}, mọi bước đột phá đều bắt đầu khi ta giữ trọn trí tò mò và kiên trì thử nghiệm.`,
            historicalFunFact: `${figure.name} là một trong những biểu tượng sáng tạo vĩ đại nhất lịch sử (${figure.era}).`,
            followUpSuggestions: figure.starterQuestions.slice(0, 2),
          };

      playSfx('unlock');
      setInterviewMsgs(prev => [
        ...prev,
        {
          role: 'assistant',
          textEn: data.replyEn,
          textVi: data.replyVi,
          funFact: data.historicalFunFact,
          suggestions: Array.isArray(data.followUpSuggestions) ? data.followUpSuggestions : [],
        },
      ]);

      const nextCount = questionsAskedCount + 1;
      setQuestionsAskedCount(nextCount);
      if (nextCount === 3) {
        addGems(25);
        unlockBadge({
          id: 'chronos_journalist',
          title: 'Phóng Viên Vượt Thời Gian',
          icon: '🎙️',
          description: 'Thực hiện thành công 3 lượt phỏng vấn cùng nhân vật lịch sử!',
        });
        if (user) {
          await syncBackendXp(user, 90, `Historical Interview with ${figure.name}`);
          refreshDbUser?.();
        }
      }
    } catch {
      setInterviewMsgs(prev => [
        ...prev,
        {
          role: 'assistant',
          textEn: `Greetings! Even across static on the time-radio, remember this: keep questioning everything and learning boldly.`,
          textVi: `Chào bạn! Dù sóng vô tuyến thời gian hơi nhiễu, hãy nhớ rằng: luôn mạnh dạn đặt câu hỏi và học hỏi không ngừng.`,
        },
      ]);
    } finally {
      setInterviewing(false);
    }
  };

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-500">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-gradient-to-br from-indigo-600 to-purple-700 rounded-2xl text-white shadow-xl shadow-indigo-500/20">
            <Clock className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl md:text-3xl font-black text-slate-800 dark:text-slate-100 tracking-tight">
                Cỗ Máy Thời Gian Chronos
              </h1>
              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30">
                Time Machine RPG
              </span>
            </div>
            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 font-medium">
              Nhập vai xử lý sự cố tại các cột mốc lịch sử hoặc phỏng vấn trực tiếp các nhà phát minh huyền thoại!
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700 self-start md:self-auto">
          <button
            onClick={() => { playSfx('click'); setTab('adventure'); }}
            className={cn(
              'px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer',
              tab === 'adventure' ? 'bg-white dark:bg-slate-900 text-primary shadow-sm' : 'text-slate-500'
            )}
          >
            <Compass className="w-4 h-4" /> Truyện Phân Nhánh CYOA
          </button>
          <button
            onClick={() => { playSfx('click'); setTab('interview'); }}
            className={cn(
              'px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer',
              tab === 'interview' ? 'bg-white dark:bg-slate-900 text-primary shadow-sm' : 'text-slate-500'
            )}
          >
            <Mic className="w-4 h-4" /> Phỏng Vấn Vĩ Nhân (AI)
          </button>
        </div>
      </header>

      {/* TAB 1: BRANCHING CHOOSE YOUR OWN ADVENTURE */}
      {tab === 'adventure' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Mission List & Telemetry */}
          <div className="lg:col-span-4 space-y-5">
            <div className="premium-card p-5 space-y-3">
              <h2 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                <History className="w-4 h-4 text-primary" /> Chọn Cột Mốc Lịch Sử
              </h2>
              <div className="space-y-2.5">
                {TIME_MISSIONS.map((m, idx) => (
                  <button
                    key={m.id}
                    onClick={() => startMission(idx)}
                    className={cn(
                      'w-full p-4 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer',
                      idx === missionIdx
                        ? 'border-primary bg-primary/5 dark:bg-primary/10 shadow-md'
                        : 'border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    )}
                  >
                    <div className={cn('w-12 h-12 rounded-2xl bg-gradient-to-br flex items-center justify-center text-2xl shrink-0 text-white shadow', m.gradient)}>
                      {m.avatar}
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-black text-primary uppercase">{m.year} • {m.location}</span>
                      <p className="font-black text-sm text-slate-800 dark:text-white truncate">{m.title}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{m.role}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Live Mission Telemetry */}
            <div className="premium-card p-5 space-y-4">
              <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">Thông Số Nhiệm Vụ</h3>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400"><Fuel className="w-3.5 h-3.5" /> Tài Nguyên / Thời Gian</span>
                    <span>{fuel}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-amber-400 transition-all duration-500" style={{ width: `${fuel}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400"><ShieldCheck className="w-3.5 h-3.5" /> Niềm Tin Hệ Thống</span>
                    <span>{trust}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${trust}%` }} />
                  </div>
                </div>
              </div>

              {pathLog.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <p className="text-[10px] font-black uppercase text-slate-400">Các Quyết Định Đã Chọn:</p>
                  {pathLog.map((step, i) => (
                    <p key={i} className="text-[11px] text-slate-500 dark:text-slate-400">• {step}</p>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Story Terminal Stage */}
          <div className="lg:col-span-8">
            <div className={cn('premium-card p-6 md:p-8 text-white rounded-[2rem] bg-gradient-to-br border border-white/15 space-y-6 shadow-2xl', mission.gradient)}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-white/15 text-cyan-200">
                    {mission.year} • {currentNode.timestamp}
                  </span>
                  <h2 className="text-2xl font-black mt-2">{mission.title}</h2>
                </div>
                <button
                  onClick={() => startMission(missionIdx)}
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Chơi Lại
                </button>
              </div>

              {/* Authentic English Radio Transmission */}
              <div className="p-4 rounded-2xl bg-black/45 border border-cyan-400/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-cyan-300">📡 Tín Hiệu Vô Tuyến Gốc (EN)</span>
                  <button
                    onClick={() => playAudioText(currentNode.radioEn)}
                    className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Nghe
                  </button>
                </div>
                <p className="font-mono text-sm md:text-base italic text-cyan-100 leading-relaxed">{currentNode.radioEn}</p>
              </div>

              {/* Vietnamese Narrative */}
              <p className="text-base md:text-lg font-medium leading-relaxed text-slate-100">
                {currentNode.narrativeVi}
              </p>

              {/* Branching Choices or Ending Card */}
              {currentNode.ending ? (
                <div className="p-6 rounded-3xl bg-black/40 border border-amber-400/40 space-y-4 animate-in zoom-in-95 duration-400">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className={cn(
                      'px-3 py-1 rounded-full text-xs font-black',
                      currentNode.ending.type === 'legend' ? 'bg-amber-400 text-slate-950' : currentNode.ending.type === 'hero' ? 'bg-emerald-400 text-slate-950' : 'bg-rose-500 text-white'
                    )}>
                      {currentNode.ending.title}
                    </span>
                    <span className="text-xs font-black text-cyan-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> +{currentNode.ending.xpReward} XP &amp; +{currentNode.ending.gemReward} <Gem className="w-3.5 h-3.5 inline" />
                    </span>
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">{currentNode.ending.summary}</p>
                  <button
                    onClick={() => startMission(missionIdx)}
                    className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs cursor-pointer"
                  >
                    Thử Nhánh Lịch Sử Khác ↻
                  </button>
                </div>
              ) : (
                <div className="space-y-3 pt-2">
                  <p className="text-xs font-black uppercase tracking-widest text-amber-300">⚡ Bạn sẽ hành động ra sao?</p>
                  <div className="space-y-2.5">
                    {currentNode.choices?.map((choice, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleChooseBranch(idx)}
                        className="w-full p-4 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 hover:border-amber-300 text-left transition-all cursor-pointer group"
                      >
                        <p className="font-black text-sm text-white group-hover:text-amber-300 transition-colors">
                          {idx + 1}. {choice.labelVi}
                        </p>
                        <p className="text-xs font-mono text-cyan-200/80 mt-1">→ &quot;{choice.labelEn}&quot;</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LIVE AI HISTORICAL FIGURE INTERVIEW */}
      {tab === 'interview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Figure Roster */}
          <div className="lg:col-span-4 space-y-4">
            <div className="premium-card p-5 space-y-3">
              <h2 className="text-xs font-black uppercase tracking-widest text-slate-400">🎙️ Chọn Nhân Vật Phỏng Vấn</h2>
              <div className="space-y-2.5">
                {HISTORICAL_FIGURES.map((f, idx) => (
                  <button
                    key={f.id}
                    onClick={() => switchFigure(idx)}
                    className={cn(
                      'w-full p-3.5 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer',
                      idx === figureIdx
                        ? 'border-primary bg-primary/5 dark:bg-primary/10 shadow-md'
                        : 'border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    )}
                  >
                    <div className={cn('w-12 h-12 rounded-2xl bg-gradient-to-br flex items-center justify-center text-2xl text-white shrink-0 shadow', f.gradient)}>
                      {f.avatar}
                    </div>
                    <div className="min-w-0">
                      <p className="font-black text-sm text-slate-800 dark:text-white truncate">{f.name}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{f.role}</p>
                      <span className="text-[10px] font-bold text-primary">{f.era}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="premium-card p-5 space-y-3">
              <p className="text-xs font-black uppercase tracking-widest text-slate-400">Ngôn Ngữ Phản Hồi</p>
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                {[
                  { id: 'bilingual', label: 'Song ngữ' },
                  { id: 'en', label: 'English' },
                  { id: 'vi', label: 'Tiếng Việt' },
                ].map(l => (
                  <button
                    key={l.id}
                    onClick={() => setLangMode(l.id as 'bilingual' | 'vi' | 'en')}
                    className={cn(
                      'py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer',
                      langMode === l.id ? 'bg-white dark:bg-slate-900 text-primary shadow-sm' : 'text-slate-500'
                    )}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-500">
                Đã phỏng vấn: <strong className="text-primary">{questionsAskedCount}/3</strong> câu (Đạt 3 câu mở khóa huy hiệu +90 XP &amp; +25 💎!).
              </p>
            </div>
          </div>

          {/* Live Interview Chat */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className={cn('premium-card p-5 text-white bg-gradient-to-r rounded-3xl flex items-center justify-between gap-4', figure.gradient)}>
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-black/30 border border-white/20 flex items-center justify-center text-3xl">
                  {figure.avatar}
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest bg-black/25 px-2.5 py-0.5 rounded-full">
                    Tín Hiệu Thời Gian • {figure.era}
                  </span>
                  <h3 className="text-xl font-black mt-0.5">{figure.name}</h3>
                  <p className="text-xs text-white/85">{figure.role}</p>
                </div>
              </div>
              <button
                onClick={() => switchFigure(figureIdx)}
                className="px-3.5 py-2 rounded-xl bg-black/25 hover:bg-black/40 text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Mới
              </button>
            </div>

            <div className="premium-card p-5 space-y-4 min-h-[340px] max-h-[440px] overflow-y-auto flex flex-col">
              {interviewMsgs.map((m, idx) => (
                <div key={idx} className={cn('flex flex-col max-w-[90%] space-y-1.5', m.role === 'user' ? 'self-end items-end' : 'self-start items-start')}>
                  {m.role === 'user' ? (
                    <div className="p-3.5 rounded-2xl rounded-tr-sm bg-primary text-white text-sm font-semibold">
                      {m.textEn}
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl rounded-tl-sm bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2.5">
                      {(langMode === 'bilingual' || langMode === 'en') && (
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-bold text-slate-900 dark:text-white leading-relaxed">{m.textEn}</p>
                          <button
                            onClick={() => playAudioText(m.textEn)}
                            className="p-1.5 rounded-lg bg-white dark:bg-slate-900 text-primary hover:bg-primary/10 shrink-0 cursor-pointer"
                            title="Nghe giọng đọc"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                      {(langMode === 'bilingual' || langMode === 'vi') && m.textVi && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 border-t border-slate-200 dark:border-slate-700 pt-2 leading-relaxed">
                          🇻🇳 {m.textVi}
                        </p>
                      )}
                      {m.funFact && (
                        <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5 pt-1">
                          <Sparkles className="w-3.5 h-3.5 shrink-0" /> Fact lịch sử: {m.funFact}
                        </p>
                      )}
                      {m.suggestions && m.suggestions.length > 0 && idx === interviewMsgs.length - 1 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {m.suggestions.map((s, sIdx) => (
                            <button
                              key={sIdx}
                              onClick={() => handleAskFigure(s)}
                              className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-primary text-[11px] font-bold text-primary cursor-pointer"
                            >
                              💬 {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {interviewing && (
                <div className="self-start flex items-center gap-2 px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  Đang kết nối tín hiệu xuyên thời gian tới {figure.name}...
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <form
              onSubmit={e => {
                e.preventDefault();
                handleAskFigure();
              }}
              className="flex gap-2.5"
            >
              <input
                type="text"
                value={questionInput}
                onChange={e => setQuestionInput(e.target.value)}
                placeholder={`Đặt câu hỏi tiếng Anh hoặc tiếng Việt cho ${figure.name}...`}
                disabled={interviewing}
                className="flex-1 px-4 py-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium focus:outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={!questionInput.trim() || interviewing}
                className="px-6 py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-black text-sm rounded-2xl hover:opacity-90 disabled:opacity-40 cursor-pointer flex items-center gap-2"
              >
                <Send className="w-4 h-4" /> Hỏi
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
