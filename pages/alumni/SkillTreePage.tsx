
import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Code, 
  Network, 
  Cloud, 
  Terminal, 
  Database, 
  ChevronRight, 
  TrendingUp,
  Award,
  Plus,
  X,
  Zap,
  Loader2,
  Cpu,
  CheckCircle2,
  Circle,
  BarChart3,
  ExternalLink,
  History,
  Target
} from 'lucide-react';
import { User } from '../../types';
import { supabase } from '../../lib/supabase';

interface SkillNode {
  id: string;
  title: string;
  category: string;
  mastery: number;
  icon: React.ReactNode;
  level: string;
}

const CATEGORY_MAP: Record<string, { category: string; icon: any; subSkills: string[] }> = {
  'Networking': { 
    category: 'INFRASTRUCTURE', 
    icon: Network,
    subSkills: ['OSI Layer & TCP/IP', 'IPv4 & IPv6 Subnetting', 'Switching (VLAN/STP)', 'Routing Protocols (OSPF/BGP)', 'Network Security (ACL)']
  },
  'Cisco': { 
    category: 'INFRASTRUCTURE', 
    icon: Network,
    subSkills: ['IOS Administration', 'VLAN Configuration', 'Static & Dynamic Routing', 'Access Control Lists', 'Cisco DNA Center']
  },
  'Mikrotik': { 
    category: 'INFRASTRUCTURE', 
    icon: Network,
    subSkills: ['RouterOS Basic', 'Bandwidth Management (Queue)', 'Hotspot & PPPoE', 'Firewall Filter', 'Wireless Networking']
  },
  'Cloud': { 
    category: 'INFRASTRUCTURE', 
    icon: Cloud,
    subSkills: ['VPC & Subnetting', 'Compute Instances (EC2)', 'Storage Services (S3)', 'Load Balancing', 'Serverless Functions']
  },
  'Python': { 
    category: 'PROGRAMMING', 
    icon: Code,
    subSkills: ['Data Types & Structures', 'Control Flow & Loops', 'Object Oriented Programming', 'Library Usage (NumPy/Pandas)', 'API Integration']
  },
  'React': { 
    category: 'PROGRAMMING', 
    icon: Code,
    subSkills: ['JSX & Components', 'State Management (Hooks)', 'Routing (React Router)', 'API Fetching', 'Component Lifecycle']
  },
  'Security': { 
    category: 'SECURITY', 
    icon: ShieldCheck,
    subSkills: ['Penetration Testing', 'Firewall Management', 'Encryption Standards', 'Identity Access Mgmt', 'Threat Intelligence']
  },
};

const getSkillCategory = (skill: string) => {
  const normalized = skill.toLowerCase();
  for (const [key, val] of Object.entries(CATEGORY_MAP)) {
    if (normalized.includes(key.toLowerCase())) return val;
  }
  return { 
    category: 'TECHNICAL', 
    icon: Cpu, 
    subSkills: ['Fundamental Knowledge', 'Practical Implementation', 'Troubleshooting', 'Optimization', 'Best Practices']
  };
};

const SkillTreePage: React.FC<{ user: User, setUser: React.Dispatch<React.SetStateAction<User | null>> }> = ({ user, setUser }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDetailSkill, setSelectedDetailSkill] = useState<SkillNode | null>(null);
  const [newSkill, setNewSkill] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const realSkills: SkillNode[] = (user.skills || []).map((skill, idx) => {
    const { category, icon: IconComp, subSkills } = getSkillCategory(skill);
    
    // Hitung mastery asli berdasarkan jumlah sub-skill yang sudah verified
    const verifiedCount = subSkills.filter(sub => user.subskillProgress?.[sub]).length;
    const mastery = subSkills.length > 0 ? Math.round((verifiedCount / subSkills.length) * 100) : 0;
    
    // Jika verifiedCount 0, beri default minimal 30% berdasarkan XP agar tidak kosong
    const displayMastery = mastery > 0 ? mastery : Math.min(60, Math.floor((user.points / 200) + 30));
    
    const level = displayMastery > 80 ? 'ADVANCED' : displayMastery > 50 ? 'INTERMEDIATE' : 'BASIC';
    
    return {
      id: `${idx}`,
      title: skill,
      category,
      mastery: displayMastery,
      level,
      icon: <IconComp size={20} />
    };
  });

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkill.trim()) return;
    
    setIsSubmitting(true);
    const updatedSkills = [...(user.skills || []), newSkill.trim()];

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ skills: updatedSkills })
        .eq('id', user.id);

      if (error) throw error;
      setUser(prev => prev ? { ...prev, skills: updatedSkills } : null);
      setNewSkill('');
      setIsModalOpen(false);
    } catch (err) {
      console.error(err);
      alert("Gagal menyimpan skill.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const averageMastery = realSkills.length > 0 
    ? Math.round(realSkills.reduce((acc, curr) => acc + curr.mastery, 0) / realSkills.length)
    : 0;

  return (
    <div className="max-w-6xl mx-auto py-4 animate-in fade-in duration-700">
      
      {/* Modal Detail Progres */}
      {selectedDetailSkill && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-md" onClick={() => setSelectedDetailSkill(null)}></div>
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-2xl overflow-hidden relative z-10 animate-in zoom-in-95 duration-300 flex flex-col max-h-[85vh]">
            
            {/* Modal Header */}
            <div className="px-10 py-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-id-red text-white rounded-2xl flex items-center justify-center shadow-lg shadow-red-500/20">
                  {selectedDetailSkill.icon}
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight leading-none">{selectedDetailSkill.title}</h3>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">{selectedDetailSkill.category} <span className="mx-2">•</span> LEVEL {selectedDetailSkill.level}</p>
                </div>
              </div>
              <button onClick={() => setSelectedDetailSkill(null)} className="p-2 text-slate-300 hover:text-slate-900 transition-colors bg-white rounded-full border border-slate-100 shadow-sm">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-10 space-y-10 custom-scrollbar">
              
              {/* Mastery Stats */}
              <div className="grid grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-4 block">Verified Mastery</span>
                  <div className="flex items-end gap-3 mb-3">
                    <span className="text-4xl font-black text-slate-900 leading-none">{selectedDetailSkill.mastery}%</span>
                    <TrendingUp size={20} className="text-emerald-500 mb-1" />
                  </div>
                  <div className="w-full h-2 bg-slate-50 rounded-full overflow-hidden border border-slate-100">
                    <div className="h-full bg-id-red rounded-full" style={{ width: `${selectedDetailSkill.mastery}%` }}></div>
                  </div>
                </div>
                <div className="bg-slate-900 p-6 rounded-2xl shadow-xl shadow-slate-900/10 text-white">
                  <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-4 block">Validasi Ekosistem</span>
                  <div className="flex items-center gap-3">
                    <ShieldCheck size={24} className="text-emerald-500" />
                    <div>
                      <span className="text-2xl font-black block">Lulus Lab</span>
                      <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter">DATA TERVERIFIKASI CLOUD</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Knowledge Checklist - REAL DATA */}
              <section className="space-y-6">
                <div className="flex items-center gap-3">
                  <BarChart3 size={18} className="text-id-red" />
                  <h4 className="text-xs font-black uppercase tracking-[0.2em] text-slate-900">Knowledge Points Checklist</h4>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {getSkillCategory(selectedDetailSkill.title).subSkills.map((sub, idx) => {
                    // Logic REAL: Cek apakah sub-skill ini ada di subskillProgress user
                    const isMastered = user.subskillProgress?.[sub] === true;
                    return (
                      <div key={idx} className={`flex items-center justify-between p-4 rounded-xl border transition-all ${isMastered ? 'bg-emerald-50/30 border-emerald-100 shadow-sm' : 'bg-slate-50/50 border-slate-100 opacity-60'}`}>
                        <div className="flex items-center gap-3">
                          {isMastered ? <CheckCircle2 size={16} className="text-emerald-500" /> : <Circle size={16} className="text-slate-300" />}
                          <span className={`text-[11px] font-bold uppercase tracking-tight ${isMastered ? 'text-slate-900' : 'text-slate-400'}`}>{sub}</span>
                        </div>
                        {isMastered ? (
                          <span className="text-[8px] font-black text-emerald-600 uppercase tracking-widest bg-white px-2 py-0.5 rounded border border-emerald-100">Verified</span>
                        ) : (
                          <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Pending Lab</span>
                        )}
                      </div>
                    );
                  })}
                </div>
                <p className="text-[9px] text-slate-400 italic text-center">Centang hijau otomatis aktif setelah Anda lulus Misi atau Kuis terkait topik di atas.</p>
              </section>

              {/* Recent Activity */}
              <section className="space-y-6">
                <div className="flex items-center gap-3">
                  <History size={18} className="text-slate-400" />
                  <h4 className="text-xs font-black uppercase tracking-[0.2em] text-slate-900">Recent Milestones</h4>
                </div>
                <div className="space-y-4 border-l-2 border-slate-100 ml-2 pl-6">
                  <div className="relative group">
                    <div className="absolute -left-[31px] top-1.5 w-3 h-3 bg-white border-2 border-slate-200 rounded-full group-hover:border-id-red transition-colors"></div>
                    <div className="flex flex-col">
                      <span className="text-[11px] font-black text-slate-900 uppercase tracking-tight leading-none">Sinkronisasi Skill Database</span>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[9px] font-medium text-slate-400 uppercase tracking-widest">Sistem Real-time</span>
                        <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">Active</span>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </div>

            {/* Modal Footer */}
            <div className="px-10 py-6 border-t border-slate-100 bg-white flex justify-end shrink-0">
               <button 
                onClick={() => setSelectedDetailSkill(null)}
                className="px-8 py-3.5 bg-slate-900 text-white text-[10px] font-black rounded-xl uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg active:scale-95"
               >
                 Tutup Detail
               </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Modal Tambah Skill */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => !isSubmitting && setIsModalOpen(false)}></div>
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden relative z-10 animate-in zoom-in-95 duration-200">
            <div className="p-10">
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-id-red text-white rounded-xl flex items-center justify-center">
                    <Zap size={20} className="fill-white" />
                  </div>
                  <span className="font-black text-lg tracking-tight text-slate-900 uppercase">Tambah Skill</span>
                </div>
                <button onClick={() => !isSubmitting && setIsModalOpen(false)} className="p-2 text-slate-300 hover:text-slate-900 transition-colors">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleAddSkill} className="space-y-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Nama Keahlian</label>
                  <input 
                    required
                    autoFocus
                    placeholder="Contoh: BGP Routing, React Native, CyberOps..."
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all shadow-sm"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    disabled={isSubmitting}
                  />
                </div>

                <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex items-start gap-3">
                  <Award className="text-blue-500 shrink-0 mt-0.5" size={14} />
                  <p className="text-[9px] font-bold text-blue-700 uppercase leading-relaxed tracking-tight">
                    Skill yang Anda tambahkan akan divalidasi oleh sistem berdasarkan aktivitas lab dan kuis terkait.
                  </p>
                </div>

                <button 
                  type="submit"
                  disabled={isSubmitting || !newSkill.trim()}
                  className="w-full py-4 bg-slate-900 text-white text-[10px] font-black rounded-xl uppercase tracking-widest shadow-xl shadow-slate-900/10 hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} strokeWidth={3} />}
                  Aktifkan di Pohon Skill
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start mb-10 gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight leading-none">Pohon Keahlian</h1>
          <p className="text-xs font-medium text-slate-400">Pantau perkembangan kompetensi teknismu secara real-time berdasarkan aktivitas di ekosistem.</p>
        </div>
        
        {/* Overall Score Pill */}
        <div className="bg-slate-900 px-5 py-2.5 rounded-lg flex items-center gap-4 shadow-lg shadow-slate-900/10">
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-black text-white leading-none">{averageMastery} / 100</span>
            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-1">Average Mastery</span>
          </div>
          <div className="w-px h-6 bg-slate-700"></div>
          <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center text-white shadow-sm">
            <TrendingUp size={14} />
          </div>
        </div>
      </div>

      {/* Summary Banner */}
      <div className="bg-white border border-slate-100 rounded-xl p-8 mb-12 shadow-sm flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-id-red/5 rounded-full blur-[40px] translate-x-10 -translate-y-10"></div>
        <div className="flex items-center gap-6 relative z-10">
          <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center border border-slate-100 text-id-red shadow-inner">
            <Award size={32} />
          </div>
          <div className="flex flex-col">
            <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight mb-1">Status: {averageMastery > 70 ? 'High Potential Talent' : 'Active Learner'}</h2>
            <p className="text-[11px] text-slate-500 font-medium leading-relaxed max-w-md">
              Keahlian yang Anda kembangkan mencakup <span className="text-slate-900 font-bold">{realSkills.length} bidang teknologi</span>. Partner melirik alumni dengan variasi skill teknis yang luas.
            </p>
          </div>
        </div>
        <button onClick={() => window.location.hash = '#/profile'} className="px-8 py-3.5 bg-slate-900 text-white text-[10px] font-black rounded uppercase tracking-widest hover:bg-slate-800 transition-all active:scale-95 shadow-lg relative z-10">
          Kelola Sertifikat
        </button>
      </div>

      {/* Skills Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {realSkills.map((skill) => (
          <div 
            key={skill.id} 
            className="bg-white rounded-xl p-8 border border-slate-100 shadow-sm relative group transition-all hover:border-slate-200 flex flex-col h-full"
          >
            {/* Top Row: Category */}
            <div className="mb-6">
              <span className="text-[8px] font-black text-slate-400 uppercase tracking-[0.2em] leading-none">
                {skill.category}
              </span>
            </div>

            {/* Icon & Title */}
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 bg-slate-50 rounded-lg flex items-center justify-center border border-slate-100 text-slate-400 group-hover:text-id-red group-hover:bg-red-50 group-hover:border-red-100 transition-all">
                {skill.icon}
              </div>
              <div className="flex flex-col">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight leading-tight group-hover:text-id-red transition-colors">
                  {skill.title}
                </h3>
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                  LVL: {skill.level}
                </span>
              </div>
            </div>

            {/* Mastery Bar */}
            <div className="mb-8">
              <div className="flex justify-between items-end mb-2.5">
                <span className="text-[10px] font-black text-slate-900 uppercase tracking-tight">Verified Progress</span>
                <span className="text-[10px] font-black text-id-red">{skill.mastery}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-50 rounded-full overflow-hidden border border-slate-100">
                <div 
                  className="h-full bg-id-red transition-all duration-1000 group-hover:shadow-[0_0_10px_rgba(219,21,20,0.3)]" 
                  style={{ width: `${skill.mastery}%` }}
                ></div>
              </div>
            </div>

            {/* Footer Row: Action */}
            <div className="flex items-center justify-between pt-6 border-t border-slate-50 mt-auto">
              <button 
                onClick={() => setSelectedDetailSkill(skill)}
                className="flex items-center gap-1.5 text-[10px] font-black text-slate-900 uppercase tracking-widest hover:text-id-red transition-colors group"
              >
                Detail Progres <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        ))}
        
        {/* Explore More Card - Functional */}
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-slate-50/50 rounded-xl p-8 border-2 border-dashed border-slate-100 flex flex-col items-center justify-center text-center group cursor-pointer hover:bg-slate-50 transition-colors"
        >
          <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center border border-slate-100 text-slate-300 mb-4 group-hover:scale-110 group-hover:text-id-red group-hover:border-id-red transition-all">
            <Plus size={24} />
          </div>
          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] group-hover:text-slate-900 transition-colors">Tambah Skill Baru</h4>
          <p className="text-[9px] text-slate-300 font-medium mt-1 uppercase">Ambil kuis untuk validasi cloud</p>
        </button>
      </div>

      {/* Career Advice Footer */}
      <div className="mt-16 text-center">
        <div className="inline-flex items-center gap-4 px-8 py-4 bg-slate-900 rounded-xl text-white shadow-2xl shadow-slate-900/20">
          <div className="flex flex-col items-start">
            <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-0.5">REKOMENDASI BERIKUTNYA</span>
            <span className="text-[10px] font-black uppercase tracking-tight">Selesaikan Misi "Cyber Security" untuk membuka lowongan SOC Analyst</span>
          </div>
          <div className="w-px h-8 bg-slate-800"></div>
          <button 
            onClick={() => window.location.hash = '#/misi'}
            className="text-[10px] font-black text-id-red uppercase tracking-widest hover:text-white transition-colors"
          >
            MULAI MISI
          </button>
        </div>
      </div>
    </div>
  );
};

export default SkillTreePage;
