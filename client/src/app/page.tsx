'use client';

import React, { memo, useMemo, useState, useEffect } from 'react';
import { 
  Flame, 
  Target, 
  Award, 
  Clock, 
  TrendingUp, 
  ChevronRight,
  BookOpen,
  PenTool,
  Sparkles, 
  ArrowRight,
  MessageSquare
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

// Memoized Mini Calendar component - only re-renders when date changes
const MiniCalendar = memo(function MiniCalendar({ ictDate }: { ictDate: Date }) {
  const dateString = ictDate.toDateString();
  const days = useMemo(() => {
    const year = ictDate.getFullYear();
    const month = ictDate.getMonth();
    const todayDate = ictDate.getDate();

    const firstDay = new Date(year, month, 1);
    let startDayOfWeek = firstDay.getDay(); 
    startDayOfWeek = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;

    const totalDays = new Date(year, month + 1, 0).getDate();
    const daysArr = [];

    for (let i = 0; i < startDayOfWeek; i++) {
      daysArr.push(<div key={`empty-${i}`} className="w-6 h-6" />);
    }

    for (let d = 1; d <= totalDays; d++) {
      const isToday = d === todayDate;
      daysArr.push(
        <div 
          key={d} 
          className={cn(
            "w-6 h-6 rounded-lg text-[9px] font-black flex items-center justify-center transition-all",
            isToday 
              ? "bg-primary text-white shadow-md shadow-primary/30 scale-110" 
              : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          )}
        >
          {d}
        </div>
      );
    }
    return daysArr;
  }, [dateString, ictDate]);

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-7 gap-1 text-[8px] font-bold text-slate-400 dark:text-slate-500 text-center uppercase tracking-wider">
        <span>T2</span><span>T3</span><span>T4</span><span>T5</span><span>T6</span><span>T7</span><span>CN</span>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {days}
      </div>
    </div>
  );
});

// Memoized ICT Clock Widget
const IctClockWidget = memo(function IctClockWidget() {
  const [vietnamTime, setVietnamTime] = useState<Date | null>(null);

  useEffect(() => {
    const updateTime = () => {
      const d = new Date();
      const utc = d.getTime() + (d.getTimezoneOffset() * 60000);
      const ictTime = new Date(utc + (3600000 * 7));
      setVietnamTime(ictTime);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="premium-card p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-black text-slate-800 dark:text-slate-100 text-xs flex items-center gap-1.5 uppercase tracking-wider">
          <Clock className="w-4 h-4 text-primary animate-pulse" /> Giờ Việt Nam (ICT)
        </h3>
        <span className="text-[8px] font-black text-primary bg-primary/10 px-2 py-0.5 rounded uppercase tracking-wider">
          UTC+7
        </span>
      </div>
      
      <div className="bg-slate-900 text-white rounded-2xl p-4 text-center relative overflow-hidden shadow-inner">
        <span className="text-3xl font-black tabular-nums tracking-widest block">
          {vietnamTime ? vietnamTime.toLocaleTimeString('vi-VN') : '--:--:--'}
        </span>
        <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 block mt-1">
          {vietnamTime ? vietnamTime.toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : ''}
        </span>
        <div className="absolute -right-6 -bottom-6 w-16 h-16 bg-primary/10 rounded-full blur-xl" />
      </div>

      <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
        {vietnamTime && <MiniCalendar ictDate={vietnamTime} />}
      </div>

      <Link href="/checkin" className="w-full text-center block py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-xs font-black uppercase tracking-widest text-slate-600 dark:text-slate-300 transition-all">
        Lịch sử điểm danh ➜
      </Link>
    </div>
  );
});

export default function Dashboard() {
  const { user, dbUser, refreshDbUser, loading } = useAuth();
  const router = useRouter();

  // Instant 0ms load with LocalStorage caching
  const [stats, setStats] = useState(() => {
    if (typeof window !== 'undefined') {
      const cached = localStorage.getItem('dash_stats');
      if (cached) try { return JSON.parse(cached); } catch (e) {}
    }
    return { wordsLearned: 0, oxfordLearned: 0, totalOxford: 3000 };
  });

  const [reviewDue, setReviewDue] = useState(() => {
    if (typeof window !== 'undefined') {
      return Number(localStorage.getItem('dash_review_due') || 0);
    }
    return 0;
  });

  const [needsReview, setNeedsReview] = useState(false);

  const [checkedIn, setCheckedIn] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('dash_checked_in') === 'true';
    }
    return false;
  });

  const [checkingIn, setCheckingIn] = useState(false);
  const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

  const handleCheckin = async () => {
    if (!user || checkingIn || checkedIn) return;
    try {
      setCheckingIn(true);
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/users/checkin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        setCheckedIn(true);
        if (typeof window !== 'undefined') localStorage.setItem('dash_checked_in', 'true');
        if (refreshDbUser) refreshDbUser();
      }
    } catch (err) {
      console.warn('Failed to checkin:', err);
    } finally {
      setCheckingIn(false);
    }
  };

  // Instant background data sync
  useEffect(() => {
    if (user) {
      user.getIdToken(false).then(token => {
        const headers = { 'Authorization': `Bearer ${token}` };

        Promise.all([
          fetch(`${API_BASE}/vocabulary/stats`, { headers }).then(r => r.ok ? r.json() : null),
          fetch(`${API_BASE}/vocabulary/daily-review-status`, { headers }).then(r => r.ok ? r.json() : null),
          fetch(`${API_BASE}/users/checkin-status`, { headers }).then(r => r.ok ? r.json() : null)
        ]).then(([statsData, reviewData, checkinData]) => {
          if (statsData) {
            setStats(statsData);
            if (typeof window !== 'undefined') localStorage.setItem('dash_stats', JSON.stringify(statsData));
          }
          if (reviewData) {
            setReviewDue(reviewData.dueCount || 0);
            setNeedsReview(reviewData.needsReminder || false);
            if (typeof window !== 'undefined') localStorage.setItem('dash_review_due', String(reviewData.dueCount || 0));
          }
          if (checkinData) {
            setCheckedIn(checkinData.checkedIn);
            if (typeof window !== 'undefined') localStorage.setItem('dash_checked_in', String(checkinData.checkedIn));
          }
        }).catch(err => console.warn("Dashboard fetch error:", err));
      });
    }
  }, [user, API_BASE]);

  const oxfordPct = useMemo(() => {
    return (((stats?.oxfordLearned || 0) / 3000) * 100).toFixed(1);
  }, [stats?.oxfordLearned]);

  const oxfordStrokeDash = useMemo(() => {
    return `${((stats?.oxfordLearned || 0) / 3000) * 326.7} 326.7`;
  }, [stats?.oxfordLearned]);

  if (loading && !user) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] space-y-4">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 dark:text-slate-500 font-bold text-xs">Đang tải nhanh dữ liệu bảng điều khiển...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-12 py-10 animate-in fade-in slide-in-from-bottom-4 duration-1000">
        <section className="text-center space-y-6 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary font-bold text-sm mb-4">
            <Sparkles className="w-4 h-4" />
            AI-Powered English Learning
          </div>
          <h1 className="text-5xl md:text-6xl font-black leading-tight">
            Master English with <span className="gradient-text">EngBot</span>
          </h1>
          <p className="text-xl text-slate-500 dark:text-slate-400 font-medium">
            Personalized coaching, real-time feedback, and interactive roleplay. 
            Join thousands of learners worldwide.
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-6">
            <button 
              onClick={() => router.push('/login')}
              className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-bold text-lg hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/20 flex items-center gap-2 group cursor-pointer"
            >
              Get Started for Free
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <button className="px-8 py-4 glass border rounded-2xl font-bold text-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer">
              Watch Demo
            </button>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-10">
          <div className="premium-card p-8 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-blue-500">
              <MessageSquare className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold">Smart AI Chat</h3>
            <p className="text-slate-500 dark:text-slate-400">Natural conversations with EngBot to improve your speaking fluency.</p>
          </div>
          <div className="premium-card p-8 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-500/10 flex items-center justify-center text-purple-500">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold">Smart SRS</h3>
            <p className="text-slate-500 dark:text-slate-400">Scientific vocabulary learning system that remembers what you forget.</p>
          </div>
          <div className="premium-card p-8 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-500/10 flex items-center justify-center text-rose-500">
              <Target className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold">Real-time Coaching</h3>
            <p className="text-slate-500 dark:text-slate-400">Instant grammar and pronunciation feedback while you write or speak.</p>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Daily Check-in Notification */}
      {!checkedIn ? (
        <div className="premium-card p-6 bg-gradient-to-r from-amber-500 to-orange-600 text-white flex flex-col md:flex-row items-center justify-between gap-4 animate-in slide-in-from-top-4 relative overflow-hidden shadow-xl shadow-orange-500/20">
          <div className="flex items-center gap-4 relative z-10">
            <div className="w-12 h-12 rounded-full bg-white/20 text-white flex items-center justify-center shadow-inner">
              <Flame className="w-6 h-6 animate-pulse text-yellow-300" />
            </div>
            <div>
              <p className="text-lg font-black">Điểm Danh Hằng Ngày! 🌟</p>
              <p className="text-xs text-white/80 font-medium">
                Điểm danh hôm nay để tiếp tục chuỗi ngày học tập và nhận ngay <strong className="text-yellow-300">+50 XP</strong>!
                <Link href="/checkin" className="underline font-bold text-yellow-200 ml-1.5 hover:text-white transition-all">Xem lịch sử</Link>
              </p>
            </div>
          </div>
          <button 
            onClick={handleCheckin} 
            disabled={checkingIn}
            className="px-8 py-3 bg-white dark:bg-slate-900 text-orange-600 dark:text-orange-400 rounded-2xl font-black text-sm hover:bg-orange-50 dark:hover:bg-orange-500/10 transition-all shadow-md relative z-10 disabled:opacity-50 cursor-pointer"
          >
            {checkingIn ? 'ĐANG ĐIỂM DANH...' : 'ĐIỂM DANH NGAY'}
          </button>
          <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-white/10 rounded-full blur-2xl" />
        </div>
      ) : (
        <div className="premium-card p-4 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-100 flex items-center justify-between gap-4 animate-in slide-in-from-top-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Flame className="w-5 h-5 text-yellow-200" />
            </div>
            <div>
              <p className="text-sm font-black text-emerald-950 dark:text-emerald-50">Hôm nay bạn đã điểm danh thành công! 🎉</p>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Bảo vệ chuỗi hoạt động học tập hằng ngày và nâng cao trình độ tiếng Anh.</p>
            </div>
          </div>
          <Link href="/checkin" className="px-6 py-2 bg-emerald-500 text-white rounded-xl font-bold text-xs hover:bg-emerald-600 transition-all shadow-md">
            CHI TIẾT LỊCH SỬ
          </Link>
        </div>
      )}

      {/* Review Reminder Notification */}
      {(needsReview || reviewDue > 0) && (
        <div className="premium-card p-4 bg-rose-50 dark:bg-rose-500/10 border-rose-100 flex items-center justify-between gap-4 animate-in slide-in-from-top-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-lg shadow-rose-500/20">
              <Clock className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <p className="text-sm font-black text-rose-900 dark:text-rose-100">Đã đến lúc ôn tập từ vựng!</p>
              <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                {reviewDue > 0 
                  ? `Bạn có ${reviewDue} từ cần được ôn tập lại hôm nay.`
                  : 'Hãy ôn tập lại từ vựng mỗi ngày để ghi nhớ tốt hơn!'}
              </p>
            </div>
          </div>
          <Link href="/review" className="px-6 py-2 bg-rose-500 text-white rounded-xl font-bold text-xs hover:bg-rose-600 transition-all shadow-md">
            ÔN TẬP NGAY
          </Link>
        </div>
      )}

      {/* Header Section */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Hi, {user.displayName?.split(' ')[0] || 'Learner'}! 👋</h1>
          <p className="text-slate-500 dark:text-slate-400">
            {dbUser?.streak ? `You're on a ${dbUser.streak}-day streak. Keep it up!` : 'Start your first learning session today!'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2 premium-card">
            <Flame className="w-5 h-5 text-orange-500 fill-orange-500" />
            <span className="font-bold">{dbUser?.streak || 0} Days</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 premium-card">
            <Award className="w-5 h-5 text-yellow-500" />
            <span className="font-bold">Level {dbUser?.level || 1}</span>
          </div>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Words Learned', value: (stats?.wordsLearned ?? 0).toString(), sub: 'Total saved words', icon: BookOpen, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/10' },
          { label: 'Oxford 3000™', value: `${oxfordPct}%`, sub: `${stats?.oxfordLearned || 0} / 3000 learned`, icon: Target, color: 'text-rose-500', bg: 'bg-rose-50 dark:bg-rose-500/10' },
          { label: 'XP Points', value: dbUser?.xp?.toLocaleString() || '0', sub: 'Ranking...', icon: TrendingUp, color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-500/10' },
          { label: 'Learning Time', value: '1.5h', sub: 'This week', icon: Clock, color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-500/10' },
        ].map((stat, i) => (
          <div key={i} className="premium-card p-6 flex items-start justify-between group cursor-pointer hover:premium-card-hover">
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{stat.label}</p>
              <h3 className="text-2xl font-bold mt-1">{stat.value}</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 font-medium">{stat.sub}</p>
            </div>
            <div className={cn("p-3 rounded-xl", stat.bg)}>
              <stat.icon className={cn("w-6 h-6", stat.color)} />
            </div>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Daily Goal & Main Actions */}
        <div className="lg:col-span-2 space-y-8">
          <div className="premium-card p-8 gradient-bg text-white relative overflow-hidden">
            <div className="relative z-10">
              <h2 className="text-2xl font-bold mb-2">EngBot Intelligence</h2>
              <p className="text-white/80 mb-6">Your personal AI mentor is ready to help you improve today.</p>
              
              <div className="flex flex-wrap gap-4">
                <Link href="/chat" className="px-6 py-3 bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 rounded-xl font-bold hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors shadow-lg shadow-black/10">
                  Talk to EngBot
                </Link>
                <Link href="/learn" className="px-6 py-3 bg-white/20 backdrop-blur-md text-white border border-white/30 rounded-xl font-bold hover:bg-white/30 transition-colors">
                  Learn Vocabulary
                </Link>
              </div>
            </div>
            <div className="absolute -right-8 -bottom-8 w-48 h-48 bg-white/10 rounded-full blur-3xl" />
            <div className="absolute right-12 top-4 w-24 h-24 bg-white/10 rounded-full blur-2xl" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Link href="/chat" className="premium-card p-6 hover:premium-card-hover cursor-pointer group">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-blue-50 dark:bg-blue-500/10 rounded-xl">
                  <MessageSquare className="w-6 h-6 text-blue-500" />
                </div>
                <ChevronRight className="w-5 h-5 text-slate-300 group-hover:translate-x-1 transition-transform" />
              </div>
              <h3 className="font-bold text-lg">AI Chat Practice</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Start a conversation with EngBot and get instant feedback.</p>
            </Link>
            <Link href="/journal" className="premium-card p-6 hover:premium-card-hover cursor-pointer group">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-rose-50 dark:bg-rose-500/10 rounded-xl">
                  <PenTool className="w-6 h-6 text-rose-500" />
                </div>
                <ChevronRight className="w-5 h-5 text-slate-300 group-hover:translate-x-1 transition-transform" />
              </div>
              <h3 className="font-bold text-lg">Writing Journal</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Write your daily journal and let EngBot check your grammar.</p>
            </Link>
            <Link href="/tenses" className="premium-card p-6 hover:premium-card-hover cursor-pointer group">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-emerald-50 dark:bg-emerald-500/10 rounded-xl">
                  <Clock className="w-6 h-6 text-emerald-500" />
                </div>
                <ChevronRight className="w-5 h-5 text-slate-300 group-hover:translate-x-1 transition-transform" />
              </div>
              <h3 className="font-bold text-lg">5 Tenses AI</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Học 5 thì cốt lõi cơ bản đến nâng cao và phản xạ nhanh cùng AI.</p>
            </Link>
          </div>

          {/* Interactive Worlds & Labs Discovery */}
          <div className="premium-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-base text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                Khu Vui Chơi &amp; Phòng Thí Nghiệm Tương Tác
              </h3>
              <Link href="/games" className="text-xs font-black text-primary hover:underline flex items-center gap-1">
                Vào Game Hub <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { href: '/games', icon: '⚔️', title: 'Đấu Trùm RPG', desc: 'Combo, Khiên, 50/50' },
                { href: '/feynman', icon: '👽', title: 'Feynman AI Duel', desc: 'Dạy Alien & Bé Bi' },
                { href: '/focus', icon: '🏝️', title: 'Focus World', desc: 'Pomodoro + Mix Âm' },
                { href: '/collection', icon: '🎴', title: 'Gacha Thẻ SRS', desc: 'Triệu hồi & Tiến hóa' },
                { href: '/games', icon: '🔐', title: 'Thoát Hiểm 4p', desc: 'Giải mã & Vá bug' },
                { href: '/daily', icon: '🧩', title: 'Daily Wordle', desc: 'Emoji 60s & 16→4' },
                { href: '/timemachine', icon: '⏳', title: 'Cỗ Máy Thời Gian', desc: 'CYOA & Phỏng vấn' },
                { href: '/lab', icon: '🧪', title: 'Phòng Lab Điên', desc: 'Audio, Vật lý, Code' },
              ].map((item, i) => (
                <Link
                  key={i}
                  href={item.href}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 hover:bg-primary/10 border border-slate-100 dark:border-slate-800 hover:border-primary/40 transition-all group"
                >
                  <div className="text-2xl mb-1 group-hover:scale-110 transition-transform inline-block">{item.icon}</div>
                  <p className="font-black text-xs text-slate-800 dark:text-slate-100 truncate">{item.title}</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">{item.desc}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Vietnam Time & Calendar Widget */}
          <IctClockWidget />

          <div className="premium-card p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-lg">Oxford 3000™</h3>
              <span className="text-xs font-bold text-primary px-2 py-1 bg-primary/10 rounded-full">
                {stats?.oxfordLearned || 0} / 3000
              </span>
            </div>
            
            {/* SVG Progress Ring */}
            <div className="flex justify-center mb-6">
              <div className="relative w-36 h-36">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#e2e8f0" strokeWidth="10" className="dark:stroke-slate-700" />
                  <circle 
                    cx="60" cy="60" r="52" fill="none" 
                    stroke="url(#progressGrad)" strokeWidth="10" strokeLinecap="round"
                    strokeDasharray={oxfordStrokeDash}
                    className="transition-all duration-1000 ease-out"
                  />
                  <defs>
                    <linearGradient id="progressGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#3b82f6" />
                      <stop offset="100%" stopColor="#8b5cf6" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-black text-slate-800 dark:text-slate-100">
                    {Math.round(Number(oxfordPct))}%
                  </span>
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Complete</span>
                </div>
              </div>
            </div>

            {/* Level Breakdown Mini Bars */}
            <div className="space-y-2.5">
              {[
                { level: 'A1', color: 'bg-green-400', desc: 'Beginner' },
                { level: 'A2', color: 'bg-emerald-400', desc: 'Elementary' },
                { level: 'B1', color: 'bg-blue-400', desc: 'Intermediate' },
                { level: 'B2', color: 'bg-purple-400', desc: 'Upper-Int' },
              ].map(l => (
                <div key={l.level} className="flex items-center gap-3">
                  <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 w-6">{l.level}</span>
                  <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div className={`h-full ${l.color} rounded-full transition-all duration-700`} style={{ width: '30%' }} />
                  </div>
                  <span className="text-[10px] font-bold text-slate-300 w-16 text-right">{l.desc}</span>
                </div>
              ))}
            </div>

            <div className="flex gap-3 mt-6">
              <Link href="/learn" className="flex-1 text-center py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:opacity-90 transition-all">
                Learn Now
              </Link>
              <Link href="/dictionary/wordlist" className="flex-1 text-center py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                Browse
              </Link>
            </div>
          </div>

          <div className="premium-card p-6 bg-slate-900 text-white relative overflow-hidden group">
            <div className="relative z-10">
              <h3 className="font-bold mb-2">Join Leaderboard</h3>
              <p className="text-slate-400 dark:text-slate-500 text-sm mb-4">Compete with other learners and win weekly rewards.</p>
              <Link href="/leaderboard" className="w-full block text-center py-2.5 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl text-sm font-bold hover:opacity-90 transition-opacity">
                View Rankings
              </Link>
            </div>
            <div className="absolute -right-4 -top-4 w-20 h-20 bg-primary/20 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" />
          </div>
        </div>
      </div>
    </div>
  );
}
