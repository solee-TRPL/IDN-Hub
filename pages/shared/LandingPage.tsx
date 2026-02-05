
import React, { useState } from 'react';
import { UserRole, UserStatus } from '../../types';
import { supabase } from '../../lib/supabase';
import { 
  X,
  Lock,
  Mail,
  ShieldAlert,
  ArrowRight,
  FileText,
  Users,
  Frown,
  DollarSign,
  CheckCircle2,
  ChevronDown,
  Building,
  User as UserIcon,
  MessageSquare,
  Phone,
  Globe,
  Linkedin,
  AlertCircle
} from 'lucide-react';

interface LandingPageProps {
  onLogin: (role: UserRole, email?: string) => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onLogin }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isRegisterPartnerOpen, setIsRegisterPartnerOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Partner Registration Form State
  const [partnerForm, setPartnerForm] = useState({
    companyName: '',
    officialEmail: '',
    password: '',
    picName: '',
    website: '',
    linkedin: ''
  });
  
  // Custom Validation Errors State
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [regSuccess, setRegSuccess] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    const normalizedEmail = email.trim().toLowerCase();

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('email', normalizedEmail)
      .single();

    setTimeout(() => {
      if (password !== 'idnmantab') {
        setError('Password salah. Gunakan: idnmantab');
        setIsSubmitting(false);
        return;
      }

      const isDummy = normalizedEmail === 'admin@gmail.com' || normalizedEmail === 'alumni@gmail.com' || normalizedEmail === 'partner@gmail.com' || normalizedEmail === 'patner@gmail.com';

      if (!profile && !isDummy) {
        setError('Email tidak terdaftar di sistem ID-Networks.');
        setIsSubmitting(false);
        return;
      }

      if (profile && profile.status === UserStatus.PENDING) {
        if (profile.role === UserRole.PARTNER) {
          setError('Akun Perusahaan Anda sedang dalam peninjauan oleh Admin. Mohon tunggu approval.');
        } else {
          setError('Akun Anda belum aktif. Silakan gunakan link invitation dari Admin.');
        }
        setIsSubmitting(false);
        return;
      }

      if (normalizedEmail === 'admin@gmail.com' || (profile && profile.role === UserRole.ADMIN)) {
        onLogin(UserRole.ADMIN, normalizedEmail);
      } else if (normalizedEmail === 'alumni@gmail.com' || (profile && profile.role === UserRole.ALUMNI)) {
        onLogin(UserRole.ALUMNI, normalizedEmail);
      } else if (normalizedEmail === 'partner@gmail.com' || normalizedEmail === 'patner@gmail.com' || (profile && profile.role === UserRole.PARTNER)) {
        onLogin(UserRole.PARTNER, normalizedEmail);
      } else {
        setError('Terjadi kesalahan otorisasi.');
        setIsSubmitting(false);
      }
    }, 800);
  };

  const validatePartnerForm = () => {
    const errors: Record<string, string> = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    if (!partnerForm.companyName.trim()) errors.companyName = 'Nama perusahaan wajib diisi';
    if (!partnerForm.picName.trim()) errors.picName = 'Nama PIC HR wajib diisi';
    
    if (!partnerForm.officialEmail.trim()) {
      errors.officialEmail = 'Email resmi wajib diisi';
    } else if (!emailRegex.test(partnerForm.officialEmail)) {
      errors.officialEmail = 'Format email tidak valid';
    }

    if (!partnerForm.password) {
      errors.password = 'Password wajib diisi';
    } else if (partnerForm.password.length < 8) {
      errors.password = 'Password minimal 8 karakter';
    }

    if (!partnerForm.linkedin.trim()) {
      errors.linkedin = 'Website atau LinkedIn wajib diisi';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePartnerRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!validatePartnerForm()) return;

    setIsSubmitting(true);

    const { error: regErr } = await supabase.from('profiles').insert({
      email: partnerForm.officialEmail.trim().toLowerCase(),
      name: partnerForm.companyName.trim(),
      role: UserRole.PARTNER,
      status: UserStatus.PENDING,
      bio: `PIC HR: ${partnerForm.picName} | Web/LinkedIn: ${partnerForm.website || partnerForm.linkedin}`,
      points: 0,
      badge: 'Newbie',
      trust_score: 100
    });

    if (regErr) {
      if (regErr.message.includes('unique')) {
        setValidationErrors({ officialEmail: 'Email ini sudah terdaftar sebagai partner' });
      } else {
        setError('Gagal registrasi: ' + regErr.message);
      }
      setIsSubmitting(false);
    } else {
      setRegSuccess(true);
      setIsSubmitting(false);
    }
  };

  const clearFieldError = (field: string) => {
    if (validationErrors[field]) {
      setValidationErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-inter">
      {/* Partner Registration Modal */}
      {isRegisterPartnerOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300" onClick={() => setIsRegisterPartnerOpen(false)}></div>
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg overflow-hidden relative z-10 animate-in zoom-in-95 duration-200">
            <div className="p-8 md:p-10">
              {!regSuccess ? (
                <>
                  <div className="flex justify-between items-center mb-8">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                        <Building size={24} />
                      </div>
                      <span className="font-black text-lg tracking-tight text-slate-900 uppercase">Partner Registration</span>
                    </div>
                    <button onClick={() => setIsRegisterPartnerOpen(false)} className="p-2 text-slate-300 hover:text-slate-900 transition-colors">
                      <X size={20} />
                    </button>
                  </div>

                  <form onSubmit={handlePartnerRegister} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Nama Perusahaan</label>
                        <input 
                          className={`w-full px-4 py-3 bg-slate-50 border rounded-xl focus:border-blue-500 text-xs font-bold outline-none transition-all ${validationErrors.companyName ? 'border-id-red bg-red-50/30' : 'border-slate-100'}`} 
                          placeholder="Cisco Systems" 
                          value={partnerForm.companyName} 
                          onChange={e => { setPartnerForm({...partnerForm, companyName: e.target.value}); clearFieldError('companyName'); }} 
                        />
                        {validationErrors.companyName && <p className="text-[9px] font-black text-id-red uppercase tracking-tight ml-1 animate-in fade-in slide-in-from-top-1">{validationErrors.companyName}</p>}
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Nama PIC HR</label>
                        <input 
                          className={`w-full px-4 py-3 bg-slate-50 border rounded-xl focus:border-blue-500 text-xs font-bold outline-none transition-all ${validationErrors.picName ? 'border-id-red bg-red-50/30' : 'border-slate-100'}`} 
                          placeholder="Budi Santoso" 
                          value={partnerForm.picName} 
                          onChange={e => { setPartnerForm({...partnerForm, picName: e.target.value}); clearFieldError('picName'); }} 
                        />
                        {validationErrors.picName && <p className="text-[9px] font-black text-id-red uppercase tracking-tight ml-1 animate-in fade-in slide-in-from-top-1">{validationErrors.picName}</p>}
                      </div>
                    </div>
                    
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Email Resmi (Domain Perusahaan)</label>
                      <input 
                        type="email" 
                        className={`w-full px-4 py-3 bg-slate-50 border rounded-xl focus:border-blue-500 text-xs font-bold outline-none transition-all ${validationErrors.officialEmail ? 'border-id-red bg-red-50/30' : 'border-slate-100'}`} 
                        placeholder="hrd@cisco.com" 
                        value={partnerForm.officialEmail} 
                        onChange={e => { setPartnerForm({...partnerForm, officialEmail: e.target.value}); clearFieldError('officialEmail'); }} 
                      />
                      {validationErrors.officialEmail && <p className="text-[9px] font-black text-id-red uppercase tracking-tight ml-1 animate-in fade-in slide-in-from-top-1">{validationErrors.officialEmail}</p>}
                    </div>
                    
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Password Baru</label>
                      <input 
                        type="password" 
                        className={`w-full px-4 py-3 bg-slate-50 border rounded-xl focus:border-blue-500 text-xs font-bold outline-none transition-all ${validationErrors.password ? 'border-id-red bg-red-50/30' : 'border-slate-100'}`} 
                        placeholder="Minimal 8 karakter" 
                        value={partnerForm.password} 
                        onChange={e => { setPartnerForm({...partnerForm, password: e.target.value}); clearFieldError('password'); }} 
                      />
                      {validationErrors.password && <p className="text-[9px] font-black text-id-red uppercase tracking-tight ml-1 animate-in fade-in slide-in-from-top-1">{validationErrors.password}</p>}
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Website / LinkedIn</label>
                      <input 
                        className={`w-full px-4 py-3 bg-slate-50 border rounded-xl focus:border-blue-500 text-xs font-bold outline-none transition-all ${validationErrors.linkedin ? 'border-id-red bg-red-50/30' : 'border-slate-100'}`} 
                        placeholder="https://linkedin.com/company/..." 
                        value={partnerForm.linkedin} 
                        onChange={e => { setPartnerForm({...partnerForm, linkedin: e.target.value}); clearFieldError('linkedin'); }} 
                      />
                      {validationErrors.linkedin && <p className="text-[9px] font-black text-id-red uppercase tracking-tight ml-1 animate-in fade-in slide-in-from-top-1">{validationErrors.linkedin}</p>}
                    </div>

                    {error && (
                      <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-id-red">
                        <AlertCircle size={14} />
                        <p className="text-[10px] font-black uppercase tracking-tight">{error}</p>
                      </div>
                    )}

                    <button 
                      type="submit" 
                      disabled={isSubmitting} 
                      className="w-full py-4 bg-blue-600 text-white text-xs font-black rounded-xl uppercase tracking-widest hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20 disabled:opacity-50"
                    >
                      {isSubmitting ? 'Mengirim...' : 'Ajukan Kemitraan'}
                    </button>
                  </form>
                </>
              ) : (
                <div className="text-center py-6 animate-in zoom-in-95">
                  <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6">
                    <CheckCircle2 size={48} />
                  </div>
                  <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-2">Permohonan Terkirim</h3>
                  <p className="text-xs font-medium text-slate-400 mb-8 leading-relaxed px-4">
                    Data perusahaan Anda telah kami terima. Admin ID-Networks akan melakukan verifikasi dalam 1-2 hari kerja. Pemberitahuan akan dikirim ke email <b>{partnerForm.officialEmail}</b>.
                  </p>
                  <button onClick={() => setIsRegisterPartnerOpen(false)} className="w-full py-4 bg-slate-900 text-white text-[10px] font-black rounded-xl uppercase tracking-widest">Tutup</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Login Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300" onClick={() => setIsModalOpen(false)}></div>
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden relative z-10 animate-in zoom-in-95 duration-200">
            <div className="p-8 md:p-10">
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-3">
                  <img src="../../assets/Logo-Background.png" alt="idn" className="w-8 h-8 object-contain" />
                  <span className="font-black text-lg tracking-tight text-slate-900 uppercase">TALENT HUB</span>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-300 hover:text-slate-900 transition-colors">
                  <X size={20} />
                </button>
              </div>

              <div className="mb-8">
                <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">Selamat Datang</h2>
                <p className="text-xs font-medium text-slate-400 mt-1 uppercase tracking-widest italic">Akses khusus Alumni Terverifikasi & Partners.</p>
              </div>

              <form onSubmit={handleLogin} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Alamat Email Resmi</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                    <input 
                      type="email" 
                      required
                      placeholder="email@idn.sch.id"
                      className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                    <input 
                      type="password" 
                      required
                      placeholder="••••••••"
                      className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                </div>

                {error && (
                  <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-id-red animate-in slide-in-from-top-2">
                    <ShieldAlert size={14} className="shrink-0 mt-0.5" />
                    <span className="text-[10px] font-black uppercase tracking-tight leading-relaxed">{error}</span>
                  </div>
                )}

                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 bg-id-red text-white text-xs font-black rounded-2xl uppercase tracking-[0.2em] shadow-xl shadow-red-500/20 hover:bg-red-700 transition-all active:scale-[0.98] flex justify-center items-center"
                >
                  {isSubmitting ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : 'Masuk Sekarang'}
                </button>
              </form>

              <div className="mt-8 pt-8 border-t border-slate-50">
                <button onClick={() => { setIsModalOpen(false); setIsRegisterPartnerOpen(true); }} className="w-full text-center text-[10px] font-black text-blue-500 uppercase tracking-widest hover:underline">
                   Daftarkan Perusahaan Partner Baru
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navbar */}
      <nav className="fixed top-0 w-full bg-white/95 backdrop-blur-sm border-b border-slate-100 z-[60]">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="./assets/Logo-Background.png" alt="Logo" className="w-10 h-10 object-contain" />
            <span className="font-bold text-xl tracking-tight text-[#2d3748] uppercase">TALENT HUB</span>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsModalOpen(true)}
              className="px-6 py-2.5 bg-id-red text-white text-[11px] font-black rounded-lg hover:bg-red-700 transition-all shadow-lg uppercase tracking-widest"
            >
              Masuk / Login
            </button>
          </div>
        </div>
      </nav>

      <main className="pt-20">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-white">
          <div className="max-w-7xl mx-auto px-6 md:px-12 py-24 md:py-32 flex flex-col items-start relative z-10">
            <div className="inline-block mb-8">
              <span className="bg-[#fdf2f2] text-[#db1514] text-[10px] md:text-[11px] font-black uppercase tracking-[0.15em] px-4 py-2 rounded-full border border-[#fbdcdc]">
                COLLABORATION PROGRAM
              </span>
            </div>
            <h1 className="text-5xl md:text-7xl font-black text-[#1a202c] leading-[1.05] mb-8 max-w-2xl tracking-tight">
              Partner with us for <br />
              <span className="text-[#db1514]">talent solutions</span>
            </h1>
            <p className="text-lg md:text-xl text-slate-500 font-medium max-w-xl mb-12 leading-relaxed">
              Hubungkan perusahaan Anda dengan Network Engineer siap kerja yang telah teruji secara teknis dan mental di lab ID-Networkers.
            </p>
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <button onClick={() => setIsRegisterPartnerOpen(true)} className="w-full sm:w-auto px-10 py-4 bg-[#db1514] text-white font-black rounded-xl uppercase tracking-widest hover:bg-red-700 transition-all shadow-2xl shadow-red-500/20 active:scale-95">
                Daftarkan Perusahaan
              </button>
              <button onClick={() => setIsModalOpen(true)} className="w-full sm:w-auto px-10 py-4 bg-white text-[#db1514] border-2 border-[#db1514] font-black rounded-xl uppercase tracking-widest hover:bg-[#fff5f5] transition-all active:scale-95">
                Masuk Portal
              </button>
            </div>
          </div>
          <div className="absolute top-0 right-0 w-1/2 h-full bg-[#fbfbfb] -skew-x-12 transform translate-x-24 z-0 hidden lg:block"></div>
        </section>

        {/* Ecosystem Section */}
        <section className="py-24 bg-[#1a202c] text-white">
          <div className="max-w-7xl mx-auto px-6 text-center">
            <h2 className="text-3xl font-black uppercase tracking-tight mb-4">Membangun Ekosistem Bersama</h2>
            <p className="text-slate-400 max-w-2xl mx-auto text-sm leading-relaxed mb-12 italic">
              Kami tidak hanya sekadar portal loker. Kami adalah jembatan antara kurikulum industri, 
              talenta alumni tersertifikasi, dan kebutuhan rekrutmen perusahaan partner yang dinamis.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                { title: "Tervalidasi", desc: "Skill alumni divalidasi melalui sistem kuis dan lab real-time." },
                { title: "Siap Kerja", desc: "Kurikulum yang selaras dengan kebutuhan industri terkini." },
                { title: "Terpercaya", desc: "Sistem Trust Score untuk menjamin kualitas setiap kandidat." }
              ].map((item, i) => (
                <div key={i} className="p-8 bg-white/5 rounded-3xl border border-white/10 hover:border-id-red transition-colors">
                  <h3 className="text-lg font-black uppercase tracking-widest mb-3 text-id-red">{item.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed font-medium">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pain Points Section */}
        <section className="py-24 bg-white">
          <div className="max-w-7xl mx-auto px-6">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-black text-[#1a202c] mb-2 tracking-tight">Cari Engineer IT yang "Klik" Itu Capek?</h2>
              <div className="w-20 h-1.5 bg-[#db1514] mx-auto rounded-full"></div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { icon: <FileText size={24} className="text-id-red" />, title: "CV Mentereng, Realita Bingung", desc: "Interview yang hanya jago teori itu melelahkan bagi tim teknis Anda." },
                { icon: <Users size={24} className="text-id-red" />, title: "Senior Habis Buat \"Babysitting\"", desc: "Tim senior habis waktunya ngajarin hal dasar ke anak baru alih-alih fokus proyek." },
                { icon: <Frown size={24} className="text-id-red" />, title: "\"Drama\" Kandidat", desc: "Kandidat minta gaji selangit tapi nggak punya sertifikasi valid atau mental kuat." },
                { icon: <DollarSign size={24} className="text-id-red" />, title: "Biaya Headhunter", desc: "Jasa eksternal mahal, tapi kualitas tetap gambling. Kami berikan akses langsung." }
              ].map((item, i) => (
                <div key={i} className="bg-white border border-slate-100 rounded-3xl p-8 hover:shadow-xl transition-all group">
                  <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-id-red group-hover:text-white transition-colors">
                    {item.icon}
                  </div>
                  <h3 className="text-lg font-black text-slate-900 mb-3 tracking-tight">{item.title}</h3>
                  <p className="text-sm text-slate-400 font-medium leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Partnership Benefits Section */}
        <section className="py-24 bg-white">
          <div className="max-w-5xl mx-auto px-6">
            <h2 className="text-3xl md:text-4xl font-black text-center text-[#1a202c] mb-16 tracking-tight">Keunggulan ID-Networkers Bagi Partnership</h2>
            
            <div className="space-y-20">
              {/* Item 1 */}
              <div className="flex flex-col md:flex-row gap-8 items-start">
                <div className="w-12 h-12 bg-[#db1514] text-white rounded-full flex items-center justify-center shrink-0 font-black text-xl shadow-lg shadow-red-500/30">1</div>
                <div className="flex-1 space-y-6">
                  <p className="text-lg text-slate-600 font-medium leading-relaxed">Banyak lulusan IT dari institusi lain masih memerlukan <b>training berbulan-bulan</b> sebelum bisa dilepas ke lapangan.</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="p-6 rounded-3xl border border-id-red/20 bg-red-50/20">
                      <span className="text-[10px] font-black uppercase tracking-widest text-id-red block mb-3">Keunggulan Kita</span>
                      <p className="text-sm text-slate-600 font-medium leading-relaxed">Lulusan ID-Networkers dilaith dengan standar lab industri. Mereka tidak asing dengan perangkat asli (bukan sekadar simulator).</p>
                    </div>
                    <div className="p-6 rounded-3xl border border-blue-100 bg-blue-50/20">
                      <span className="text-[10px] font-black uppercase tracking-widest text-blue-600 block mb-3">Nilai Bagi Partner</span>
                      <p className="text-sm text-slate-600 font-medium leading-relaxed">Menghemat waktu dan biaya <b>Onboarding</b> serta <b>Training</b> karyawan baru.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Item 2 */}
              <div className="flex flex-col md:flex-row gap-8 items-start">
                <div className="w-12 h-12 bg-[#db1514] text-white rounded-full flex items-center justify-center shrink-0 font-black text-xl shadow-lg shadow-red-500/30">2</div>
                <div className="flex-1 space-y-6">
                  <p className="text-lg text-slate-600 font-medium leading-relaxed">Kandidat di portal IDN umumnya memegang sertifikasi vendor internasional yang diakui dunia (seperti <b>Cisco, Juniper, Mikrotik, atau AWS</b>).</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="p-6 rounded-3xl border border-id-red/20 bg-red-50/20">
                      <span className="text-[10px] font-black uppercase tracking-widest text-id-red block mb-3">Keunggulan Kita</span>
                      <p className="text-sm text-slate-600 font-medium leading-relaxed">Sertifikasi ini adalah bukti kompetensi objektif yang diakui secara global.</p>
                    </div>
                    <div className="p-6 rounded-3xl border border-blue-100 bg-blue-50/20">
                      <span className="text-[10px] font-black uppercase tracking-widest text-blue-600 block mb-3">Nilai Bagi Partner</span>
                      <p className="text-sm text-slate-600 font-medium leading-relaxed">Perusahaan partner (SI/MSP) seringkali membutuhkan personil bersertifikasi untuk memenangkan tender atau mempertahankan status kemitraan vendor.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Graduate Comparison Table Section */}
        <section className="py-24 bg-white">
          <div className="max-w-4xl mx-auto px-6">
            <h2 className="text-xl md:text-2xl font-black text-slate-900 mb-10 tracking-tight">Perbandingan Lulusan :</h2>
            
            <div className="bg-white border border-slate-100 rounded-[2.5rem] shadow-xl overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-50 bg-slate-50/50">
                    <th className="px-8 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest">Aspek</th>
                    <th className="px-8 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest">Lulusan Umum</th>
                    <th className="px-8 py-6 text-[11px] font-black text-id-red uppercase tracking-widest">Lulusan IDN</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {[
                    { label: "Teknis", general: "Teoretis", idn: "Praktis & Lab-Oriented" },
                    { label: "Sertifikasi", general: "Opsional / Lokal", idn: "Internasional (Standard)" },
                    { label: "Karakter", general: "Bervariasi", idn: "Terbentuk (Adab & Disiplin)" },
                    { label: "Kemampuan Mengajar", general: "Jarang", idn: "Terlatih (Sharing Ilmu)" }
                  ].map((row, i) => (
                    <tr key={i} className="hover:bg-slate-50 transition-colors">
                      <td className="px-8 py-5 text-[11px] font-black text-slate-800 uppercase tracking-tight">{row.label}</td>
                      <td className="px-8 py-5 text-[11px] font-medium text-slate-400 italic">{row.general}</td>
                      <td className="px-8 py-5 text-[11px] font-black text-slate-900">{row.idn}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Quote Section */}
            <div className="mt-16 bg-[#1a202c] rounded-[2.5rem] p-10 md:p-14 text-center shadow-2xl relative overflow-hidden group">
               {/* Background Glow */}
               <div className="absolute top-0 right-0 w-64 h-64 bg-id-red/5 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/2"></div>
               
               <p className="text-white text-base md:text-lg font-medium leading-relaxed italic relative z-10">
                 " Kemitraan dengan IDN bukan sekadar transaksi rekrutmen. Ini adalah investasi pada <br className="hidden md:block" />
                 <span className="text-id-red font-black not-italic tracking-tight">pipeline talenta</span> yang akan menjaga stabilitas dan pertumbuhan infrastruktur teknologi <br className="hidden md:block" />
                 perusahaan Bapak/Ibu dalam jangka panjang "
               </p>
            </div>
          </div>
        </section>

        {/* Partnership Lead Form Section */}
        <section className="py-24 bg-white relative">
          <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            {/* Left Info Column */}
            <div className="space-y-10">
              <div className="space-y-4">
                <h2 className="text-4xl md:text-5xl font-black text-slate-900 leading-tight uppercase tracking-tight">
                  Siap Membangun <br />
                  Tim IT Tangguh?
                </h2>
                <p className="text-lg text-slate-500 font-medium leading-relaxed max-w-lg italic">
                  Gunakan portal kemitraan untuk mendapatkan akses alumni terbaik ID-Networkers. Kami membantu Anda memangkas proses rekrutmen yang berbelit.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-4 p-5 bg-red-50/50 border border-id-red/10 rounded-2xl group hover:border-id-red transition-all">
                  <div className="w-8 h-8 bg-id-red text-white rounded-full flex items-center justify-center shadow-lg shadow-red-500/20 shrink-0">
                    <CheckCircle2 size={18} />
                  </div>
                  <span className="text-sm font-black text-slate-800 uppercase tracking-tight">Akses Langsung Talenta Tersertifikasi</span>
                </div>
                
                <div className="flex items-center gap-4 p-5 bg-slate-50 border border-slate-100 rounded-2xl group hover:border-slate-200 transition-all opacity-80">
                  <div className="w-8 h-8 bg-white border border-slate-200 text-slate-200 rounded-full flex items-center justify-center shrink-0">
                    <CheckCircle2 size={18} />
                  </div>
                  <span className="text-sm font-black text-slate-400 uppercase tracking-tight">Zero Recruitment Fee</span>
                </div>
              </div>
            </div>

            {/* Right Quick Register CTA */}
            <div className="bg-white rounded-[3rem] p-12 shadow-[0_40px_100px_-20px_rgba(0,0,0,0.08)] border border-slate-100 text-center">
              <div className="w-20 h-20 bg-id-red/10 text-id-red rounded-3xl flex items-center justify-center mx-auto mb-8">
                <Building size={40} />
              </div>
              <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tight mb-4">Portal Partner Perusahaan</h3>
              <p className="text-sm text-slate-400 font-medium mb-10 leading-relaxed">
                Segera bergabung menjadi Partner resmi ID-Networkers. <br />
                Posting loker, kurasi talenta, dan kelola pipeline rekrutmen perusahaan Anda.
              </p>
              <button 
                onClick={() => setIsRegisterPartnerOpen(true)}
                className="w-full py-5 bg-id-red text-white text-xs font-black rounded-2xl uppercase tracking-[0.2em] shadow-2xl shadow-red-500/30 hover:bg-red-700 transition-all active:scale-[0.98]"
              >
                Registrasi Perusahaan Sekarang
              </button>
              <button 
                onClick={() => setIsModalOpen(true)}
                className="w-full mt-4 py-5 bg-white border border-slate-100 text-slate-600 text-xs font-black rounded-2xl uppercase tracking-[0.2em] hover:bg-slate-50 transition-all"
              >
                Masuk ke Akun Partner
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="py-12 border-t border-slate-100 bg-white">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <img src="./assets/Logo-Background.png" alt="Logo" className="w-8 h-8 object-contain" />
            <span className="font-bold text-sm tracking-tight text-[#2d3748] uppercase">TALENT HUB</span>
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            © 2024 ID-Networks Talent Portal. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
