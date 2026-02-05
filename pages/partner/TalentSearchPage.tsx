import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  Mail, 
  CheckCircle2, 
  Zap, 
  ChevronRight, 
  Download,
  ShieldCheck,
  Award,
  ExternalLink,
  Loader2,
  User as UserIcon,
  X,
  Calendar,
  Eye,
  FileText,
  MapPin,
  Linkedin,
  Globe
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { BadgeTier, UserRole, UserStatus, Certificate } from '../../types';
import { useNavigate } from 'react-router-dom';

interface Talent {
  id: string;
  name: string;
  initial: string;
  tier: string;
  role_title: string;
  xp: number;
  skillScore: number;
  isVerified: boolean;
  topSkills: string[];
  bio: string;
  certificates?: Certificate[];
  linkedin?: string;
  portfolio?: string;
  location?: string;
  avatarUrl?: string;
}

const calculateTier = (points: number): string => {
  if (points <= 500) return 'NEWBIE';
  if (points <= 2000) return 'SPECIALIST';
  if (points <= 5000) return 'EXPERT';
  return 'LEGEND';
};

const TalentSearchPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [talents, setTalents] = useState<Talent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  const fetchTalents = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', UserRole.ALUMNI)
      .eq('status', UserStatus.ACTIVE)
      .order('points', { ascending: false });

    if (error) {
      console.error("Error fetching talents:", error);
    } else if (data) {
      const formattedTalents: Talent[] = data.map((profile: any) => ({
        id: profile.id,
        name: profile.name || 'Anonymous Alumni',
        initial: (profile.name || 'A').substring(0, 2).toUpperCase(),
        tier: calculateTier(profile.points || 0),
        role_title: profile.training_program || 'Network Engineer',
        xp: profile.points || 0,
        skillScore: profile.trust_score || 50,
        isVerified: true,
        topSkills: profile.skills || [],
        bio: profile.bio || '',
        certificates: profile.certificates || [],
        linkedin: profile.linkedin,
        portfolio: profile.portfolio,
        location: profile.location,
        avatarUrl: profile.avatar_url
      }));
      setTalents(formattedTalents);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchTalents();

    const channel = supabase
      .channel('talent_search_sync')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'profiles',
        filter: `role=eq.${UserRole.ALUMNI}`
      }, fetchTalents)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const filteredTalents = talents.filter(t => 
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.role_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.topSkills.some(s => s.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const getTierStyle = (tier: string) => {
    switch (tier) {
      case 'LEGEND': return 'bg-slate-900 text-white border-slate-800';
      case 'EXPERT': return 'bg-id-red text-white border-red-700';
      case 'SPECIALIST': return 'bg-blue-600 text-white border-blue-700';
      default: return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 lg:space-y-10 animate-in fade-in duration-700">
      
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-slate-900 tracking-tight leading-none uppercase">Talent Search</h1>
          <p className="text-sm font-medium text-slate-400 italic">
            {isLoading ? 'Menghubungkan ke Cloud...' : `Menampilkan ${talents.length} talenta aktif dari database ID-Networks.`}
          </p>
        </div>
        
        <div className="flex items-center gap-3 w-full lg:w-auto">
          <div className="relative flex-1 lg:w-96 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-id-red transition-colors w-4.5 h-4.5" />
            <input 
              type="text"
              placeholder="Cari nama, role, atau keahlian..."
              className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-xl shadow-sm text-sm font-medium focus:outline-none focus:ring-4 focus:ring-id-red/5 focus:border-id-red/20 transition-all placeholder:text-slate-300 text-slate-900"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="hidden sm:flex items-center justify-center p-4 bg-white border border-slate-200 rounded-xl shadow-sm text-slate-400 hover:text-id-red transition-all">
            <Filter size={20} />
          </button>
        </div>
      </div>

      {isLoading && talents.length === 0 ? (
        <div className="py-24 flex flex-col items-center justify-center gap-4">
          <Loader2 size={48} className="text-id-red animate-spin" />
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Sinkronisasi Talent Cloud...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredTalents.length > 0 ? filteredTalents.map((talent) => (
            <div 
              key={talent.id} 
              className="bg-white rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all flex flex-col group overflow-hidden h-full border-b-4 hover:border-b-id-red"
            >
              <div className="p-8 flex-1 space-y-5">
                <div className="flex justify-between items-start gap-4">
                  <div className="flex flex-col gap-1">
                    <h3 className="text-lg font-black text-slate-900 leading-tight group-hover:text-id-red transition-colors uppercase tracking-tight">
                      {talent.name}
                    </h3>
                    <div className="flex items-center gap-1.5 text-emerald-500">
                      <ShieldCheck size={12} />
                      <span className="text-[8px] font-black uppercase tracking-widest">Alumni Verified</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                     <span className="text-lg font-black text-id-red tracking-tighter">
                      {talent.skillScore}%
                    </span>
                    <span className="text-[7px] font-black text-slate-300 uppercase tracking-widest leading-none">Trust Score</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <span className={`px-2.5 py-1 text-[8px] font-black rounded border transition-colors uppercase tracking-widest ${getTierStyle(talent.tier)}`}>
                    {talent.tier}
                  </span>
                  <span className="px-2.5 py-1 bg-blue-50 text-blue-600 text-[8px] font-black rounded border border-blue-100 uppercase tracking-widest">
                    {talent.role_title}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 text-slate-500 text-[8px] font-black border border-slate-100 rounded uppercase tracking-widest">
                    <Zap size={10} className="text-id-red fill-id-red" />
                    <span>{talent.xp.toLocaleString()} XP</span>
                  </div>
                </div>
              </div>
              
              <div className="bg-slate-50/50 p-6 border-t border-slate-100 flex items-center justify-between group-hover:bg-slate-50 transition-colors">
                 <button 
                   onClick={() => navigate(`/talent/${talent.id}`)}
                   className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover:text-id-red transition-colors"
                 >
                   Lihat Profil <ChevronRight size={14} />
                 </button>
              </div>
            </div>
          )) : (
            <div className="col-span-full py-24 text-center border-2 border-dashed border-slate-100 rounded-[2.5rem] bg-slate-50/50">
              <Search className="w-12 h-12 text-slate-200 mx-auto mb-4" />
              <p className="text-slate-400 font-bold uppercase tracking-widest">Tidak ada talenta yang ditemukan</p>
              <button 
                onClick={() => setSearchTerm('')}
                className="mt-4 text-id-red font-black text-[10px] uppercase tracking-widest hover:underline"
              >
                Reset Filter
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TalentSearchPage;