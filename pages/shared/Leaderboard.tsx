
import React, { useState, useEffect } from 'react';
import { User, UserRole, UserStatus } from '../../types';
import { supabase } from '../../lib/supabase';
import { Trophy, Medal, Zap, ChevronRight, TrendingUp, Loader2 } from 'lucide-react';

interface LeaderEntry {
  id: string;
  rank: number;
  name: string;
  initial: string;
  points: number;
  trend: 'up' | 'down' | 'stable';
}

const RankBadge: React.FC<{ rank: number }> = ({ rank }) => {
  if (rank === 1) return <Trophy size={18} className="text-amber-400 fill-amber-400" />;
  if (rank === 2) return <Medal size={18} className="text-slate-300 fill-slate-300" />;
  if (rank === 3) return <Medal size={18} className="text-orange-400 fill-orange-400" />;
  return <span className="text-xs font-black text-slate-300 italic">#{rank}</span>;
};

const Leaderboard: React.FC<{ user: User }> = ({ user }) => {
  const [leaders, setLeaders] = useState<LeaderEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [userRank, setUserRank] = useState<number | null>(null);
  const [xpToTopTen, setXpToTopTen] = useState<number>(0);

  const fetchLeaderboard = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, name, points')
        .eq('role', UserRole.ALUMNI)
        .eq('status', UserStatus.ACTIVE)
        .order('points', { ascending: false });

      if (error) throw error;

      if (data) {
        const formatted: LeaderEntry[] = data.map((profile, index) => ({
          id: profile.id,
          rank: index + 1,
          name: profile.name || 'Anonymous',
          initial: (profile.name || 'A').substring(0, 1).toUpperCase(),
          points: profile.points || 0,
          trend: 'stable' 
        }));

        setLeaders(formatted);

        // Cari peringkat user saat ini
        const myIndex = formatted.findIndex(l => l.id === user.id);
        if (myIndex !== -1) {
          setUserRank(myIndex + 1);
          
          // Hitung jarak ke peringkat 10
          if (myIndex >= 10) {
            const rankTenPoints = formatted[9].points;
            setXpToTopTen(rankTenPoints - formatted[myIndex].points + 1);
          } else {
            setXpToTopTen(0);
          }
        }
      }
    } catch (err) {
      console.error("Error fetching leaderboard:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();

    // Subscribe ke perubahan poin di database
    const channel = supabase
      .channel('leaderboard_updates')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'profiles',
        filter: `role=eq.${UserRole.ALUMNI}`
      }, fetchLeaderboard)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user.id]);

  return (
    <div className="max-w-6xl mx-auto py-4 animate-in fade-in duration-700">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start mb-10 gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight leading-none">Peringkat Global</h1>
          <p className="text-xs font-medium text-slate-400">Kompetisi talenta terbaik di ekosistem ID-Networkers secara real-time.</p>
        </div>
        
        {/* Season Pill */}
        <div className="bg-slate-900 px-4 py-2 rounded-lg flex items-center gap-3 shadow-lg shadow-slate-900/10">
          <TrendingUp size={14} className="text-emerald-400" />
          <span className="text-[9px] font-black text-white uppercase tracking-[0.2em]">MUSIM SAAT INI <span className="text-slate-600 mx-2">/</span> LIVE DATA</span>
        </div>
      </div>

      {/* Leaderboard Table */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden relative min-h-[400px]">
        {isLoading && (
          <div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="text-id-red animate-spin" size={32} />
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sinkronisasi Peringkat...</span>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-50 bg-slate-50/30">
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Rank</th>
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Talenta</th>
                <th className="px-8 py-5 text-right text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Poin XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {leaders.length > 0 ? leaders.map((leader) => (
                <tr 
                  key={leader.id} 
                  className={`group transition-colors ${leader.id === user.id ? 'bg-red-50/30' : 'hover:bg-slate-50/50'}`}
                >
                  {/* Rank Column */}
                  <td className="px-8 py-6 w-20">
                    <div className="flex items-center justify-center">
                      <RankBadge rank={leader.rank} />
                    </div>
                  </td>

                  {/* Talent Column */}
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center border transition-all shadow-sm ${leader.id === user.id ? 'bg-id-red text-white border-id-red' : 'bg-slate-100 border-slate-200 text-slate-500 group-hover:bg-slate-900 group-hover:text-white group-hover:border-slate-900'}`}>
                        <span className="text-xs font-black uppercase">{leader.initial}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-black text-slate-900 tracking-tight group-hover:text-id-red transition-colors">
                          {leader.name}
                        </span>
                        {leader.id === user.id && (
                          <span className="text-[8px] font-black text-id-red uppercase tracking-widest">PROFIL ANDA</span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Points Column */}
                  <td className="px-8 py-6 text-right">
                    <div className="flex flex-col items-end">
                      <div className="flex items-center gap-1.5">
                        <Zap size={12} className="text-id-red fill-id-red" />
                        <span className="text-sm font-black text-slate-900 tracking-tight">
                          {leader.points.toLocaleString()}
                        </span>
                      </div>
                      <span className="text-[8px] font-bold text-slate-300 uppercase tracking-widest mt-0.5">XP TOTAL</span>
                    </div>
                  </td>
                </tr>
              )) : !isLoading && (
                <tr>
                  <td colSpan={3} className="py-20 text-center text-slate-400">
                    <p className="text-xs font-black uppercase tracking-widest">Belum ada talenta yang terdaftar di peringkat global.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* User's Summary Pill */}
      {userRank && (
        <div className="mt-10 flex justify-center">
          <div className="bg-slate-900 rounded-xl p-1 md:p-1.5 shadow-2xl shadow-slate-900/20 flex flex-col sm:flex-row items-stretch gap-px overflow-hidden">
            <div className="bg-slate-900 px-8 py-4 flex flex-col items-center justify-center text-center">
              <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">POSISI ANDA</span>
              <span className="text-xl font-black text-white italic">#{userRank}</span>
            </div>
            {userRank > 10 && (
              <>
                <div className="w-px bg-slate-800 hidden sm:block"></div>
                <div className="bg-slate-900 px-8 py-4 flex flex-col items-center justify-center text-center">
                  <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">JARAK KE #10</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xl font-black text-id-red">{xpToTopTen.toLocaleString()}</span>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">XP</span>
                  </div>
                </div>
              </>
            )}
            <div className="w-px bg-slate-800 hidden sm:block"></div>
            <button 
              onClick={() => window.location.hash = '#/misi'}
              className="bg-id-red hover:bg-red-700 text-white px-8 py-4 flex items-center justify-center gap-2 transition-all group"
            >
              <span className="text-[10px] font-black uppercase tracking-widest">KEJAR PERINGKAT</span>
              <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      )}

      {/* Rewards Info Section */}
      <div className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white border border-slate-100 rounded-xl p-8 flex items-start gap-5">
          <div className="w-12 h-12 bg-amber-50 text-amber-500 rounded-lg flex items-center justify-center border border-amber-100 shrink-0">
            <Trophy size={20} className="fill-amber-500" />
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">Hadiah Top 3</h3>
            <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
              Peringkat 3 besar di setiap akhir musim berhak mendapatkan <span className="text-slate-900 font-bold">Voucher Sertifikasi</span> (Cisco/Mikrotik) dan akses eksklusif ke Partner Utama.
            </p>
          </div>
        </div>
        
        <div className="bg-white border border-slate-100 rounded-xl p-8 flex items-start gap-5">
          <div className="w-12 h-12 bg-id-red text-white rounded-lg flex items-center justify-center border border-id-red shrink-0 shadow-lg shadow-red-500/10">
            <Zap size={20} className="fill-white" />
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">Cara Cepat Naik Rank</h3>
            <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
              Selesaikan Misi Karir dengan tingkat kesulitan HARD dan pertahankan Trust Score di atas 90% untuk pengganda XP (XP Multiplier).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;
