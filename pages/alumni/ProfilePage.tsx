
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, BadgeTier, Certificate } from '../../types';
import { supabase } from '../../lib/supabase';
import { 
  User as UserIcon, 
  Mail, 
  Linkedin, 
  Globe, 
  Save, 
  Award, 
  ShieldCheck, 
  Zap, 
  Plus, 
  X, 
  CheckCircle2,
  Camera,
  AlertCircle,
  Loader2,
  ExternalLink,
  Trash2,
  Calendar,
  Image as ImageIcon,
  Eye,
  MapPin,
  Link as LinkIcon,
  ChevronLeft
} from 'lucide-react';

const PROFILE_STORAGE_KEY = 'idn_alumni_profile_data';

const ProfilePage: React.FC<{ user: User, onUpdate: (updatedUser: User) => void }> = ({ user, onUpdate }) => {
  const navigate = useNavigate();
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const certImageInputRef = useRef<HTMLInputElement>(null);
  
  // State Sertifikat
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [viewCertImage, setViewCertImage] = useState<string | null>(null);
  const [certificates, setCertificates] = useState<Certificate[]>(user.certificates || []);
  const [newCert, setNewCert] = useState({
    name: '',
    issuer: '',
    issueDate: '',
    credentialUrl: '',
    imageUrl: ''
  });
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const [formData, setFormData] = useState({
    name: user.name,
    role: user.trainingProgram || 'Network Engineer', 
    bio: user.bio || '',
    skills: user.skills.join(', '),
    linkedin: user.linkedin || '',
    portfolio: user.portfolio || '',
    location: user.location || '',
    avatarUrl: user.avatarUrl || ''
  });

  // Effect untuk sinkronisasi state jika props user berubah (misal dari fetch ulang di App.tsx)
  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      name: user.name,
      role: user.trainingProgram || 'Network Engineer',
      bio: user.bio || '',
      skills: user.skills.join(', '),
      linkedin: user.linkedin || '',
      portfolio: user.portfolio || '',
      location: user.location || '',
      avatarUrl: user.avatarUrl || ''
    }));
    
    if (user.certificates) {
      setCertificates(user.certificates);
    }
  }, [user]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCameraClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) {
        alert("Ukuran foto terlalu besar (Maks 1MB)");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setFormData(prev => ({ ...prev, avatarUrl: base64String }));
      };
      reader.readAsDataURL(file);
    }
  };

  // FUNGSI UPLOAD GAMBAR SERTIFIKAT KE SUPABASE STORAGE
  const handleCertImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert("Ukuran file sertifikat terlalu besar (Maks 2MB)");
      return;
    }

    setIsUploadingImage(true);
    
    try {
      // 1. Buat nama file unik
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-${Math.random().toString(36).substring(2, 10)}.${fileExt}`;
      const filePath = `${fileName}`;

      // 2. Upload ke bucket 'certificates'
      const { error: uploadError } = await supabase.storage
        .from('certificates')
        .upload(filePath, file);

      if (uploadError) {
        throw uploadError;
      }

      // 3. Dapatkan Public URL
      const { data } = supabase.storage
        .from('certificates')
        .getPublicUrl(filePath);

      // 4. Simpan URL ke state
      setNewCert(prev => ({ ...prev, imageUrl: data.publicUrl }));
      
    } catch (err: any) {
      console.error('Error uploading image:', err);
      alert('Gagal mengupload gambar: ' + err.message);
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError('');
    
    const skillsArray = formData.skills.split(',').map(s => s.trim()).filter(s => s !== '');
    
    // Simpan seluruh data profil termasuk array sertifikat yang berisi URL gambar
    const { error: dbError } = await supabase
      .from('profiles')
      .update({
        name: formData.name,
        bio: formData.bio,
        skills: skillsArray,
        avatar_url: formData.avatarUrl,
        certificates: certificates, // Ini sekarang berisi object dengan URL Supabase Storage
        linkedin: formData.linkedin,
        portfolio: formData.portfolio,
        location: formData.location,
        training_program: formData.role
      })
      .eq('id', user.id);

    if (dbError) {
      setError('Gagal memperbarui database: ' + dbError.message);
      setIsSaving(false);
      return;
    }

    const updatedUser = {
      ...user,
      name: formData.name,
      bio: formData.bio,
      skills: skillsArray,
      avatarUrl: formData.avatarUrl,
      certificates: certificates,
      linkedin: formData.linkedin,
      portfolio: formData.portfolio,
      location: formData.location,
      trainingProgram: formData.role
    };
    
    localStorage.setItem(`${PROFILE_STORAGE_KEY}_${user.id}`, JSON.stringify(formData));
    
    onUpdate(updatedUser);
    setIsSaving(false);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  const handleAddCertificate = (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploadingImage) return; // Mencegah submit saat upload

    const cert: Certificate = {
      id: Math.random().toString(36).substring(2, 9),
      ...newCert
    };
    const updatedCerts = [...certificates, cert];
    setCertificates(updatedCerts);
    setNewCert({ name: '', issuer: '', issueDate: '', credentialUrl: '', imageUrl: '' });
    setIsCertModalOpen(false);
  };

  const removeCertificate = (id: string) => {
    setCertificates(prev => prev.filter(c => c.id !== id));
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-slate-400 hover:text-slate-900 transition-colors mb-8 group w-fit"
      >
        <ChevronLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
        <span className="text-xs font-black uppercase tracking-widest">Kembali</span>
      </button>

      {/* Modal Preview Gambar Sertifikat */}
      {viewCertImage && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-md" onClick={() => setViewCertImage(null)}></div>
          <div className="relative max-w-4xl w-full animate-in zoom-in-95 duration-300">
            <button onClick={() => setViewCertImage(null)} className="absolute -top-12 right-0 text-white hover:text-id-red transition-colors flex items-center gap-2 uppercase font-black text-[10px] tracking-widest">
              <X size={24} /> Tutup
            </button>
            <img src={viewCertImage} alt="Certificate Preview" className="w-full h-auto rounded-xl shadow-2xl border-4 border-white/10" />
          </div>
        </div>
      )}

      {/* Modal Tambah Sertifikat */}
      {isCertModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => !isUploadingImage && setIsCertModalOpen(false)}></div>
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg overflow-hidden relative z-10 animate-in zoom-in-95 duration-200">
            <div className="p-8 md:p-10 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-id-red text-white rounded-xl flex items-center justify-center">
                    <Award size={24} />
                  </div>
                  <span className="font-black text-lg tracking-tight text-slate-900 uppercase">Tambah Sertifikasi</span>
                </div>
                <button onClick={() => !isUploadingImage && setIsCertModalOpen(false)} className="p-2 text-slate-300 hover:text-slate-900 transition-colors">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleAddCertificate} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Nama Sertifikasi</label>
                  <input required placeholder="Contoh: Cisco Certified Network Associate" className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" value={newCert.name} onChange={e => setNewCert({...newCert, name: e.target.value})} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Instansi Penerbit</label>
                  <input required placeholder="Contoh: Cisco Systems / ID-Networkers" className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" value={newCert.issuer} onChange={e => setNewCert({...newCert, issuer: e.target.value})} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Tanggal Terbit</label>
                    <input type="date" required className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" value={newCert.issueDate} onChange={e => setNewCert({...newCert, issueDate: e.target.value})} />
                  </div>
                </div>
                
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Unggah Bukti Sertifikat (Gambar)</label>
                  <input type="file" ref={certImageInputRef} className="hidden" accept="image/*" onChange={handleCertImageChange} />
                  <div 
                    onClick={() => !isUploadingImage && certImageInputRef.current?.click()}
                    className={`w-full h-32 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-id-red transition-all group overflow-hidden ${isUploadingImage ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {isUploadingImage ? (
                      <div className="flex flex-col items-center gap-2 text-id-red">
                        <Loader2 size={24} className="animate-spin" />
                        <span className="text-[9px] font-black uppercase tracking-widest">Mengunggah ke Cloud...</span>
                      </div>
                    ) : newCert.imageUrl ? (
                      <div className="relative w-full h-full group">
                        <img src={newCert.imageUrl} alt="Cert Preview" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <span className="text-white text-[9px] font-black uppercase tracking-widest">Ganti Gambar</span>
                        </div>
                      </div>
                    ) : (
                      <>
                        <ImageIcon size={24} className="text-slate-300 group-hover:text-id-red" />
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Klik untuk Upload</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Link Kredensial (Opsional)</label>
                  <input placeholder="https://credly.com/..." className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" value={newCert.credentialUrl} onChange={e => setNewCert({...newCert, credentialUrl: e.target.value})} />
                </div>
                <button 
                  type="submit" 
                  disabled={isUploadingImage}
                  className="w-full py-4 bg-slate-900 text-white text-[10px] font-black rounded-xl uppercase tracking-widest shadow-xl shadow-slate-900/10 hover:bg-slate-800 transition-all disabled:opacity-50"
                >
                  {isUploadingImage ? 'Tunggu Upload...' : 'Simpan ke Daftar'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-slate-900 tracking-tight leading-none uppercase">Profil Saya</h1>
          <p className="text-sm font-medium text-slate-400 italic">Kelola representasi profesional Anda untuk para Hiring Partners.</p>
        </div>
        
        {showSuccess && (
          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-lg animate-in slide-in-from-right-4 duration-300">
            <CheckCircle2 size={16} />
            <span className="text-[10px] font-black uppercase tracking-widest">Profil Diperbarui di Cloud</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Kiri */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-[2rem] border border-slate-100 p-8 shadow-sm flex flex-col items-center text-center relative overflow-hidden">
            <div className="absolute top-4 right-4 bg-emerald-50 text-emerald-600 px-2 py-1 rounded text-[8px] font-black uppercase tracking-widest flex items-center gap-1 border border-emerald-100">
              <ShieldCheck size={10} /> Public
            </div>

            <div className="relative group mb-6">
              <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
              <div 
                className="w-32 h-32 bg-slate-100 rounded-[2.5rem] border-2 border-slate-50 flex items-center justify-center text-slate-300 font-black text-3xl italic shadow-inner overflow-hidden cursor-pointer"
                onClick={handleCameraClick}
              >
                {formData.avatarUrl ? (
                  <img src={formData.avatarUrl} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  formData.name.substring(0, 2).toUpperCase()
                )}
              </div>
              <button 
                type="button" 
                onClick={handleCameraClick}
                className="absolute -bottom-2 -right-2 w-10 h-10 bg-id-red text-white rounded-xl flex items-center justify-center shadow-lg hover:scale-105 transition-transform active:scale-95"
              >
                <Camera size={18} />
              </button>
            </div>
            
            <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-1">{formData.name}</h3>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-6">{formData.role}</span>

            <div className="w-full space-y-3 pt-6 border-t border-slate-50">
              <div className="flex justify-between items-center text-left">
                <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Status Tier</span>
                <span className="text-[10px] font-black text-id-red uppercase">{user.badge}</span>
              </div>
              <div className="flex justify-between items-center text-left">
                <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Trust Score</span>
                <span className="text-[10px] font-black text-emerald-500 uppercase">{user.trustScore}% Verified</span>
              </div>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-100 p-4 rounded-2xl flex items-start gap-3">
              <AlertCircle className="text-id-red shrink-0" size={16} />
              <p className="text-[10px] font-black text-id-red uppercase tracking-tight leading-relaxed">{error}</p>
            </div>
          )}
        </div>

        {/* Form Utama */}
        <div className="lg:col-span-8 space-y-8">
          <form onSubmit={handleSave} className="bg-white rounded-[2rem] border border-slate-100 p-8 md:p-10 shadow-sm space-y-10">
            {/* Biodata Section */}
            <section className="space-y-6">
              <div className="flex items-center gap-3 border-b border-slate-50 pb-4">
                <UserIcon size={18} className="text-id-red" />
                <h4 className="text-xs font-black uppercase tracking-[0.2em] text-slate-900">Biodata Diri</h4>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Nama Lengkap</label>
                  <input name="name" value={formData.name} onChange={handleInputChange} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Spesialisasi (Role)</label>
                  <input name="role" value={formData.role} onChange={handleInputChange} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Top Skills (Gunakan Koma)</label>
                  <input name="skills" value={formData.skills} onChange={handleInputChange} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" placeholder="CCNA, BGP, Python..." />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Lokasi / Domisili</label>
                  <div className="relative">
                    <MapPin size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                    <input name="location" value={formData.location} onChange={handleInputChange} className="w-full pl-12 pr-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" placeholder="Jakarta, Indonesia" />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Deskripsi Diri (About Me)</label>
                <textarea name="bio" value={formData.bio} onChange={handleInputChange} rows={3} className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all resize-none"></textarea>
              </div>
            </section>

            {/* Kontak & Social Media Section */}
            <section className="space-y-6">
              <div className="flex items-center gap-3 border-b border-slate-50 pb-4">
                <Globe size={18} className="text-blue-500" />
                <h4 className="text-xs font-black uppercase tracking-[0.2em] text-slate-900">Kontak & Portfolio</h4>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">LinkedIn URL</label>
                  <div className="relative">
                    <Linkedin size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                    <input name="linkedin" value={formData.linkedin} onChange={handleInputChange} className="w-full pl-12 pr-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" placeholder="linkedin.com/in/username" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Portfolio / Website URL</label>
                  <div className="relative">
                    <LinkIcon size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                    <input name="portfolio" value={formData.portfolio} onChange={handleInputChange} className="w-full pl-12 pr-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" placeholder="github.com/username atau website pribadi" />
                  </div>
                </div>
              </div>
            </section>

            {/* Certificates Section */}
            <section className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-50 pb-4">
                <div className="flex items-center gap-3">
                  <Award size={18} className="text-amber-500" />
                  <h4 className="text-xs font-black uppercase tracking-[0.2em] text-slate-900">Sertifikasi & Lisensi</h4>
                </div>
                <button 
                  type="button"
                  onClick={() => setIsCertModalOpen(true)}
                  className="flex items-center gap-1.5 text-[9px] font-black bg-slate-900 text-white px-3 py-1.5 rounded-lg uppercase tracking-widest hover:bg-id-red transition-all shadow-lg shadow-slate-900/10"
                >
                  <Plus size={12} strokeWidth={3} /> Tambah Baru
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {certificates.length > 0 ? certificates.map((cert) => (
                  <div key={cert.id} className="p-5 bg-slate-50/50 border border-slate-100 rounded-2xl group hover:border-id-red/20 transition-all flex justify-between items-start">
                    <div className="flex gap-4">
                      <div className="w-10 h-10 bg-white border border-slate-100 rounded-xl flex items-center justify-center shrink-0 shadow-sm text-amber-500 overflow-hidden">
                        {cert.imageUrl ? (
                          <img src={cert.imageUrl} alt="Thumbnail" className="w-full h-full object-cover rounded-lg" />
                        ) : (
                          <Award size={20} />
                        )}
                      </div>
                      <div className="flex flex-col gap-1">
                        <h5 className="text-[11px] font-black text-slate-900 uppercase tracking-tight leading-tight">{cert.name}</h5>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{cert.issuer}</p>
                        <div className="flex items-center gap-3 mt-1">
                           <span className="flex items-center gap-1 text-[8px] font-medium text-slate-400 uppercase tracking-widest">
                             <Calendar size={10} /> {new Date(cert.issueDate).toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })}
                           </span>
                           <div className="flex items-center gap-2">
                             {cert.imageUrl && (
                               <button 
                                 type="button"
                                 onClick={() => setViewCertImage(cert.imageUrl || null)}
                                 className="flex items-center gap-1 text-[8px] font-black text-emerald-600 uppercase tracking-widest hover:underline"
                               >
                                 Lihat <Eye size={8} />
                               </button>
                             )}
                             {cert.credentialUrl && (
                               <a href={cert.credentialUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[8px] font-black text-blue-500 uppercase tracking-widest hover:underline">
                                 Validasi <ExternalLink size={8} />
                               </a>
                             )}
                           </div>
                        </div>
                      </div>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => removeCertificate(cert.id)} 
                      className="text-slate-300 hover:text-id-red transition-colors p-1"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )) : (
                  <div className="col-span-full py-10 text-center border-2 border-dashed border-slate-100 rounded-2xl bg-slate-50/50">
                    <Award size={32} className="mx-auto mb-2 text-slate-300" />
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Belum ada sertifikat ditambahkan</p>
                  </div>
                )}
              </div>
            </section>

            <div className="pt-6 border-t border-slate-50 flex justify-end">
              <button 
                type="submit" 
                disabled={isSaving}
                className="px-10 py-4 bg-id-red text-white text-[10px] font-black rounded-xl uppercase tracking-[0.2em] hover:bg-red-700 transition-all shadow-xl shadow-red-500/20 active:scale-95 disabled:opacity-50 flex items-center gap-2"
              >
                {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                Simpan Profil
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
