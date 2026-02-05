
import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { UserStatus } from '../../types';
import { 
  Zap, 
  ShieldCheck, 
  Lock, 
  User, 
  BookOpen, 
  CheckCircle2, 
  XCircle, 
  ArrowRight, 
  Gift,
  ChevronDown
} from 'lucide-react';

const OnboardingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const token = searchParams.get('token');

  const [isLoading, setIsLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [password, setPassword] = useState('');
  const [batch, setBatch] = useState('');
  const [category, setCategory] = useState('');
  const [program, setProgram] = useState('');
  const [skills, setSkills] = useState('');
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    const validateToken = async () => {
      if (!token) {
        setError('Invitation token tidak ditemukan di URL. Silakan pastikan Anda menyalin link dengan benar.');
        setIsLoading(false);
        return;
      }

      try {
        const { data, error: dbError } = await supabase
          .from('profiles')
          .select('*')
          .eq('invitation_token', token)
          .eq('status', UserStatus.PENDING)
          .single();

        if (dbError || !data) {
          setError('Link ini sudah tidak berlaku, sudah digunakan, atau tidak terdaftar. Hubungi Admin ID-Networks untuk link baru.');
        } else {
          setProfile(data);
        }
      } catch (err) {
        setError('Terjadi kesalahan koneksi saat memvalidasi link.');
      } finally {
        setIsLoading(false);
      }
    };

    validateToken();
  }, [token]);

  const handleOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password || password.length < 8) {
      alert("Password minimal 8 karakter!");
      return;
    }
    
    if (!category) {
      alert("Pilih kategori spesialisasi Anda!");
      return;
    }
    
    setIsLoading(true);

    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        status: UserStatus.ACTIVE,
        batch: batch,
        category: category,
        training_program: program,
        skills: skills.split(',').map(s => s.trim()).filter(s => s !== ''),
        invitation_token: null,
        points: 1000 
      })
      .eq('id', profile.id);

    if (updateError) {
      setError('Gagal memproses aktivasi: ' + updateError.message);
      setIsLoading(false);
    } else {
      setStep(3); 
      setTimeout(() => navigate('/'), 5000);
    }
  };

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-4 border-id-red border-t-transparent rounded-full animate-spin"></div>
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Memvalidasi Link Undangan...</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="bg-white p-10 rounded-[2.5rem] shadow-2xl max-w-md w-full text-center animate-in zoom-in-95">
        <XCircle size={64} className="text-id-red mx-auto mb-6" />
        <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-4">Akses Gagal</h2>
        <p className="text-xs font-medium text-slate-400 mb-8 leading-relaxed">{error}</p>
        <button onClick={() => navigate('/')} className="w-full py-4 bg-slate-900 text-white text-[10px] font-black rounded-xl uppercase tracking-widest">Ke Beranda</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 py-20 px-6">
      <div className="max-w-xl mx-auto">
        <div className="bg-white rounded-[3rem] shadow-2xl overflow-hidden relative animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="absolute top-0 right-0 w-32 h-32 bg-id-red/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
          
          <div className="p-10 md:p-14">
            <div className="flex items-center gap-3 mb-10">
              <img src="./assets/Logo-Background.png" alt="Logo" className="w-10 h-10 object-contain" />
              <span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.3em]">Official Onboarding</span>
            </div>

            {step === 1 ? (
              <div className="animate-in fade-in slide-in-from-bottom-2">
                <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight mb-2">Halo, {profile.name}!</h2>
                <p className="text-xs font-medium text-slate-400 mb-8 leading-relaxed">Admin ID-Networks telah mendaftarkan akun Anda. Silakan amankan akses Anda dengan mengatur password baru.</p>
                
                <div className="space-y-6">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Email Anda</label>
                    <div className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold text-slate-400">
                      {profile.email}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Password Portal Baru</label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                      <input 
                        type="password"
                        placeholder="Minimal 8 karakter"
                        className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:border-id-red text-xs font-bold transition-all"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </div>
                  </div>
                  <button 
                    onClick={() => password.length >= 8 ? setStep(2) : alert("Password minimal 8 karakter")}
                    className="w-full py-4 bg-id-red text-white text-[10px] font-black rounded-2xl uppercase tracking-widest shadow-xl shadow-red-500/20 flex justify-center items-center gap-2 group"
                  >
                    Lanjutkan <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>
            ) : step === 2 ? (
              <form onSubmit={handleOnboarding} className="animate-in fade-in slide-in-from-bottom-2 space-y-6">
                <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight mb-2">Detail Alumni</h2>
                <p className="text-xs font-medium text-slate-400 mb-8 leading-relaxed">Informasi ini membantu Partner memvalidasi riwayat training Anda di ekosistem ID-Networks.</p>
                
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Kategori Spesialisasi</label>
                  <div className="relative">
                    <select 
                      required 
                      className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold appearance-none cursor-pointer focus:outline-none focus:border-id-red transition-all"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      <option value="" disabled>Pilih Kategori...</option>
                      <option value="Jaringan">Infrastruktur & Jaringan (Networking)</option>
                      <option value="Developer">Software Development</option>
                      <option value="Security">Cyber Security</option>
                      <option value="SysAdmin">System Administration</option>
                      <option value="Cloud">Cloud Computing</option>
                      <option value="Data">Data Science & AI</option>
                    </select>
                    <ChevronDown size={16} className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Batch</label>
                    <input required placeholder="Cth: Batch 16" className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold focus:outline-none focus:border-id-red transition-all" value={batch} onChange={(e) => setBatch(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Program Training</label>
                    <input required placeholder="Cth: MTCNA / CCNA" className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold focus:outline-none focus:border-id-red transition-all" value={program} onChange={(e) => setProgram(e.target.value)} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Keahlian (Pisahkan dengan koma)</label>
                  <input required placeholder="Cisco, Mikrotik, Python, OSPF..." className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold focus:outline-none focus:border-id-red transition-all" value={skills} onChange={(e) => setSkills(e.target.value)} />
                </div>

                <div className="flex gap-4 pt-4">
                  <button type="button" onClick={() => setStep(1)} className="flex-1 py-4 bg-slate-50 text-slate-400 text-[10px] font-black rounded-2xl uppercase tracking-widest hover:bg-slate-100 transition-all">Kembali</button>
                  <button type="submit" className="flex-[2] py-4 bg-slate-900 text-white text-[10px] font-black rounded-2xl uppercase tracking-widest shadow-xl hover:bg-slate-800 transition-all">Aktivasi Akun Saya</button>
                </div>
              </form>
            ) : (
              <div className="text-center animate-in zoom-in-95">
                <div className="w-20 h-20 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-emerald-500/20">
                  <CheckCircle2 size={40} />
                </div>
                <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight mb-2">Aktivasi Sukses!</h2>
                
                <div className="my-6 p-6 bg-amber-50 border border-amber-100 rounded-3xl inline-flex flex-col items-center gap-2">
                   <div className="flex items-center gap-2 text-id-red animate-bounce">
                     <Gift size={20} />
                     <span className="text-[11px] font-black uppercase tracking-widest">Welcome Bonus</span>
                   </div>
                   <div className="flex items-center gap-2">
                     <Zap size={18} className="text-id-red fill-id-red" />
                     <span className="text-2xl font-black text-slate-900">+1,000 XP</span>
                   </div>
                   <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tight">Kredit awal ditambahkan ke akun Anda</p>
                </div>

                <p className="text-xs font-medium text-slate-400 leading-relaxed max-w-xs mx-auto">Selamat, akun Anda telah aktif dengan modal awal 1.000 XP. Anda sekarang dapat login menggunakan password yang baru saja dibuat.</p>
                
                <div className="mt-8">
                  <button onClick={() => navigate('/')} className="px-10 py-4 bg-slate-900 text-white text-[10px] font-black rounded-xl uppercase tracking-widest shadow-xl shadow-slate-900/20">Login Sekarang</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OnboardingPage;
