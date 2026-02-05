
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { User, Job, UserRole } from '../../types';
import { supabase } from '../../lib/supabase';
import { 
  MapPin, 
  Users, 
  ShieldCheck, 
  Briefcase, 
  Globe, 
  ChevronLeft, 
  Bookmark,
  CheckCircle2,
  Instagram,
  Linkedin,
  ExternalLink,
  Image as ImageIcon,
  Building,
  Loader2,
  Coins,
  Send,
  Clock,
  ArrowRight,
  FileText,
  ListChecks,
  AlertCircle
} from 'lucide-react';

const APPLICATIONS_STORAGE_KEY = 'idn_demo_applications';

const JobDetailPage: React.FC<{ user: User }> = ({ user }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [companyProfile, setCompanyProfile] = useState<any>(null);
  const [activeSection, setActiveSection] = useState('loker-pilihan');
  const [isApplying, setIsApplying] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [companyJobs, setCompanyJobs] = useState<any[]>([]);

  useEffect(() => {
    const fetchJobDetail = async () => {
      setIsLoading(true);
      
      let currentJobData = null;

      // 1. Fetch Job Detail
      const { data: jobData, error: jobError } = await supabase
        .from('jobs')
        .select('*')
        .eq('id', id)
        .single();

      if (jobData && !jobError) {
        currentJobData = {
          ...jobData,
          postedAt: new Date(jobData.created_at).toLocaleDateString('id-ID'),
        };
        setJob(currentJobData);

        // 2. Fetch Company Profile (DB - Single Source of Truth)
        if (currentJobData.partner_id) {
          const { data: profileData } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', currentJobData.partner_id)
            .single();
          
          if (profileData) {
            let bioInfo = { industry: '', capital: '', size: '', culture: '' };
            if (profileData.bio && profileData.bio.includes('|')) {
                const parts = profileData.bio.split('|');
                bioInfo = {
                    industry: parts[0]?.trim(),
                    capital: parts[1]?.trim(),
                    size: parts[2]?.trim(),
                    culture: parts[3]?.trim()
                };
            }

            setCompanyProfile({
              companyName: profileData.name,
              logo: profileData.avatar_url,
              industry: bioInfo.industry || 'Technology & IT Services',
              companySize: bioInfo.size || '51-200 Karyawan',
              capitalType: bioInfo.capital || 'Swasta Nasional',
              culture: bioInfo.culture || 'Informasi kultur belum tersedia.',
              location: profileData.location || currentJobData.location,
              gallery: profileData.gallery || [],
              website: profileData.portfolio,
              linkedin: profileData.linkedin
            });
          }
        }
      }

      // 3. Fetch Company Jobs (Lowongan lain dari perusahaan yang sama)
      if (currentJobData) {
        let query = supabase.from('jobs').select('*').eq('status', 'AKTIF');
        
        if (currentJobData.partner_id) {
          query = query.eq('partner_id', currentJobData.partner_id);
        } else {
          query = query.eq('company', currentJobData.company);
        }

        const { data: relatedJobs } = await query;
        
        if (relatedJobs) {
          const formattedRelated = relatedJobs.map((j: any) => ({
            ...j,
            postedAt: new Date(j.created_at).toLocaleDateString('id-ID')
          }));
          setCompanyJobs(formattedRelated);
        }
      }
      
      const applications = JSON.parse(localStorage.getItem(APPLICATIONS_STORAGE_KEY) || '[]');
      const alreadyApplied = applications.some((app: any) => app.jobId === id && app.applicantId === user.id);
      setHasApplied(alreadyApplied);

      setIsLoading(false);
    };

    if (id) {
      fetchJobDetail();
      window.scrollTo(0, 0); 
    }
  }, [id, user.id]);

  const handleApply = async () => {
    if (user.role !== UserRole.ALUMNI) {
      alert("Hanya akun Alumni yang dapat melamar pekerjaan.");
      return;
    }

    if (hasApplied) return;

    setIsApplying(true);
    await new Promise(resolve => setTimeout(resolve, 1500));

    const applications = JSON.parse(localStorage.getItem(APPLICATIONS_STORAGE_KEY) || '[]');
    
    const newApplication = {
      id: Math.random().toString(36).substr(2, 9),
      jobId: job.id,
      applicantId: user.id,
      partnerId: job.partner_id,
      appliedAt: new Date().toISOString(),
      status: 'PENDING'
    };

    localStorage.setItem(APPLICATIONS_STORAGE_KEY, JSON.stringify([...applications, newApplication]));
    
    setHasApplied(true);
    setIsApplying(false);
    alert("Lamaran berhasil dikirim! Profil Anda kini dapat dilihat oleh Partner di menu Talent Search.");
  };

  const scrollToSection = (sectionId: string) => {
    setActiveSection(sectionId);
    const element = document.getElementById(sectionId);
    if (element) {
      // Offset untuk sticky header dan tabs
      const yOffset = -180; 
      const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 size={40} className="text-id-red animate-spin" />
        <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Menghubungkan ke Cloud...</p>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300 mb-2">
          <Briefcase size={32} />
        </div>
        <h2 className="text-xl font-black text-slate-900 uppercase">Lowongan Tidak Ditemukan</h2>
        <button onClick={() => navigate(-1)} className="px-8 py-3 bg-slate-900 text-white text-[10px] font-black rounded-xl uppercase tracking-widest">Kembali</button>
      </div>
    );
  }

  const displayCompanyName = companyProfile?.companyName || job.company;
  const displayLogo = companyProfile?.logo;
  const displayIndustry = companyProfile?.industry || 'Technology & IT';
  const displayLocation = companyProfile?.location || job.location;
  const displaySize = companyProfile?.companySize || '51-200 Karyawan';
  const displayCapitalType = companyProfile?.capitalType || 'Swasta Nasional';
  const displayCulture = companyProfile?.culture || 'Informasi kultur belum tersedia.';
  const displayGallery = companyProfile?.gallery || [];

  const navItems = [
    { id: 'loker-pilihan', label: 'Loker Pilihan' },
    { id: 'deskripsi', label: 'Deskripsi' },
    { id: 'kultur', label: 'Kultur Perusahaan' },
    { id: 'kontak', label: 'Hubungi Kami' },
    { id: 'galeri', label: 'Galeri' },
    { id: 'loker-lain', label: `(${companyJobs.length}) Loker` },
  ];

  return (
    <div className="max-w-5xl mx-auto pb-28 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-slate-400 hover:text-slate-900 transition-colors mb-8 group"
      >
        <ChevronLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
        <span className="text-xs font-black uppercase tracking-widest">Kembali</span>
      </button>

      {/* Company Header Card */}
      <div className="bg-white rounded-3xl border border-slate-100 p-10 mb-8 shadow-sm">
        <div className="flex flex-col md:flex-row gap-10">
          <div className="shrink-0">
            <div className="w-24 h-24 bg-white border border-slate-100 rounded-3xl flex items-center justify-center p-2 shadow-sm overflow-hidden text-center">
              {displayLogo ? (
                <img src={displayLogo} alt={displayCompanyName} className="w-full h-full object-cover rounded-xl" />
              ) : (
                <div className="w-full h-full bg-slate-100 rounded-xl flex items-center justify-center font-black text-2xl text-slate-300 italic">
                  {displayCompanyName.substring(0, 2).toUpperCase()}
                </div>
              )}
            </div>
          </div>

          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck className="text-emerald-500" size={20} />
              <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase">{displayCompanyName}</h1>
            </div>
            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6">ID-Networkers Verified Hiring Partner</p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-10">
              <div className="flex items-center gap-3 text-slate-500">
                <MapPin size={16} className="text-slate-300" />
                <span className="text-[11px] font-bold uppercase tracking-tight">{displayLocation}</span>
              </div>
              <div className="flex items-center gap-3 text-slate-500">
                <Users size={16} className="text-slate-300" />
                <span className="text-[11px] font-bold uppercase tracking-tight">{displaySize}</span>
              </div>
              <div className="flex items-center gap-3 text-slate-500">
                <Coins size={16} className="text-slate-300" />
                <span className="text-[11px] font-bold uppercase tracking-tight">{displayCapitalType}</span>
              </div>
              <div className="flex items-center gap-3 text-slate-500">
                <Briefcase size={16} className="text-slate-300" />
                <span className="text-[11px] font-bold uppercase tracking-tight">{displayIndustry}</span>
              </div>
              <div className="flex items-center gap-3 text-slate-500">
                <CheckCircle2 size={16} className="text-emerald-500" />
                <span className="text-[11px] font-bold uppercase tracking-tight">Verified Partner</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Tabs Navigation */}
      <div className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-100 mb-10 pt-2">
        <div className="flex items-center gap-8 overflow-x-auto pb-4 scrollbar-hide">
          {navItems.map((item) => (
            <button 
              key={item.id} 
              onClick={() => scrollToSection(item.id)}
              className={`text-[11px] font-black uppercase tracking-widest whitespace-nowrap transition-colors relative pb-1
                ${activeSection === item.id ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600'}
              `}
            >
              {item.label}
              {activeSection === item.id && <div className="absolute -bottom-[17px] left-0 w-full h-0.5 bg-slate-900 rounded-full"></div>}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Content Sections */}
      <div className="space-y-12">
        
        {/* SECTION 1: LOKER PILIHAN (SUMMARY CARD) */}
        <section id="loker-pilihan" className="scroll-mt-32">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-widest">Loker Pilihan</h2>
            <button className="text-[10px] font-black text-blue-500 uppercase hover:underline">Lihat Loker Lainnya</button>
          </div>
          
          <div className="bg-white rounded-2xl border border-slate-100 p-8 shadow-sm group hover:border-id-red transition-all">
            <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-6">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <h3 className="text-base font-black text-slate-900 group-hover:text-id-red transition-colors uppercase">{job.title}</h3>
                  <span className="text-[11px] font-black text-blue-500 px-2 py-0.5 bg-blue-50 rounded">{job.salary}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="px-3 py-1 bg-slate-50 text-slate-500 text-[10px] font-black rounded-lg uppercase border border-slate-100">{job.type}</span>
                  <span className="px-3 py-1 bg-slate-50 text-slate-500 text-[10px] font-black rounded-lg uppercase border border-slate-100">{job.experience}</span>
                  <span className="px-3 py-1 bg-slate-50 text-slate-500 text-[10px] font-black rounded-lg uppercase border border-slate-100">Verified Skills</span>
                </div>
              </div>
              <Bookmark className="text-slate-200 hover:text-id-red transition-colors cursor-pointer" size={20} />
            </div>

            <div className="flex items-center gap-4 pt-6 border-t border-slate-50">
              <div className="w-8 h-8 bg-slate-50 rounded-lg flex items-center justify-center text-emerald-500 overflow-hidden">
                {displayLogo ? <img src={displayLogo} className="w-full h-full object-cover" /> : <ShieldCheck size={16} />}
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-900 uppercase tracking-tight">{displayCompanyName}</span>
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tight">{displayLocation}</span>
              </div>
              <span className="ml-auto text-[9px] font-bold text-slate-300 uppercase tracking-widest">{job.postedAt}</span>
            </div>
          </div>
        </section>

        {/* SECTION 2: TENTANG PERUSAHAAN (DESKRIPSI LENGKAP) */}
        <section id="deskripsi" className="scroll-mt-32">
          <div className="flex items-center gap-3 mb-6">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-widest">Tentang Perusahaan</h2>
          </div>
          
          <div className="bg-white rounded-2xl border border-slate-100 p-10 shadow-sm">
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-tight mb-4">Deskripsi</h3>
            <div className="prose prose-sm max-w-none text-slate-600">
              <p className="whitespace-pre-line leading-7 text-xs font-medium text-slate-500">
                {job.description || "Detail deskripsi pekerjaan belum tersedia."}
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 3: KULTUR */}
        <section id="kultur" className="scroll-mt-32">
          <div className="flex items-center gap-3 mb-6">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-widest">Kultur Perusahaan</h2>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 p-10 shadow-sm">
            <p className="text-xs text-slate-500 leading-relaxed italic whitespace-pre-line">
              {displayCulture}
            </p>
          </div>
        </section>

        {/* SECTION 4: KONTAK */}
        <section id="kontak" className="scroll-mt-32">
          <div className="flex items-center gap-3 mb-6">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-widest">Hubungi Kami</h2>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 p-10 shadow-sm">
            <div className="space-y-6">
              <div>
                <h3 className="text-[10px] font-black text-slate-900 uppercase tracking-widest mb-2">Alamat</h3>
                <div className="flex items-start gap-2">
                  <MapPin size={14} className="text-slate-400 shrink-0 mt-0.5" />
                  <p className="text-xs font-medium text-slate-600 uppercase tracking-tight leading-relaxed">{displayLocation}</p>
                </div>
                <button className="mt-2 text-[10px] font-bold text-blue-500 flex items-center gap-1 hover:underline">
                  <Globe size={10} /> Lihat peta
                </button>
              </div>
              <div className="border-t border-slate-50 pt-6">
                <h3 className="text-[10px] font-black text-slate-900 uppercase tracking-widest mb-4">Website dan Media Sosial</h3>
                <div className="flex flex-wrap gap-6">
                  {companyProfile?.website && (
                    <a href={companyProfile.website.startsWith('http') ? companyProfile.website : `https://${companyProfile.website}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest hover:text-slate-900 transition-colors">
                      <Globe size={14} /> Website
                    </a>
                  )}
                  {companyProfile?.linkedin && (
                    <a href={companyProfile.linkedin.startsWith('http') ? companyProfile.linkedin : `https://${companyProfile.linkedin}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest hover:text-slate-900 transition-colors">
                      <Linkedin size={14} /> Facebook
                    </a>
                  )}
                   <a href="#" className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest hover:text-slate-900 transition-colors">
                      <Instagram size={14} /> Instagram
                    </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: GALERI */}
        <section id="galeri" className="scroll-mt-32">
          <div className="flex items-center gap-3 mb-6">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-widest">Galeri</h2>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 p-10 shadow-sm">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
              {displayGallery.length > 0 ? (
                displayGallery.map((img: string, idx: number) => (
                  <div key={idx} className="aspect-video rounded-xl overflow-hidden border border-slate-50 shadow-sm hover:scale-[1.02] transition-transform cursor-pointer">
                    <img src={img} alt={`Gallery ${idx}`} className="w-full h-full object-cover" />
                  </div>
                ))
              ) : (
                <div className="col-span-full py-10 flex flex-col items-center justify-center text-center">
                  <ImageIcon size={32} className="text-slate-200 mb-2" />
                  <p className="text-slate-300 font-bold uppercase tracking-widest italic text-[10px]">Tidak ada foto</p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* SECTION 6: LOKER LAIN */}
        <section id="loker-lain" className="scroll-mt-32">
          <div className="flex items-center gap-3 mb-6">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-widest">({companyJobs.length}) Loker</h2>
          </div>
          
          {companyJobs.length > 0 ? (
            <div className="grid grid-cols-1 gap-4">
              {companyJobs.map((cJob) => (
                <div 
                  key={cJob.id} 
                  onClick={() => {
                    if (cJob.id !== job.id) {
                      navigate(`/jobs/${cJob.id}`);
                    }
                  }}
                  className={`bg-white rounded-2xl border p-6 transition-all group cursor-pointer ${
                    cJob.id === job.id 
                      ? 'border-id-red/20 ring-1 ring-id-red/10 bg-red-50/10' 
                      : 'border-slate-100 hover:border-blue-200 hover:shadow-md'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight group-hover:text-blue-600 transition-colors mb-2">
                        {cJob.title}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                         <span className="px-2 py-0.5 bg-slate-50 border border-slate-100 rounded text-[9px] font-bold text-slate-500 uppercase">{cJob.type}</span>
                         <span className="px-2 py-0.5 bg-slate-50 border border-slate-100 rounded text-[9px] font-bold text-slate-500 uppercase">{cJob.experience || '1 Tahun'}</span>
                         <span className="px-2 py-0.5 bg-slate-50 border border-slate-100 rounded text-[9px] font-bold text-slate-500 uppercase">Minimal SMA/SMK</span>
                      </div>
                      <div className="flex flex-wrap gap-2 mt-2">
                         <span className="px-2 py-0.5 bg-slate-50 border border-slate-100 rounded text-[9px] font-bold text-slate-500 uppercase">Administrasi</span>
                         <span className="px-2 py-0.5 bg-slate-50 border border-slate-100 rounded text-[9px] font-bold text-blue-500 uppercase">+2</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest bg-blue-50 px-2 py-1 rounded">
                      {cJob.salary || 'Gaji Kompetitif'}
                    </span>
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-50 flex items-center gap-3">
                     <div className="w-6 h-6 bg-slate-100 rounded-full flex items-center justify-center overflow-hidden">
                       {displayLogo ? <img src={displayLogo} className="w-full h-full object-cover" /> : <ShieldCheck size={12} />}
                     </div>
                     <div className="flex flex-col">
                        <span className="text-[9px] font-medium text-slate-500">{displayCompanyName}</span>
                        <span className="text-[9px] font-medium text-slate-400">{cJob.location}</span>
                     </div>
                  </div>
                  
                  <div className="mt-3 flex justify-between items-center">
                    <span className="text-[8px] font-medium text-slate-300 italic">{cJob.postedAt}</span>
                    <Bookmark size={14} className="text-slate-300" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest italic">Tidak ada lowongan lain yang tersedia saat ini.</p>
            </div>
          )}
        </section>
      </div>
      
      {/* Fixed Apply Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 p-4 md:p-6 z-40 flex justify-center shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
        <div className="max-w-5xl w-full flex items-center justify-between gap-6">
          <div className="hidden md:flex flex-col">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Tertarik dengan posisi ini?</span>
            <span className="text-sm font-black text-slate-900 uppercase tracking-tight">{job.title}</span>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            {hasApplied ? (
              <button 
                disabled
                className="flex-1 md:flex-none px-10 py-4 bg-emerald-50 text-emerald-600 border border-emerald-200 text-[11px] font-black rounded-xl uppercase tracking-widest cursor-not-allowed flex items-center gap-2"
              >
                <CheckCircle2 size={16} /> Lamaran Terkirim
              </button>
            ) : (
              <button 
                onClick={handleApply}
                disabled={isApplying}
                className="flex-1 md:flex-none px-10 py-4 bg-id-red text-white text-[11px] font-black rounded-xl uppercase tracking-widest hover:bg-red-700 transition-all shadow-xl shadow-red-500/20 active:scale-95 flex items-center justify-center gap-2 disabled:opacity-70 disabled:active:scale-100"
              >
                {isApplying ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Mengirim...
                  </>
                ) : (
                  <>
                    Lamar Sekarang <Send size={14} />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobDetailPage;
