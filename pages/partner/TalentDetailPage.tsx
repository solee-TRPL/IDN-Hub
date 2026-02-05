
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { 
  User as UserIcon, 
  MapPin, 
  Linkedin, 
  Globe, 
  Award, 
  ShieldCheck, 
  Calendar, 
  ExternalLink, 
  Loader2, 
  ChevronLeft,
  Mail,
  Zap,
  CheckCircle2,
  Eye,
  X,
  FileText,
  UserCircle,
  BookOpen,
  Hash,
  Briefcase
} from 'lucide-react';
import { Certificate, UserRole, User } from '../../types';

const APPLICATIONS_STORAGE_KEY = 'idn_demo_applications';

const calculateTier = (points: number): string => {
  if (points <= 500) return 'NEWBIE';
  if (points <= 2000) return 'SPECIALIST';
  if (points <= 5000) return 'EXPERT';
  return 'LEGEND';
};

const TalentDetailPage: React.FC<{ user: User | null }> = ({ user }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [talent, setTalent] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [viewCertImage, setViewCertImage] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const [hasApplied, setHasApplied] = useState(false);

  useEffect(() => {
    const fetchTalentDetail = async () => {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        console.error("Error fetching talent:", error);
      } else if (data) {
        setTalent({
          ...data,
          tier: calculateTier(data.points || 0),
          role_title: data.training_program || 'Network Engineer',
          level: Math.floor((data.points || 0) / 200) + 1,
          certificates: data.certificates || []
        });
      }
      setIsLoading(false);
    };

    if (id) fetchTalentDetail();
  }, [id]);

  // Efek untuk mengecek apakah alumni ini sudah melamar ke Partner yang sedang melihat
  useEffect(() => {
    const checkApplicationStatus = async () => {
      // Logic: Jika User adalah PARTNER, kita cek apakah ada relasi lamaran di Local Storage
      if (user?.role === UserRole.PARTNER && id) {
         // Cek Local Storage (Simulasi Backend Application Table)
         const applications = JSON.parse(localStorage.getItem(APPLICATIONS_STORAGE_KEY) || '[]');
         
         // Cek apakah ada aplikasi dari alumni ini (id) ke salah satu job milik partner ini (user.id)
         const hasApp = applications.some((app: any) => app.applicantId === id && app.partnerId === user.id);
         
         setHasApplied(hasApp);
      } else {
         setHasApplied(false);
      }
    };

    if (user && id) {
      checkApplicationStatus();
    }
  }, [user, id]);

  const handleContact = () => {
    if (!talent) return;
    setNotification(`Email rekrutmen dikirim ke ${talent.name}`);
    
    // Hilangkan notifikasi setelah 3 detik
    setTimeout(() => {
      setNotification(null);
    }, 3000);
  };

  if (isLoading) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center gap-4">
        <Loader2 size={48} className="text-id-red animate-spin" />
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Mengambil Data Profil...</p>
      </div>
    );
  }

  if (!talent) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
          <UserIcon size={32} />
        </div>
        <h2 className="text-xl font-black text-slate-900">Talenta Tidak Ditemukan</h2>
        <button onClick={() => navigate(-1)} className="text-[10px] font-black text-id-red uppercase tracking-widest hover:underline">Kembali</button>
      </div>
    );
  }

  const getTierStyle = (tier: string) => {
    switch (tier) {
      case 'LEGEND': return 'bg-slate-900 text-white border-slate-800';
      case 'EXPERT': return 'bg-id-red text-white border-red-700';
      case 'SPECIALIST': return 'bg-blue-600 text-white border-blue-700';
      default: return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  return (
    <div className="max-w-6xl mx-auto pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[150] bg-slate-900 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-4 animate-in slide-in-from-top-4 fade-in duration-300 border border-slate-800">
          <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center shrink-0">
            <CheckCircle2 className="text-white" size={18} />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Sukses</span>
            <span className="text-sm font-black tracking-tight">{notification}</span>
          </div>
          <button onClick={() => setNotification(null)} className="ml-2 text-slate-500 hover:text-white transition-colors">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Modal Preview Image */}
      {viewCertImage && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-md" onClick={() => setViewCertImage(null)}></div>
          <div className="relative max-w-4xl w-full animate-in zoom-in-95">
            <button onClick={() => setViewCertImage(null)} className="absolute -top-12 right-0 text-white flex items-center gap-2 font-black text-xs uppercase tracking-widest hover:text-id-red transition-colors">
              <X size={24} /> Tutup
            </button>
            <img src={viewCertImage} alt="Certificate Proof" className="w-full h-auto rounded-xl shadow-2xl border-4 border-white/10" />
          </div>
        </div>
      )}

      <button 
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-slate-400 hover:text-slate-900 transition-colors mb-8 group"
      >
        <ChevronLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
        <span className="text-xs font-black uppercase tracking-widest">Kembali ke Pencarian</span>
      </button>

      {/* Header Profile */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 p-10 mb-8 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-slate-50 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/2"></div>
        
        <div className="flex flex-col md:flex-row gap-10 relative z-10">
          <div className="shrink-0">
            <div className="w-32 h-32 bg-slate-100 rounded-[2rem] flex items-center justify-center shadow-lg border-4 border-white overflow-hidden">
              {talent.avatar_url ? (
                <img src={talent.avatar_url} alt={talent.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-4xl font-black text-slate-300 italic">{(talent.name || 'A').substring(0, 2).toUpperCase()}</span>
              )}
            </div>
          </div>

          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-3 mb-2">
              <h1 className="text-3xl font-black text-slate-900 tracking-tight uppercase">{talent.name}</h1>
              <ShieldCheck className="text-emerald-500" size={24} />
            </div>
            
            <div className="flex flex-wrap items-center gap-3 mb-6">
              <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${getTierStyle(talent.tier)}`}>
                {talent.tier}
              </span>
              <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg text-[9px] font-black uppercase tracking-widest border border-blue-100">
                {talent.role_title}
              </span>
              <span className="px-3 py-1 bg-slate-50 text-slate-500 rounded-lg text-[9px] font-black uppercase tracking-widest border border-slate-100">
                Level {talent.level}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="flex flex-col">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Trust Score</span>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${talent.trust_score}%` }}></div>
                  </div>
                  <span className="text-sm font-black text-emerald-600">{talent.trust_score}%</span>
                </div>
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Total XP</span>
                <div className="flex items-center gap-2">
                  <Zap size={16} className="text-id-red fill-id-red" />
                  <span className="text-lg font-black text-slate-900 tracking-tight">{talent.points.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Kolom Kiri: Info & Skills */}
        <div className="lg:col-span-4 space-y-8">
          <div className="bg-white rounded-[2rem] border border-slate-100 p-8 shadow-sm space-y-6">
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em] border-b border-slate-50 pb-4">Data Lengkap Alumni</h3>
            
            <div className="space-y-5">
              {/* Kontak */}
              <div className="flex items-start gap-3">
                <Mail size={18} className="text-slate-300 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Email Kontak</span>
                  <p className="text-xs font-bold text-slate-700 break-all">{talent.email}</p>
                </div>
              </div>

              {/* Lokasi */}
              <div className="flex items-start gap-3">
                <MapPin size={18} className="text-slate-300 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Lokasi Domisili</span>
                  <p className="text-xs font-bold text-slate-700 uppercase">{talent.location || '-'}</p>
                </div>
              </div>

              {/* Training IDN */}
              <div className="flex items-start gap-3">
                <BookOpen size={18} className="text-slate-300 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Program Training</span>
                  <p className="text-xs font-bold text-slate-700 uppercase">{talent.category || 'IT General'}</p>
                  <p className="text-[10px] text-slate-500 font-medium">{talent.training_program || 'N/A'}</p>
                </div>
              </div>

              {/* Batch */}
              <div className="flex items-start gap-3">
                <Hash size={18} className="text-slate-300 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Angkatan / Batch</span>
                  <p className="text-xs font-bold text-slate-700 uppercase">{talent.batch || 'Reguler'}</p>
                </div>
              </div>
              
              {/* Bio */}
              <div className="flex items-start gap-3">
                <FileText size={18} className="text-slate-300 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Bio Ringkas</span>
                  <p className="text-xs font-medium text-slate-600 italic leading-relaxed">"{talent.bio || 'Tidak ada bio.'}"</p>
                </div>
              </div>
            </div>

            <div className="pt-4 flex flex-col gap-3">
              {talent.linkedin && (
                <a href={`https://${talent.linkedin.replace(/^https?:\/\//, '')}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 w-full py-3 bg-[#0077b5]/10 text-[#0077b5] rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#0077b5]/20 transition-all">
                  <Linkedin size={16} /> Profil LinkedIn
                </a>
              )}
              {talent.portfolio && (
                <a href={`https://${talent.portfolio.replace(/^https?:\/\//, '')}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 w-full py-3 bg-slate-50 text-slate-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 transition-all border border-slate-200">
                  <Globe size={16} /> Website / Portfolio
                </a>
              )}
            </div>
          </div>

          <div className="bg-white rounded-[2rem] border border-slate-100 p-8 shadow-sm">
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em] border-b border-slate-50 pb-4 mb-6">Top Skills</h3>
            <div className="flex flex-wrap gap-2">
              {talent.skills && talent.skills.length > 0 ? talent.skills.map((skill: string, idx: number) => (
                <span key={idx} className="px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-lg text-[10px] font-black text-slate-600 uppercase tracking-tight">
                  {skill}
                </span>
              )) : (
                <p className="text-xs text-slate-400 italic">Belum ada skill ditambahkan.</p>
              )}
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Sertifikat & Action */}
        <div className="lg:col-span-8 space-y-8">
          <div className="bg-white rounded-[2rem] border border-slate-100 p-10 shadow-sm">
            <div className="flex items-center gap-3 mb-8">
              <Award size={20} className="text-amber-500" />
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-[0.2em]">Sertifikasi & Lisensi</h3>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {talent.certificates && talent.certificates.length > 0 ? talent.certificates.map((cert: Certificate) => (
                <div key={cert.id} className="p-6 bg-slate-50/50 border border-slate-100 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 group hover:border-amber-200 transition-all">
                  <div className="flex gap-5">
                    <div className="w-16 h-16 bg-white border border-slate-100 rounded-2xl flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
                      {cert.imageUrl ? (
                        <img src={cert.imageUrl} alt="Thumbnail" className="w-full h-full object-cover" />
                      ) : (
                        <Award className="text-amber-500" size={32} />
                      )}
                    </div>
                    <div className="flex flex-col justify-center">
                      <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight mb-1">{cert.name}</h4>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{cert.issuer}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="flex items-center gap-1 text-[9px] font-medium text-slate-400 uppercase tracking-widest bg-white px-2 py-0.5 rounded border border-slate-100">
                          <Calendar size={10} /> {new Date(cert.issueDate).toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    {cert.imageUrl && (
                      <button 
                        onClick={() => setViewCertImage(cert.imageUrl || null)}
                        className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-50 text-emerald-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-100 transition-all border border-emerald-100"
                      >
                        <Eye size={14} /> Bukti Fisik
                      </button>
                    )}
                    {cert.credentialUrl && (
                      <a 
                        href={cert.credentialUrl} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 bg-white border border-slate-200 text-slate-500 rounded-xl text-[10px] font-black uppercase tracking-widest hover:text-blue-600 hover:border-blue-200 transition-all"
                      >
                        <ExternalLink size={14} /> Validasi
                      </a>
                    )}
                  </div>
                </div>
              )) : (
                <div className="py-16 text-center border-2 border-dashed border-slate-100 rounded-3xl bg-slate-50/30">
                  <FileText size={40} className="mx-auto mb-3 text-slate-300" />
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Belum ada sertifikat terlampir</p>
                </div>
              )}
            </div>
          </div>

          {/* Hanya Tampilkan Banner jika User adalah Partner DAN Alumni telah melamar */}
          {user?.role === UserRole.PARTNER && hasApplied && (
            <div className="bg-slate-900 rounded-[2.5rem] p-10 text-white shadow-2xl shadow-slate-900/20 relative overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-700">
              <div className="absolute top-0 right-0 w-64 h-64 bg-id-red/20 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2"></div>
              
              <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-xl font-black uppercase tracking-tight">Tertarik merekrut {talent.name}?</h3>
                    <div className="bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-widest flex items-center gap-1">
                      <Briefcase size={8} /> Applicant Match
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 font-medium leading-relaxed max-w-md">
                    Gunakan fitur penawaran resmi untuk menghubungkan perusahaan Anda langsung dengan talenta ini melalui email terverifikasi.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
                  <button 
                    onClick={handleContact}
                    className="px-8 py-4 bg-id-red text-white text-[10px] font-black rounded-xl uppercase tracking-widest hover:bg-red-700 transition-all shadow-xl shadow-red-500/30 active:scale-95 text-center"
                  >
                    Tawarkan Pekerjaan
                  </button>
                  <button 
                    onClick={() => window.location.href = `mailto:${talent.email}`}
                    className="px-8 py-4 bg-white/10 text-white text-[10px] font-black rounded-xl uppercase tracking-widest hover:bg-white/20 transition-all border border-white/10 flex items-center justify-center gap-2"
                  >
                    <Mail size={16} /> Kirim Email
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TalentDetailPage;
