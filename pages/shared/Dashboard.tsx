
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { User, UserRole } from '../../types';
import { supabase } from '../../lib/supabase';
import { 
  Zap, 
  TrendingUp, 
  ChevronRight,
  Plus,
  Target,
  Award,
  Users,
  PieChart,
  BarChart3,
  Activity,
  ShieldAlert,
  Server,
  Briefcase,
  Layers,
  Globe,
  Building,
  Loader2
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';

const JOBS_STORAGE_KEY = 'idn_jobs_data';

const MetricCard: React.FC<{ 
  value: string; 
  label: string; 
  trend?: string; 
  trendType?: 'positive' | 'neutral' | 'negative';
  icon?: React.ReactNode;
  loading?: boolean;
}> = ({ value, label, trend, trendType = 'positive', icon, loading }) => (
  <div className="bg-white rounded-xl p-6 border border-slate-100 hover:border-slate-200 transition-all group shadow-sm">
    <div className="flex justify-between items-start mb-4">
      <div className="w-10 h-10 bg-slate-50 rounded-lg flex items-center justify-center text-slate-400 group-hover:text-id-red transition-colors">
        {icon || <TrendingUp size={18} />}
      </div>
      {trend && !loading && (
        <div className={`px-2 py-1 rounded text-[10px] font-black uppercase tracking-tight ${
          trendType === 'positive' ? 'bg-emerald-50 text-emerald-600' : 
          trendType === 'neutral' ? 'bg-blue-50 text-blue-600' : 'bg-red-50 text-id-red'
        }`}>
          {trend}
        </div>
      )}
    </div>
    <div className="flex flex-col">
      {loading ? (
        <div className="h-8 w-24 bg-slate-50 animate-pulse rounded mb-1"></div>
      ) : (
        <span className="text-3xl font-black text-slate-900 tracking-tighter mb-1">{value}</span>
      )}
      <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{label}</span>
    </div>
  </div>
);

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState({
    alumni: 0,
    partners: 0,
    totalXP: 0,
    activeJobs: 0
  });
  const [isLoading, setIsLoading] = useState(true);

  const fetchStats = async () => {
    // 1. Hitung Alumni
    const { count: alumniCount } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'ALUMNI');

    // 2. Hitung Partner Aktif
    const { count: partnerCount } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'PARTNER')
      .eq('status', 'ACTIVE');

    // 3. Hitung Total XP Terdistribusi
    const { data: xpData } = await supabase
      .from('profiles')
      .select('points');
    const totalXP = xpData?.reduce((acc, curr) => acc + (curr.points || 0), 0) || 0;

    // 4. Hitung Loker Tayang
    const { count: jobsCount } = await supabase
      .from('jobs')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'AKTIF');

    setStats({
      alumni: alumniCount || 0,
      partners: partnerCount || 0,
      totalXP: totalXP,
      activeJobs: jobsCount || 0
    });
    setIsLoading(false);
  };

  useEffect(() => {
    fetchStats();

    // Listen to changes in both tables for real-time dashboard
    const profileSub = supabase
      .channel('admin_stats_sync')
      // Fix: Add explicit schema: 'public' to postgres_changes filter
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, fetchStats)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'jobs' }, fetchStats)
      .subscribe();

    return () => {
      supabase.removeChannel(profileSub);
    };
  }, []);

  const chartData = [
    { name: 'Jan', users: 400, jobs: 240 },
    { name: 'Feb', users: 520, jobs: 320 },
    { name: 'Mar', users: 780, jobs: 450 },
    { name: 'Apr', users: 950, jobs: 580 },
    { name: 'Mei', users: 1100, jobs: 720 },
    { name: 'Jun', users: stats.alumni || 1350, jobs: (stats.activeJobs * 5) || 890 },
  ];

  const recentLogs = [
    { id: 1, action: 'Platform Stats Sync', target: 'Cloud DB', time: 'Baru saja', type: 'SUCCESS' },
    { id: 2, action: 'Partner Terverifikasi', target: 'Verified Cloud', time: '10 menit yang lalu', type: 'INFO' },
    { id: 3, action: 'XP Distribution Log', target: 'Mission Engine', time: '1 jam yang lalu', type: 'INFO' },
  ];

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('id-ID').format(num);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Platform Overview</h2>
          <p className="text-xs font-medium text-slate-400">Statistik kesehatan ekosistem ID-Networks Hub (Live Sync).</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg">
          <Activity size={14} className={isLoading ? "animate-spin text-amber-400" : "text-emerald-400"} />
          <span className="text-[10px] font-black uppercase tracking-widest">
            {isLoading ? "Syncing Data..." : "System Status: Online"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard 
          value={formatNumber(stats.alumni)} 
          label="Total Alumni" 
          trend="Real-time" 
          icon={<Users size={18} />} 
          loading={isLoading}
        />
        <MetricCard 
          value={formatNumber(stats.partners)} 
          label="Partner Aktif" 
          trend="Verified" 
          icon={<Building size={18} />} 
          loading={isLoading}
        />
        <MetricCard 
          value={formatNumber(stats.totalXP)} 
          label="XP Distributed" 
          trend="Total Platform" 
          icon={<Zap size={18} />} 
          loading={isLoading}
        />
        <MetricCard 
          value={formatNumber(stats.activeJobs)} 
          label="Loker Tayang" 
          trend="Aktif Sekarang" 
          icon={<Briefcase size={18} />} 
          loading={isLoading}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-100 p-8 shadow-sm">
          <div className="flex justify-between items-center mb-10">
            <div className="flex items-center gap-3">
              <BarChart3 size={18} className="text-id-red" />
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">Trend Ekosistem</h3>
            </div>
          </div>
          
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#db1514" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#db1514" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700, fill: '#94a3b8'}} dy={10} />
                <YAxis hide />
                <Tooltip contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}} />
                <Area type="monotone" dataKey="users" stroke="#db1514" strokeWidth={3} fillOpacity={1} fill="url(#colorUsers)" />
                <Area type="monotone" dataKey="jobs" stroke="#0088cc" strokeWidth={3} fillOpacity={0} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm h-full flex flex-col">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h3 className="text-[10px] font-black text-slate-900 uppercase tracking-widest">System Logs</h3>
              <ShieldAlert size={16} className="text-slate-300" />
            </div>
            <div className="divide-y divide-slate-50 overflow-y-auto flex-1">
              {recentLogs.map((log) => (
                <div key={log.id} className="p-5 hover:bg-slate-50/50 transition-colors">
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-[11px] font-black text-slate-800 uppercase tracking-tight">{log.action}</span>
                    <span className={`w-1.5 h-1.5 rounded-full ${log.type === 'SUCCESS' ? 'bg-emerald-500' : log.type === 'WARNING' ? 'bg-amber-500' : 'bg-blue-500'}`}></span>
                  </div>
                  <p className="text-[10px] font-medium text-slate-400 mb-2 italic">Source: {log.target}</p>
                  <span className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">{log.time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const PartnerDashboard: React.FC<{ user: User }> = ({ user }) => {
  const [stats, setStats] = useState({
    totalApplicants: 0,
    activeJobs: 0,
    profileViews: '18.5k',
    interviews: 15,
    jobsList: [] as any[]
  });

  useEffect(() => {
    const savedJobs = localStorage.getItem(JOBS_STORAGE_KEY);
    if (savedJobs) {
      const allJobs = JSON.parse(savedJobs);
      const myJobs = allJobs.filter((j: any) => j.company.toLowerCase().includes(user.name.toLowerCase()));
      const totalApplicants = myJobs.reduce((acc: number, curr: any) => acc + (curr.applicants || 0), 0);
      const activeJobs = myJobs.filter((j: any) => j.status === 'AKTIF').length;
      setStats(prev => ({ ...prev, totalApplicants, activeJobs, jobsList: myJobs }));
    }
  }, [user.name]);

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Statistik Rekrutmen</h2>
        <p className="text-xs font-medium text-slate-400">Ringkasan aktivitas pencarian talenta Anda.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard value={stats.totalApplicants.toString()} label="Pelamar Baru" trend="+24%" icon={<Users size={18} />} />
        <MetricCard value={stats.profileViews} label="Tayangan Profil" trend="+12%" icon={<Activity size={18} />} />
        <MetricCard value={stats.activeJobs.toString()} label="Loker Aktif" trend="Tetap" trendType="neutral" icon={<Briefcase size={18} />} />
        <MetricCard value={stats.interviews.toString()} label="Wawancara" trend="+5" icon={<ShieldAlert size={18} />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-100 overflow-hidden shadow-sm">
          <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">Peforma Lowongan</h3>
            <Link to="/my-jobs" className="text-[10px] font-black text-[#0088cc] uppercase tracking-widest hover:underline">Semua Loker</Link>
          </div>
          <div className="divide-y divide-slate-100 min-h-[300px]">
            {stats.jobsList.slice(0, 5).map((item, idx) => (
              <div key={idx} className="px-8 py-5 flex items-center justify-between hover:bg-slate-50 transition-colors group">
                <div className="flex flex-col">
                  <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight">{item.title}</h4>
                  <span className={`text-[9px] font-black px-1.5 py-0.5 rounded mt-1 w-fit ${item.status === 'AKTIF' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>{item.status}</span>
                </div>
                <div className="flex items-center gap-10">
                  <div className="text-right">
                    <span className="text-sm font-black text-slate-800">{item.applicants || 0}</span>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">PELAMAR</p>
                  </div>
                  <ChevronRight size={16} className="text-slate-200" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl border-2 border-dashed border-slate-200 p-10 flex flex-col items-center justify-center text-center group hover:border-id-red transition-all shadow-sm">
          <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center border border-slate-100 mb-6"><Plus size={24} className="text-id-red" /></div>
          <h3 className="text-lg font-black text-slate-900 mb-2 uppercase tracking-tight">Pasang Loker</h3>
          <p className="text-[11px] text-slate-400 font-medium mb-8">Jangkau alumni ID-Networkers segera.</p>
          <Link to="/my-jobs" className="w-full py-3.5 bg-slate-900 text-white text-[10px] font-black rounded uppercase tracking-widest hover:bg-slate-800 transition-all">Mulai Posting</Link>
        </div>
      </div>
    </div>
  );
};

const Dashboard: React.FC<{ user: User }> = ({ user }) => {
  if (user.role === UserRole.ADMIN) return <AdminDashboard />;
  if (user.role === UserRole.PARTNER) return <PartnerDashboard user={user} />;

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-700">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-[#1a202c] rounded-xl p-8 md:p-12 relative overflow-hidden flex flex-col justify-center min-h-[320px] shadow-xl">
          <div className="absolute top-0 right-0 w-64 h-64 bg-id-red/10 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/2"></div>
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-id-red/20 border border-id-red/30 rounded mb-6">
              <Zap size={12} className="text-id-red fill-id-red" />
              <span className="text-[10px] font-black text-id-red uppercase tracking-widest">Partner Hub Ready</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-black text-white leading-tight mb-4 tracking-tighter">Ayo Hubungkan <br /> Skillmu ke Industri.</h1>
            <p className="text-slate-400 text-sm font-medium max-w-md mb-10 leading-relaxed">Profil Anda memiliki potensi besar untuk dilirik oleh <span className="text-white font-bold">Hiring Partners</span> resmi kami.</p>
            <div className="flex wrap gap-4">
              <button className="px-8 py-3.5 bg-id-red text-white text-[11px] font-black rounded uppercase tracking-widest hover:bg-red-700 transition-all shadow-lg">Optimasi Profil</button>
              <Link to="/level" className="px-8 py-3.5 bg-transparent border-2 border-white/20 text-white text-[11px] font-black rounded uppercase tracking-widest hover:bg-white/10 transition-all text-center">Statistik Karir</Link>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-white rounded-xl p-8 border border-slate-100 flex-1 flex flex-col shadow-sm">
            <div className="flex justify-between items-start mb-6">
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Akumulasi XP Anda</span>
                <span className="text-4xl font-black text-slate-900 tracking-tighter">{user.points.toLocaleString()}</span>
              </div>
              <div className="w-10 h-10 bg-blue-50 text-id-red rounded-lg flex items-center justify-center shadow-sm animate-pulse">
                <Zap size={20} className="fill-id-red" />
              </div>
            </div>
            <div className="space-y-4 mb-8">
              <div className="flex justify-between items-end">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Progress Tier</span>
                <span className="text-[10px] font-black text-slate-900 uppercase">{user.badge}</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-id-red transition-all duration-1000" 
                  style={{ width: `${Math.min(100, (user.points % 200) / 2)}%` }}
                ></div>
              </div>
            </div>
            <Link to="/level" className="w-full py-3.5 bg-slate-50 text-slate-800 text-[10px] font-black rounded uppercase tracking-widest border border-slate-200 hover:bg-slate-100 transition-all mt-auto flex items-center justify-center">Lihat Level Info</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
