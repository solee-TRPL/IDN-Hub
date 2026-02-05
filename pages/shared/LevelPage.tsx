
import React from 'react';
import { User, UserRole, BadgeTier } from '../../types';
import { 
  CheckCircle2, 
  Zap, 
  BookOpen, 
  Trophy, 
  Target, 
  Brain, 
  Heart,
  ChevronRight,
  ShieldCheck,
  Star,
  Info,
  LineChart,
  UserCheck,
  Search,
  Award
} from 'lucide-react';

const LEVEL_DATA = [
  {
    tier: BadgeTier.NEWBIE,
    range: '0 - 500 XP',
    min: 0,
    max: 500,
    userBenefit: 'Akses dasar ke portal lowongan kerja publik.',
    partnerBenefit: 'Talenta potensial yang baru menyelesaikan pelatihan dasar. Cocok untuk posisi Internship atau Junior Support.',
    color: 'text-slate-400',
    bgColor: 'bg-slate-50',
    icon: <ShieldCheck size={20} />,
  },
  {
    tier: BadgeTier.SPECIALIST,
    range: '501 - 2.000 XP',
    min: 501,
    max: 2000,
    userBenefit: 'Badge "Verified Learner" & prioritas kurasi profil.',
    partnerBenefit: 'Alumni yang konsisten meningkatkan skill. Memiliki pemahaman teknis yang solid untuk peran operasional.',
    color: 'text-blue-500',
    bgColor: 'bg-blue-50/50',
    icon: <Star size={20} />,
  },
  {
    tier: BadgeTier.EXPERT,
    range: '2.001 - 5.000 XP',
    min: 2001,
    max: 5000,
    userBenefit: 'Akses ke "Priority Job Feed" (Loker Premium) & Gaji Tinggi.',
    partnerBenefit: 'Top 15% talenta dengan jam terbang lab yang tinggi. Mandiri dalam troubleshooting dan konfigurasi kompleks.',
    color: 'text-id-red',
    bgColor: 'bg-red-50/50',
    icon: <Zap size={20} className="fill-id-red" />,
  },
  {
    tier: BadgeTier.LEGEND,
    range: '> 5.000 XP',
    min: 5001,
    max: 999999,
    userBenefit: 'Rekomendasi "Top Talent" langsung ke inbox Partner Utama.',
    partnerBenefit: 'Talenta elit dengan kepemimpinan teknis. Memiliki etos kerja tinggi dan kontribusi nyata di komunitas.',
    color: 'text-amber-500',
    bgColor: 'bg-amber-50',
    icon: <Trophy size={20} className="fill-amber-500" />,
  }
];

const LevelPage: React.FC<{ user: User }> = ({ user }) => {
  const isPartner = user.role === UserRole.PARTNER;

  return (
    <div className="max-w-6xl mx-auto py-4 animate-in fade-in duration-700">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start mb-10 gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight leading-none">
            {isPartner ? 'Panduan Kompetensi Alumni' : 'Sistem Leveling'}
          </h1>
          <p className="text-xs font-medium text-slate-400">
            {isPartner 
              ? 'Standar pengukuran kualitas dan dedikasi talenta berdasarkan aktivitas ekosistem.' 
              : 'Tingkatkan XP Anda untuk membuka akses eksklusif ke Partner ID-Networks.'}
          </p>
        </div>
        
        {isPartner ? (
          <div className="bg-slate-900 px-5 py-2.5 rounded-xl flex items-center gap-3 shadow-lg shadow-slate-900/10">
            <ShieldCheck size={18} className="text-emerald-400" />
            <div className="flex flex-col items-start leading-none">
              <span className="text-[10px] font-black text-white uppercase tracking-widest">Recruiter Guide</span>
              <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter mt-1">Verified Standards</span>
            </div>
          </div>
        ) : (
          <div className="bg-slate-900 px-5 py-2.5 rounded-lg flex items-center gap-3 shadow-lg shadow-slate-900/10">
            <div className="flex flex-col items-end leading-none">
              <span className="text-[10px] font-black text-white uppercase tracking-widest">{user.points.toLocaleString()} XP</span>
              <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter mt-1">Saldo XP Anda</span>
            </div>
            <div className="w-px h-6 bg-slate-700"></div>
            <div className="w-8 h-8 bg-id-red rounded flex items-center justify-center text-white shadow-inner">
              <Zap size={14} className="fill-white" />
            </div>
          </div>
        )}
      </div>

      {isPartner && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-start gap-4">
            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
              <Award size={20} />
            </div>
            <div>
              <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest mb-1">XP System</h4>
              <p className="text-[10px] text-slate-400 font-medium leading-relaxed italic">Indikator keaktifan, durasi lab, dan konsistensi belajar alumni.</p>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-start gap-4">
            <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
              <UserCheck size={20} />
            </div>
            <div>
              <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest mb-1">Trust Score</h4>
              <p className="text-[10px] text-slate-400 font-medium leading-relaxed italic">Validasi kejujuran dan akurasi jawaban alumni pada kuis teknis.</p>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-start gap-4">
            <div className="w-10 h-10 bg-id-red/5 text-id-red rounded-xl flex items-center justify-center shrink-0">
              <LineChart size={20} />
            </div>
            <div>
              <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest mb-1">Skill Tier</h4>
              <p className="text-[10px] text-slate-400 font-medium leading-relaxed italic">Kategorisasi level senioritas berdasarkan akumulasi pengalaman sistem.</p>
            </div>
          </div>
        </div>
      )}

      {/* Leveling Cards List */}
      <div className="space-y-4 mb-16">
        {LEVEL_DATA.map((level) => {
          const isActive = !isPartner && user.points >= level.min && user.points <= level.max;

          return (
            <div 
              key={level.tier} 
              className={`
                relative bg-white rounded-xl border transition-all overflow-hidden flex flex-col md:flex-row
                ${isActive ? 'border-id-red shadow-xl ring-1 ring-id-red/20 scale-[1.01]' : 'border-slate-100 hover:border-slate-200'}
              `}
            >
              {isActive && (
                <div className="absolute top-0 right-0 w-24 h-24 overflow-hidden pointer-events-none z-10">
                  <div className="absolute top-4 -right-9 w-32 bg-id-red text-white text-[8px] font-black uppercase tracking-[0.2em] py-1.5 rotate-45 shadow-lg flex items-center justify-center border-b border-white/20">
                    Aktif
                  </div>
                </div>
              )}

              <div className={`md:w-64 p-8 flex flex-col items-center justify-center text-center border-b md:border-b-0 md:border-r border-slate-50 ${isActive ? 'bg-red-50/20' : 'bg-slate-50/30'}`}>
                <div className={`mb-4 w-12 h-12 rounded-xl flex items-center justify-center ${level.bgColor} ${level.color} border border-current opacity-70`}>
                  {level.icon}
                </div>
                <h3 className={`text-xl font-black uppercase tracking-tight ${level.color}`}>{level.tier}</h3>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">{level.range}</p>
              </div>

              <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-0">
                <div className="p-8 border-b lg:border-b-0 lg:border-r border-slate-50">
                  <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest mb-4 block">Ekspektasi Skill</span>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 size={16} className={`${(isActive || isPartner) ? 'text-id-red' : 'text-slate-300'} shrink-0 mt-0.5`} />
                    <p className={`text-xs font-bold leading-relaxed uppercase tracking-tight ${isActive ? 'text-slate-900' : 'text-slate-700'}`}>
                      {level.userBenefit}
                    </p>
                  </div>
                </div>

                <div className={`p-8 ${isPartner ? 'bg-blue-50/20' : 'bg-slate-50/20'}`}>
                  <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest mb-4 block">Nilai Bagi Rekruter</span>
                  <div className="flex items-start gap-3">
                    <BookOpen size={16} className={`${isPartner ? 'text-blue-500' : 'text-slate-300'} shrink-0 mt-0.5`} />
                    <p className={`text-xs font-medium leading-relaxed italic ${isPartner ? 'text-slate-700 font-bold' : 'text-slate-400'}`}>
                      {level.partnerBenefit}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {isPartner && (
        <div className="bg-slate-900 rounded-[2.5rem] p-12 text-white relative overflow-hidden mb-12 shadow-2xl">
          <div className="absolute top-0 right-0 w-64 h-64 bg-id-red/10 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2"></div>
          
          <div className="relative z-10 flex flex-col md:flex-row items-center gap-12">
            <div className="w-24 h-24 bg-id-red/20 rounded-[2rem] flex items-center justify-center shrink-0 border border-id-red/30">
              <Target size={48} className="text-id-red" />
            </div>
            <div className="flex-1 space-y-4">
              <h2 className="text-2xl font-black uppercase tracking-tight">Apa itu Trust Score?</h2>
              <p className="text-sm text-slate-400 leading-relaxed italic">
                Sistem kami menggunakan algoritma <b>Integrity Check</b> saat alumni mengerjakan kuis atau misi. Jika terdeteksi aktivitas mencurigakan (seperti menyalin jawaban atau penggunaan bot), Trust Score akan menurun secara otomatis.
              </p>
              <div className="flex flex-wrap gap-4 pt-4">
                <div className="px-4 py-2 bg-white/5 rounded-lg border border-white/10 flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                  <span className="text-[10px] font-black uppercase">90-100%: Sangat Terpercaya</span>
                </div>
                <div className="px-4 py-2 bg-white/5 rounded-lg border border-white/10 flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                  <span className="text-[10px] font-black uppercase">70-89%: Terpercaya</span>
                </div>
                <div className="px-4 py-2 bg-white/5 rounded-lg border border-white/10 flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-red-500"></div>
                  <span className="text-[10px] font-black uppercase">&lt;70%: Butuh Peninjauan</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Earn XP Grid */}
      <div className={`bg-white rounded-xl border border-slate-100 p-10 shadow-sm relative overflow-hidden`}>
        <div className="relative z-10">
          <div className="flex flex-col gap-1 mb-10">
            <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">
              {isPartner ? 'Indikator Validasi Skill' : 'Sumber Perolehan XP'}
            </h2>
            <p className="text-xs font-medium text-slate-400">
              {isPartner 
                ? 'Aktivitas yang membuktikan penguasaan materi teknis oleh alumni secara real-time.' 
                : 'Cara tercepat untuk meningkatkan level talentamu.'}
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
            {[
              { label: 'Kuis Teknis', icon: <Brain size={18} />, color: 'text-id-red', bg: 'bg-red-50' },
              { label: 'Penyelesaian Misi', icon: <Target size={18} />, color: 'text-blue-500', bg: 'bg-blue-50' },
              { label: 'Interaksi Komunitas', icon: <Heart size={18} />, color: 'text-pink-500', bg: 'bg-pink-50' },
              { label: 'Case Study / Lab', icon: <BookOpen size={18} />, color: 'text-amber-500', bg: 'bg-amber-50' },
              { label: 'Sertifikasi Lulus', icon: <Award size={18} />, color: 'text-emerald-500', bg: 'bg-emerald-50' },
            ].map((source, idx) => (
              <div key={idx} className="flex flex-col items-center gap-3 group cursor-pointer">
                <div className={`w-12 h-12 ${source.bg} ${source.color} rounded-lg flex items-center justify-center border border-transparent group-hover:border-current transition-all shadow-sm`}>
                  {source.icon}
                </div>
                <span className="text-[10px] font-black text-slate-600 uppercase tracking-tight text-center">{source.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="absolute top-1/2 right-10 -translate-y-1/2 opacity-[0.03] pointer-events-none hidden lg:block">
          <ShieldCheck size={160} strokeWidth={1} />
        </div>
      </div>

      {isPartner && (
        <div className="mt-12 text-center">
          <button 
            onClick={() => window.location.hash = '#/talent-search'}
            className="inline-flex items-center gap-3 px-8 py-4 bg-slate-900 text-white text-[11px] font-black rounded-xl uppercase tracking-[0.2em] hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 active:scale-95"
          >
            <Search size={16} /> Cari Talenta Sekarang
          </button>
        </div>
      )}
    </div>
  );
};

export default LevelPage;
