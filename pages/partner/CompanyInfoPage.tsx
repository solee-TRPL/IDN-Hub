
import React, { useState, useEffect, useRef } from 'react';
import { 
  Building, 
  Globe, 
  Linkedin, 
  Instagram, 
  MapPin, 
  Users, 
  ShieldCheck, 
  Save, 
  Image as ImageIcon,
  FileText,
  Briefcase,
  History,
  CheckCircle2,
  Plus,
  Trash2,
  X,
  AlertCircle,
  Coins,
  Camera,
  Loader2
} from 'lucide-react';
import { User } from '../../types';
import { supabase } from '../../lib/supabase';

const COMPANY_STORAGE_KEY = 'idn_partner_profile';

const CompanyInfoPage: React.FC<{ user: User, onUpdate: (updatedUser: User) => void }> = ({ user, onUpdate }) => {
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  
  const [profile, setProfile] = useState({
    companyName: user.name,
    logo: user.avatarUrl || '',
    industry: 'Technology & IT Services',
    companySize: '51-200 Karyawan',
    capitalType: 'Swasta Nasional',
    website: 'https://cisco.com',
    location: 'Jakarta Selatan, Indonesia',
    linkedin: 'linkedin.com/company/id-networks',
    instagram: 'instagram.com/id_networks',
    about: user.bio || 'ID-Networkers adalah mitra resmi pelatihan dan solusi teknologi bersertifikasi internasional.',
    culture: 'Kami menjunjung tinggi integritas, kolaborasi, and adab.',
    gallery: [] as string[]
  });

  // Load initial data from User props (DB) or LocalStorage backup
  useEffect(() => {
    // Priority: User Props (DB) -> LocalStorage
    const saved = localStorage.getItem(COMPANY_STORAGE_KEY);
    const parsedSaved = saved ? JSON.parse(saved) : {};

    // Cek apakah data user memiliki gallery (dari DB)
    const dbGallery = (user as any).gallery || [];
    
    // Parse bio untuk mendapatkan data tambahan jika ada
    let bioParts = { industry: '', capital: '', size: '', desc: '' };
    if (user.bio && user.bio.includes('|')) {
        const parts = user.bio.split('|');
        if (parts.length >= 4) {
            bioParts = {
                industry: parts[0].trim(),
                capital: parts[1].trim(),
                size: parts[2].trim(),
                desc: parts.slice(3).join('|').trim()
            };
        }
    }

    setProfile(prev => ({
      ...prev,
      companyName: user.name,
      logo: user.avatarUrl || parsedSaved.logo || '',
      industry: bioParts.industry || parsedSaved.industry || prev.industry,
      capitalType: bioParts.capital || parsedSaved.capitalType || prev.capitalType,
      companySize: bioParts.size || parsedSaved.companySize || prev.companySize,
      about: bioParts.desc || user.bio || parsedSaved.about || prev.about,
      location: user.location || parsedSaved.location || prev.location,
      linkedin: user.linkedin || parsedSaved.linkedin || prev.linkedin,
      website: user.portfolio || parsedSaved.website || prev.website,
      gallery: dbGallery.length > 0 ? dbGallery : (parsedSaved.gallery || [])
    }));
  }, [user]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setProfile(prev => ({ ...prev, [name]: value }));
  };

  const handleLogoClick = () => {
    fileInputRef.current?.click();
  };

  // Helper untuk Upload ke Supabase
  const uploadToStorage = async (file: File, folder: string): Promise<string | null> => {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
      const filePath = `${folder}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('company_assets')
        .upload(filePath, file);

      if (uploadError) {
        if (uploadError.message.includes('Bucket not found')) {
           throw new Error("Bucket Storage 'company_assets' belum dibuat oleh Admin. Silakan jalankan script SQL di Supabase.");
        }
        throw uploadError;
      }

      const { data } = supabase.storage
        .from('company_assets')
        .getPublicUrl(filePath);

      return data.publicUrl;
    } catch (err: any) {
      console.error('Upload failed:', err);
      setError('Gagal upload gambar: ' + err.message);
      return null;
    }
  };

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("Ukuran file terlalu besar (Max 2MB)");
        return;
      }
      
      setIsUploading(true);
      setError('');
      const publicUrl = await uploadToStorage(file, 'logos');
      setIsUploading(false);

      if (publicUrl) {
        setProfile(prev => ({ ...prev, logo: publicUrl }));
      }
    }
  };

  const handleAddGalleryImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("Ukuran file terlalu besar (Max 2MB)");
        return;
      }
      
      setIsUploading(true);
      setError('');
      const publicUrl = await uploadToStorage(file, 'gallery');
      setIsUploading(false);

      if (publicUrl) {
        setProfile(prev => ({
          ...prev,
          gallery: [...prev.gallery, publicUrl]
        }));
      }
    }
  };

  const removeGalleryImage = (index: number) => {
    setProfile(prev => ({
      ...prev,
      gallery: prev.gallery.filter((_, i) => i !== index)
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError('');
    
    // 1. Sync ke Supabase Profiles Table
    // Format Bio: Industry | CapitalType | Size | About
    const bioString = `${profile.industry} | ${profile.capitalType} | ${profile.companySize} | ${profile.about}`;
    
    const { error: dbError } = await supabase
      .from('profiles')
      .update({
        name: profile.companyName,
        bio: bioString,
        avatar_url: profile.logo, // Simpan URL Logo
        gallery: profile.gallery, // Simpan Array URL Galeri
        location: profile.location,
        linkedin: profile.linkedin,
        portfolio: profile.website // Use portfolio col for website
      })
      .eq('id', user.id);

    if (dbError) {
      setError('Gagal sinkronisasi cloud: ' + dbError.message);
      setIsSaving(false);
      return;
    }

    // 2. Update state global segera (untuk header profil di kanan atas)
    const updatedUser = {
      ...user,
      name: profile.companyName,
      avatarUrl: profile.logo,
      bio: bioString,
      location: profile.location,
      linkedin: profile.linkedin,
      portfolio: profile.website,
      // @ts-ignore - Adding gallery to user type dynamically if needed in App state
      gallery: profile.gallery
    };
    
    // Simpan detail lengkap ke Local Storage (Backup)
    localStorage.setItem(COMPANY_STORAGE_KEY, JSON.stringify(profile));
    window.dispatchEvent(new Event('storage'));
    
    // Panggil onUpdate untuk memperbarui state di App.tsx
    onUpdate(updatedUser);
    
    setIsSaving(false);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-slate-900 tracking-tight leading-none uppercase">Profil Perusahaan</h1>
          <p className="text-sm font-medium text-slate-400 italic">Informasi ini akan ditampilkan pada setiap lowongan yang Anda posting.</p>
        </div>
        
        {showSuccess && (
          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-lg animate-in slide-in-from-right-4 duration-300">
            <CheckCircle2 size={16} />
            <span className="text-[10px] font-black uppercase tracking-widest">Tersimpan di Sistem</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Kolom Kiri: Logo & Preview */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-[2rem] border border-slate-100 p-8 shadow-sm flex flex-col items-center text-center sticky top-8">
            <div className="relative group mb-6">
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleLogoChange} 
                accept="image/*" 
                className="hidden" 
              />
              <div 
                onClick={!isUploading ? handleLogoClick : undefined}
                className="w-32 h-32 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 flex items-center justify-center text-slate-300 group-hover:border-id-red transition-all cursor-pointer overflow-hidden relative"
              >
                {isUploading ? (
                  <Loader2 size={24} className="animate-spin text-id-red" />
                ) : profile.logo ? (
                  <img src={profile.logo} alt="Logo Perusahaan" className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon size={32} />
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                  <Camera size={24} className="text-white" />
                </div>
              </div>
              <button 
                type="button" 
                onClick={handleLogoClick}
                disabled={isUploading}
                className="absolute -bottom-2 -right-2 w-10 h-10 bg-id-red text-white rounded-xl flex items-center justify-center shadow-lg hover:scale-105 transition-transform disabled:opacity-50"
              >
                <ImageIcon size={18} />
              </button>
            </div>
            
            <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight mb-1">{profile.companyName}</h3>
            <div className="flex items-center gap-2 text-emerald-500 mb-6">
              <ShieldCheck size={14} />
              <span className="text-[9px] font-black uppercase tracking-[0.2em]">Verified Partner</span>
            </div>

            <div className="w-full pt-6 border-t border-slate-50 text-left space-y-2">
               <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Kelengkapan Profil</p>
               <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                 <div className="h-full bg-emerald-500 w-[85%]"></div>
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

        {/* Kolom Kanan: Form Data */}
        <div className="lg:col-span-8 space-y-8">
          <div className="bg-white rounded-[2rem] border border-slate-100 p-10 shadow-sm space-y-10">
            
            {/* Section 1: Informasi Dasar */}
            <section className="space-y-6">
              <div className="flex items-center gap-3 border-b border-slate-50 pb-4">
                <Building size={18} className="text-id-red" />
                <h4 className="text-xs font-black uppercase tracking-[0.2em] text-slate-900">Informasi Dasar</h4>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Nama Perusahaan</label>
                  <input name="companyName" value={profile.companyName} onChange={handleInputChange} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Industri</label>
                  <input name="industry" value={profile.industry} onChange={handleInputChange} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Kepemilikan Modal</label>
                  <select name="capitalType" value={profile.capitalType} onChange={handleInputChange} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all appearance-none">
                    <option>Swasta Nasional</option>
                    <option>BUMN (Negara)</option>
                    <option>BUMD (Daerah)</option>
                    <option>PMA (Asing / Multinasional)</option>
                    <option>Yayasan / NPO</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Ukuran Perusahaan</label>
                  <select name="companySize" value={profile.companySize} onChange={handleInputChange} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all appearance-none">
                    <option>1-10 Karyawan</option>
                    <option>11-50 Karyawan</option>
                    <option>51-200 Karyawan</option>
                    <option>201-500 Karyawan</option>
                    <option>500+ Karyawan</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Kantor Pusat</label>
                  <input name="location" value={profile.location} onChange={handleInputChange} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" />
                </div>
              </div>
            </section>

            {/* Section 2: Deskripsi & Kultur */}
            <section className="space-y-6">
              <div className="flex items-center gap-3 border-b border-slate-50 pb-4">
                <FileText size={18} className="text-blue-500" />
                <h4 className="text-xs font-black uppercase tracking-[0.2em] text-slate-900">Tentang & Kultur</h4>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Deskripsi Singkat (About Us)</label>
                  <textarea name="about" value={profile.about} onChange={handleInputChange} rows={4} className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all resize-none" placeholder="Jelaskan sejarah singkat dan fokus bisnis perusahaan..."></textarea>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Kultur Perusahaan</label>
                  <textarea name="culture" value={profile.culture} onChange={handleInputChange} rows={3} className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all resize-none" placeholder="Nilai-nilai utama, lingkungan kerja, dan benefit..."></textarea>
                </div>
              </div>
            </section>

            {/* Section 3: Kontak & Media Sosial */}
            <section className="space-y-6">
              <div className="flex items-center gap-3 border-b border-slate-50 pb-4">
                <Globe size={18} className="text-emerald-500" />
                <h4 className="text-xs font-black uppercase tracking-[0.2em] text-slate-900">Hubungi Kami</h4>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Website Resmi</label>
                  <div className="relative">
                    <Globe size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                    <input name="website" value={profile.website} onChange={handleInputChange} className="w-full pl-12 pr-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" placeholder="https://..." />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">LinkedIn Company</label>
                  <div className="relative">
                    <Linkedin size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                    <input name="linkedin" value={profile.linkedin} onChange={handleInputChange} className="w-full pl-12 pr-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" placeholder="linkedin.com/company/..." />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Instagram</label>
                  <div className="relative">
                    <Instagram size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                    <input name="instagram" value={profile.instagram} onChange={handleInputChange} className="w-full pl-12 pr-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" placeholder="@username" />
                  </div>
                </div>
              </div>
            </section>

            {/* Section 4: Galeri Foto */}
            <section className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-50 pb-4">
                <div className="flex items-center gap-3">
                  <ImageIcon size={18} className="text-purple-500" />
                  <h4 className="text-xs font-black uppercase tracking-[0.2em] text-slate-900">Galeri Foto</h4>
                </div>
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{profile.gallery.length} Foto</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {profile.gallery.map((img, idx) => (
                  <div key={idx} className="aspect-square rounded-xl overflow-hidden relative group border border-slate-100 shadow-sm">
                    <img src={img} alt={`Gallery ${idx}`} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <button 
                        type="button" 
                        onClick={() => removeGalleryImage(idx)}
                        className="bg-red-500 text-white p-2 rounded-full hover:bg-red-600 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
                
                {/* Tombol Upload */}
                <input 
                  type="file" 
                  ref={galleryInputRef} 
                  onChange={handleAddGalleryImage} 
                  accept="image/*" 
                  className="hidden" 
                />
                <button 
                  type="button"
                  onClick={() => !isUploading && galleryInputRef.current?.click()}
                  disabled={isUploading}
                  className="aspect-square rounded-xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center gap-2 text-slate-300 hover:border-id-red hover:text-id-red transition-all bg-slate-50 hover:bg-red-50"
                >
                  {isUploading ? <Loader2 size={24} className="animate-spin" /> : <Plus size={24} />}
                  <span className="text-[8px] font-black uppercase tracking-widest">Tambah</span>
                </button>
              </div>
            </section>

            <div className="pt-6 border-t border-slate-50">
              <button 
                type="submit" 
                disabled={isSaving || isUploading}
                className="w-full flex items-center justify-center gap-3 px-12 py-4 bg-id-red text-white text-[10px] font-black rounded-xl uppercase tracking-[0.2em] shadow-xl shadow-red-500/20 hover:bg-red-700 transition-all active:scale-95 disabled:opacity-50"
              >
                {isSaving ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Save size={16} />
                    Simpan Profil Lengkap
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CompanyInfoPage;
