
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Job } from '../../types';
import { Search, MapPin, Bookmark, ShieldCheck, Zap, Loader2, Clock } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface EnhancedJob extends Job {
  isPremium?: boolean;
  experience?: string;
  education?: string;
  detailedLocation?: string;
  isVerified?: boolean;
}

const JobBoard: React.FC<{ user: User }> = ({ user }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [jobs, setJobs] = useState<EnhancedJob[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  const fetchJobs = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('jobs')
        .select('*')
        .eq('status', 'AKTIF')
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (data) {
        const formattedJobs: EnhancedJob[] = data.map((j: any) => ({
          id: j.id,
          title: j.title,
          company: j.company,
          location: j.location,
          type: j.type,
          description: j.description || '',
          salary: j.salary || 'Gaji Tidak Ditampilkan',
          postedAt: formatPostedDate(j.created_at),
          reactions: 0,
          matchScore: calculateMatchScore(j.tags, user.skills),
          tags: j.tags || [],
          isPremium: j.is_premium,
          experience: j.experience || 'Fresh Graduate',
          isVerified: j.is_verified
        }));
        setJobs(formattedJobs);
      }
    } catch (err) {
      console.error("Error fetching jobs:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const formatPostedDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays <= 0) return 'Hari ini';
    if (diffDays === 1) return 'Kemarin';
    if (diffDays < 7) return `${diffDays} hari yang lalu`;
    return date.toLocaleDateString('id-ID');
  };

  const calculateMatchScore = (jobTags: string[], userSkills: string[]) => {
    if (!jobTags || jobTags.length === 0) return 70;
    const matches = jobTags.filter(tag => 
      userSkills.some(skill => skill.toLowerCase() === tag.toLowerCase())
    ).length;
    return Math.min(100, 70 + (matches * 10));
  };

  useEffect(() => {
    fetchJobs();

    // Real-time subscription for jobs table
    const channel = supabase
      .channel('public_jobs_realtime')
      // Fix: Add explicit schema: 'public' to postgres_changes filter
      .on('postgres_changes', { event: '*', schema: 'public', table: 'jobs' }, () => {
        fetchJobs();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user.skills]);

  const filteredJobs = jobs.filter(job => 
    job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.tags?.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6 lg:space-y-10 animate-in fade-in duration-700">
      {/* Page Header with Search */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-slate-900 tracking-tight leading-none uppercase">Peluang Karir</h1>
          <p className="text-sm font-medium text-slate-400">Temukan pekerjaan dari Partner Resmi ID-Networks.</p>
        </div>
        
        <div className="relative w-full lg:w-96 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-id-red transition-colors w-4.5 h-4.5" />
          <input 
            type="text"
            placeholder="Cari posisi, perusahaan, atau skill..."
            className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-xl shadow-sm text-sm font-medium focus:outline-none focus:ring-4 focus:ring-id-red/5 focus:border-id-red/20 transition-all placeholder:text-slate-300 text-slate-900"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Recommended for you banner */}
      {!isLoading && filteredJobs.length > 0 && (
        <div className="bg-slate-900 rounded-2xl p-6 md:p-8 text-white relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl shadow-slate-900/10">
          <div className="absolute top-0 right-0 w-64 h-64 bg-id-red/10 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/2"></div>
          <div className="flex items-center gap-6 relative z-10">
            <div className="w-14 h-14 bg-id-red/20 border border-id-red/30 rounded-2xl flex items-center justify-center text-id-red">
              <Zap size={28} className="fill-id-red" />
            </div>
            <div>
              <h2 className="text-lg font-black uppercase tracking-tight mb-1">Paling Cocok Untukmu</h2>
              <p className="text-[11px] text-slate-400 font-medium uppercase tracking-widest">Berdasarkan profil Skill & Training Anda</p>
            </div>
          </div>
          <div className="flex gap-2 relative z-10">
            {user.skills.slice(0, 3).map((skill, i) => (
              <span key={i} className="px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-[10px] font-black uppercase tracking-widest">{skill}</span>
            ))}
          </div>
        </div>
      )}

      {/* Jobs Grid */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-4">
          <Loader2 size={40} className="text-id-red animate-spin" />
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sinkronisasi Peluang Karir...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredJobs.length > 0 ? filteredJobs.map((job) => (
            <div 
              key={job.id} 
              onClick={() => navigate(`/jobs/${job.id}`)}
              className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col group overflow-hidden h-full cursor-pointer hover:border-id-red/30"
            >
              <div className="p-5 flex-1 space-y-4">
                <div className="flex justify-between items-start gap-4">
                  <h3 className="text-[15px] font-black text-slate-900 leading-tight group-hover:text-id-red transition-colors">
                    {job.title}
                  </h3>
                  <div className="flex flex-col items-end">
                    <span className="text-[10px] font-black text-id-red uppercase tracking-tighter">
                      {job.matchScore}% Match
                    </span>
                    <span className="text-[10px] font-black text-slate-400 shrink-0 mt-0.5 uppercase tracking-tighter">
                      {job.salary}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {job.isPremium && (
                    <span className="px-2 py-0.5 bg-orange-50 text-orange-600 text-[9px] font-black rounded uppercase tracking-wider border border-orange-100">
                      PREMIUM
                    </span>
                  )}
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[9px] font-black rounded uppercase tracking-wider">
                    {job.type}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <span className="px-2 py-0.5 bg-slate-50 text-slate-500 text-[9px] font-black border border-slate-100 rounded uppercase tracking-wider">
                    {job.experience}
                  </span>
                  {job.tags?.slice(0, 2).map((tag, i) => (
                    <span key={i} className="px-2 py-0.5 bg-slate-50 text-slate-500 text-[9px] font-black border border-slate-100 rounded uppercase tracking-wider">
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="flex items-start gap-3 mt-4 pt-4 border-t border-slate-50">
                  <div className="shrink-0 mt-0.5">
                    <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400 group-hover:bg-id-red/10 group-hover:text-id-red transition-all">
                      {job.isVerified ? <ShieldCheck size={16} /> : <div className="text-[10px] font-black">{job.company.charAt(0)}</div>}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-black text-slate-800 hover:text-id-red cursor-pointer uppercase tracking-tight">
                        {job.company}
                      </span>
                      {job.isVerified && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/20"></div>}
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <MapPin className="w-3 h-3" />
                      <span className="text-[10px] font-bold uppercase tracking-tight">
                        {job.location}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-5 py-3 bg-slate-50/50 flex justify-between items-center border-t border-slate-100">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                  <Clock size={10} /> {job.postedAt}
                </span>
                <button 
                  className="text-slate-300 hover:text-id-red transition-all"
                  onClick={(e) => { e.stopPropagation(); alert('Loker disimpan ke bookmark'); }}
                >
                  <Bookmark className="w-4 h-4" />
                </button>
              </div>
            </div>
          )) : (
            <div className="col-span-full py-24 text-center border-2 border-dashed border-slate-100 rounded-[2.5rem] bg-slate-50/50">
              <Search className="w-12 h-12 text-slate-200 mx-auto mb-4" />
              <p className="text-slate-400 font-bold uppercase tracking-widest">Tidak ada lowongan yang ditemukan</p>
              <button 
                onClick={() => setSearchTerm('')}
                className="mt-4 text-id-red font-black text-[10px] uppercase tracking-widest hover:underline"
              >
                Reset Pencarian
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default JobBoard;
