
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { 
  Briefcase, 
  Search, 
  ShieldCheck, 
  Zap, 
  Trash2, 
  Edit3, 
  Filter, 
  MoreVertical,
  CheckCircle2,
  XCircle,
  Eye,
  AlertCircle,
  Loader2,
  Building,
  MapPin,
  Clock,
  TrendingUp,
  Star,
  Users,
  X,
  Save,
  DollarSign,
  Tag as TagIcon,
  AlignLeft,
  AlertTriangle
} from 'lucide-react';

interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  type: string;
  status: 'AKTIF' | 'CLOSED' | 'DRAFT';
  is_verified: boolean;
  is_premium: boolean;
  applicants: number;
  created_at: string;
  salary: string;
  description: string;
  experience: string;
  tags: string[];
}

const AdminJobsPage: React.FC = () => {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [error, setError] = useState('');
  
  // Notification State
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  // States for Edit Modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    company: '',
    location: '',
    type: 'Full-time',
    salary: '',
    experience: '',
    description: '',
    tags: ''
  });

  // State for Custom Delete Confirm
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; jobId: string | null; jobTitle: string }>({
    isOpen: false,
    jobId: null,
    jobTitle: ''
  });

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const fetchJobs = async () => {
    setIsLoading(true);
    const { data, error: dbError } = await supabase
      .from('jobs')
      .select('*')
      .order('created_at', { ascending: false });

    if (dbError) {
      setError('Gagal memuat data lowongan: ' + dbError.message);
    } else if (data) {
      setJobs(data as Job[]);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchJobs();

    const channel = supabase
      .channel('admin_jobs_sync')
      // Fix: Add explicit schema: 'public' to postgres_changes filter
      .on('postgres_changes', { event: '*', schema: 'public', table: 'jobs' }, fetchJobs)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const toggleStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'AKTIF' ? 'CLOSED' : 'AKTIF';
    const { error: dbError } = await supabase
      .from('jobs')
      .update({ status: newStatus })
      .eq('id', id);
    
    if (dbError) showNotification(dbError.message, 'error');
    else showNotification(`Status lowongan diubah menjadi ${newStatus}`);
  };

  const togglePremium = async (id: string, currentVal: boolean) => {
    const { error: dbError } = await supabase
      .from('jobs')
      .update({ is_premium: !currentVal })
      .eq('id', id);
    
    if (dbError) showNotification(dbError.message, 'error');
    else showNotification(currentVal ? 'Status Premium dicabut' : 'Lowongan dipromosikan ke Premium');
  };

  const toggleVerify = async (id: string, currentVal: boolean) => {
    const { error: dbError } = await supabase
      .from('jobs')
      .update({ is_verified: !currentVal })
      .eq('id', id);
    
    if (dbError) showNotification(dbError.message, 'error');
    else showNotification(currentVal ? 'Verifikasi dicabut' : 'Lowongan berhasil diverifikasi');
  };

  const openDeleteConfirm = (id: string, title: string) => {
    setDeleteConfirm({ isOpen: true, jobId: id, jobTitle: title });
  };

  const confirmDelete = async () => {
    if (!deleteConfirm.jobId) return;
    
    setIsSubmitting(true);
    const { error: dbError } = await supabase
      .from('jobs')
      .delete()
      .eq('id', deleteConfirm.jobId);

    if (dbError) {
      showNotification("Gagal menghapus lowongan: " + dbError.message, 'error');
    } else {
      showNotification("Lowongan berhasil dihapus");
      fetchJobs();
    }
    
    setDeleteConfirm({ isOpen: false, jobId: null, jobTitle: '' });
    setIsSubmitting(false);
  };

  const openEditModal = (job: Job) => {
    setEditingJob(job);
    setFormData({
      title: job.title,
      company: job.company,
      location: job.location,
      type: job.type,
      salary: job.salary || '',
      experience: job.experience || '',
      description: job.description || '',
      tags: job.tags ? job.tags.join(', ') : ''
    });
    setIsEditModalOpen(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingJob) return;

    setIsSubmitting(true);
    const tagsArray = formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag !== '');

    const { error: dbError } = await supabase
      .from('jobs')
      .update({
        title: formData.title,
        company: formData.company,
        location: formData.location,
        type: formData.type,
        salary: formData.salary,
        experience: formData.experience,
        description: formData.description,
        tags: tagsArray
      })
      .eq('id', editingJob.id);

    if (dbError) {
      showNotification("Gagal memperbarui: " + dbError.message, 'error');
    } else {
      showNotification("Informasi lowongan berhasil diperbarui");
      setIsEditModalOpen(false);
      fetchJobs();
    }
    setIsSubmitting(false);
  };

  const filteredJobs = jobs.filter(j => {
    const matchesSearch = j.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          j.company.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === 'ALL' || j.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const stats = {
    total: jobs.length,
    active: jobs.filter(j => j.status === 'AKTIF').length,
    premium: jobs.filter(j => j.is_premium).length,
    verified: jobs.filter(j => j.is_verified).length
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-700">
      
      {/* Toast Notification */}
      {notification && (
        <div className={`fixed top-24 left-1/2 -translate-x-1/2 z-[150] px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-4 animate-in slide-in-from-top-4 fade-in duration-300 border ${
          notification.type === 'success' ? 'bg-slate-900 text-white border-slate-800' : 'bg-red-50 text-id-red border-red-100'
        }`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
            notification.type === 'success' ? 'bg-emerald-500' : 'bg-red-100'
          }`}>
            {notification.type === 'success' ? <CheckCircle2 className="text-white" size={18} /> : <AlertTriangle className="text-id-red" size={18} />}
          </div>
          <div className="flex flex-col">
            <span className={`text-[10px] font-bold uppercase tracking-widest ${notification.type === 'success' ? 'text-slate-400' : 'text-red-400'}`}>
              {notification.type === 'success' ? 'Sukses' : 'Error'}
            </span>
            <span className="text-sm font-black tracking-tight">{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)} className="ml-2 opacity-50 hover:opacity-100 transition-opacity">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Modal Custom Delete Confirm */}
      {deleteConfirm.isOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300" onClick={() => !isSubmitting && setDeleteConfirm({...deleteConfirm, isOpen: false})}></div>
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-sm overflow-hidden relative z-10 animate-in zoom-in-95 duration-200">
            <div className="p-10 text-center">
              <div className="w-20 h-20 bg-red-50 text-id-red rounded-[2rem] flex items-center justify-center mx-auto mb-8 animate-bounce">
                <AlertTriangle size={40} />
              </div>
              <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-2">Hapus Lowongan?</h3>
              <p className="text-xs font-medium text-slate-400 mb-10 leading-relaxed italic">
                Anda akan menghapus lowongan <span className="text-slate-900 font-black not-italic">"{deleteConfirm.jobTitle}"</span> secara permanen dari sistem.
              </p>
              <div className="flex flex-col gap-3">
                <button 
                  onClick={confirmDelete}
                  disabled={isSubmitting}
                  className="w-full py-4 bg-id-red text-white text-[10px] font-black rounded-xl uppercase tracking-[0.2em] shadow-xl shadow-red-500/20 hover:bg-red-700 transition-all flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  Ya, Hapus Sekarang
                </button>
                <button 
                  onClick={() => setDeleteConfirm({...deleteConfirm, isOpen: false})}
                  disabled={isSubmitting}
                  className="w-full py-4 bg-slate-50 text-slate-400 text-[10px] font-black rounded-xl uppercase tracking-[0.2em] hover:bg-slate-100 transition-all"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit Loker */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => !isSubmitting && setIsEditModalOpen(false)}></div>
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden relative z-10 animate-in zoom-in-95 flex flex-col max-h-[90vh]">
            <div className="px-8 py-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white">
                  <Edit3 size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">Editor Konten Loker</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Admin Overriding Mode</p>
                </div>
              </div>
              <button onClick={() => !isSubmitting && setIsEditModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20}/></button>
            </div>

            <form onSubmit={handleUpdate} className="p-8 overflow-y-auto space-y-6">
              {/* Form Content kept same as original */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Judul Pekerjaan</label>
                  <input required value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Nama Perusahaan</label>
                  <input required value={formData.company} onChange={e => setFormData({...formData, company: e.target.value})} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Lokasi</label>
                  <input required value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Tipe Kontrak</label>
                  <select value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 appearance-none">
                    <option>Full-time</option>
                    <option>Kontrak</option>
                    <option>Freelance</option>
                    <option>Internship</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Gaji</label>
                  <input value={formData.salary} onChange={e => setFormData({...formData, salary: e.target.value})} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Tags (Koma)</label>
                  <input value={formData.tags} onChange={e => setFormData({...formData, tags: e.target.value})} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" placeholder="React, CCNA..." />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Deskripsi</label>
                <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} rows={4} className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all resize-none"></textarea>
              </div>

              <div className="flex justify-end gap-3 pt-4 shrink-0">
                <button type="button" disabled={isSubmitting} onClick={() => setIsEditModalOpen(false)} className="px-8 py-3.5 bg-slate-100 text-slate-500 text-[10px] font-black rounded-xl uppercase tracking-widest hover:bg-slate-200">Batal</button>
                <button type="submit" disabled={isSubmitting} className="px-8 py-3.5 bg-blue-600 text-white text-[10px] font-black rounded-xl uppercase tracking-widest flex items-center gap-2 hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20">
                  {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Save size={16} />}
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Header & Stats */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-slate-900 tracking-tight leading-none uppercase">Jobs Control</h1>
          <p className="text-sm font-medium text-slate-400 italic">Moderasi dan validasi seluruh lowongan kerja di dalam ekosistem.</p>
        </div>
        
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:w-auto">
          {[
            { label: 'Total Loker', val: stats.total, icon: <Briefcase size={14} />, color: 'text-slate-600' },
            { label: 'Aktif', val: stats.active, icon: <CheckCircle2 size={14} />, color: 'text-emerald-500' },
            { label: 'Premium', val: stats.premium, icon: <Zap size={14} />, color: 'text-id-red' },
            { label: 'Terverifikasi', val: stats.verified, icon: <ShieldCheck size={14} />, color: 'text-blue-500' },
          ].map((s, i) => (
            <div key={i} className="bg-white border border-slate-100 p-3 rounded-xl shadow-sm flex flex-col gap-1">
              <div className={`flex items-center gap-1.5 ${s.color}`}>
                {s.icon}
                <span className="text-[8px] font-black uppercase tracking-widest">{s.label}</span>
              </div>
              <span className="text-lg font-black text-slate-900">{s.val}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col md:flex-row items-center gap-4">
        <div className="relative flex-1 group w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-id-red transition-colors w-4 h-4" />
          <input 
            type="text" 
            placeholder="Cari posisi atau nama perusahaan..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:border-id-red outline-none transition-all shadow-sm"
          />
        </div>
        
        <div className="flex items-center gap-2 w-full md:w-auto">
          <select 
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="flex-1 md:flex-none px-4 py-3.5 bg-white border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest outline-none shadow-sm cursor-pointer"
          >
            <option value="ALL">Semua Status</option>
            <option value="AKTIF">Hanya Aktif</option>
            <option value="CLOSED">Sudah Tutup</option>
            <option value="DRAFT">Draft</option>
          </select>
          
          <button className="p-3.5 bg-slate-900 text-white rounded-xl shadow-lg hover:bg-slate-800 transition-all">
            <Filter size={18} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-3 text-id-red animate-in slide-in-from-top-2">
          <AlertCircle size={18} />
          <p className="text-xs font-black uppercase tracking-tight">{error}</p>
        </div>
      )}

      {/* Main Table */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-50 bg-slate-50/50">
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Informasi Lowongan</th>
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Status & Visibility</th>
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Engagement</th>
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Tanggal Posting</th>
                <th className="px-8 py-5 text-right text-[9px] font-black text-slate-400 uppercase tracking-widest">Moderasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-24 text-center">
                    <Loader2 size={40} className="text-id-red mx-auto animate-spin" />
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-4">Menghubungkan ke Cloud...</p>
                  </td>
                </tr>
              ) : filteredJobs.length > 0 ? filteredJobs.map(job => (
                <tr key={job.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-8 py-6">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400 shrink-0 font-black text-sm group-hover:bg-slate-900 group-hover:text-white transition-all">
                        {job.company.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-black text-slate-900 tracking-tight">{job.title}</span>
                          {job.is_premium && <Zap size={12} className="text-amber-500 fill-amber-500" />}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">{job.company}</span>
                          <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400 uppercase tracking-tight">
                            <MapPin size={10} /> {job.location}
                          </div>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex flex-wrap gap-2">
                      <button 
                        onClick={() => toggleStatus(job.id, job.status)}
                        className={`px-2 py-0.5 text-[8px] font-black rounded uppercase tracking-widest border transition-all ${
                          job.status === 'AKTIF' ? 'bg-emerald-50 text-emerald-600 border-emerald-500/20' : 'bg-slate-100 text-slate-400 border-slate-200'
                        }`}
                      >
                        {job.status}
                      </button>
                      <button 
                        onClick={() => toggleVerify(job.id, job.is_verified)}
                        className={`px-2 py-0.5 text-[8px] font-black rounded uppercase tracking-widest border transition-all ${
                          job.is_verified ? 'bg-blue-50 text-blue-600 border-blue-500/20' : 'bg-slate-50 text-slate-300 border-slate-100'
                        }`}
                      >
                        {job.is_verified ? 'VERIFIED' : 'UNVERIFIED'}
                      </button>
                      <button 
                        onClick={() => togglePremium(job.id, job.is_premium)}
                        className={`px-2 py-0.5 text-[8px] font-black rounded uppercase tracking-widest border transition-all ${
                          job.is_premium ? 'bg-amber-50 text-amber-600 border-amber-500/20' : 'bg-slate-50 text-slate-300 border-slate-100'
                        }`}
                      >
                        PREMIUM
                      </button>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2 text-slate-700">
                        <Users size={12} />
                        <span className="text-xs font-black">{job.applicants || 0} Pelamar</span>
                      </div>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{job.salary || 'N/A'}</span>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-2 text-slate-400">
                      <Clock size={12} />
                      <span className="text-[10px] font-bold">{new Date(job.created_at).toLocaleDateString('id-ID')}</span>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => navigate(`/jobs/${job.id}`)}
                        className="p-2 text-slate-400 hover:text-blue-500 transition-colors" 
                        title="Lihat Detail"
                      >
                        <Eye size={16} />
                      </button>
                      <button 
                        onClick={() => openEditModal(job)}
                        className="p-2 text-slate-400 hover:text-emerald-500 transition-colors" 
                        title="Edit Konten"
                      >
                        <Edit3 size={16} />
                      </button>
                      <button 
                        onClick={() => openDeleteConfirm(job.id, job.title)} 
                        className="p-2 text-slate-400 hover:text-id-red transition-colors" 
                        title="Hapus Loker"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={5} className="py-24 text-center">
                    <div className="max-w-xs mx-auto space-y-3 opacity-20">
                      <Briefcase size={64} className="mx-auto" />
                      <p className="text-xs font-black uppercase tracking-widest">Tidak ada lowongan ditemukan</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminJobsPage;
