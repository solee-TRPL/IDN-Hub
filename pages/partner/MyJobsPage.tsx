
import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Edit3, 
  Users, 
  Calendar, 
  MapPin, 
  CheckCircle2, 
  Clock, 
  X, 
  Briefcase, 
  DollarSign, 
  Tag as TagIcon, 
  AlignLeft,
  Search,
  Trash2,
  ChevronRight,
  ShieldCheck,
  AlertCircle,
  Loader2,
  AlertTriangle,
  Save
} from 'lucide-react';
import { User, UserRole } from '../../types';
import { supabase } from '../../lib/supabase';

interface ManagedJob {
  id: string;
  title: string;
  company: string;
  status: 'AKTIF' | 'CLOSED' | 'DRAFT';
  type: string;
  location: string;
  applicants: number;
  postedAt: string;
  experience: string;
  salary: string;
  description: string;
  tags: string[];
  isVerified?: boolean;
  initial?: string;
  partner_id?: string;
}

const JOBS_STORAGE_KEY = 'idn_jobs_data';

const MyJobsPage: React.FC<{ user: User }> = ({ user }) => {
  const [jobs, setJobs] = useState<ManagedJob[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Notification State
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  // State untuk Custom Delete Confirm
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; jobId: string | null; jobTitle: string }>({
    isOpen: false,
    jobId: null,
    jobTitle: ''
  });

  const [formData, setFormData] = useState({
    title: '',
    type: 'Full-time',
    location: '',
    experience: '1-3 tahun',
    salary: 'Gaji Tidak Ditampilkan',
    description: '',
    tags: ''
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

    if (!dbError && data) {
      const formattedJobs = data.map((j: any) => ({
        id: j.id,
        title: j.title,
        company: j.company,
        status: j.status,
        type: j.type,
        location: j.location,
        applicants: j.applicants || 0,
        postedAt: new Date(j.created_at).toLocaleDateString('id-ID'),
        experience: j.experience,
        salary: j.salary,
        description: j.description,
        tags: j.tags || [],
        isVerified: j.is_verified,
        partner_id: j.partner_id
      }));
      setJobs(formattedJobs);
      localStorage.setItem(JOBS_STORAGE_KEY, JSON.stringify(formattedJobs));
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchJobs();
    const channel = supabase
      .channel('jobs_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'jobs' }, () => {
        fetchJobs();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const openCreateModal = () => {
    setIsEditing(false);
    setEditingJobId(null);
    setFormData({
      title: '',
      type: 'Full-time',
      location: '',
      experience: '1-3 tahun',
      salary: 'Gaji Tidak Ditampilkan',
      description: '',
      tags: ''
    });
    setIsModalOpen(true);
  };

  const handleEdit = (job: ManagedJob) => {
    setIsEditing(true);
    setEditingJobId(job.id);
    setFormData({
      title: job.title,
      type: job.type,
      location: job.location,
      experience: job.experience,
      salary: job.salary,
      description: job.description,
      tags: job.tags.join(', ')
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    
    const tagsArray = formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag !== '');

    if (isEditing && editingJobId) {
      const { error: dbError } = await supabase
        .from('jobs')
        .update({
          title: formData.title,
          location: formData.location,
          type: formData.type,
          description: formData.description,
          salary: formData.salary,
          experience: formData.experience,
          tags: tagsArray
        })
        .eq('id', editingJobId);

      if (dbError) {
        showNotification('Gagal memperbarui database: ' + dbError.message, 'error');
        setIsSubmitting(false);
        return;
      } else {
        showNotification('Loker berhasil diperbarui');
      }
    } else {
      const { error: dbError } = await supabase
        .from('jobs')
        .insert({
          partner_id: user.id,
          title: formData.title,
          company: user.name,
          location: formData.location,
          type: formData.type,
          description: formData.description,
          salary: formData.salary,
          experience: formData.experience,
          tags: tagsArray,
          status: 'AKTIF',
          is_verified: true
        });

      if (dbError) {
        showNotification('Gagal mempublish ke database: ' + dbError.message, 'error');
        setIsSubmitting(false);
        return;
      } else {
        showNotification('Loker berhasil dipublikasikan');
      }
    }

    setIsModalOpen(false);
    setIsSubmitting(false);
    fetchJobs();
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
      showNotification("Gagal menghapus loker: " + dbError.message, 'error');
    } else {
      showNotification("Loker berhasil dihapus");
    }
    
    setDeleteConfirm({ isOpen: false, jobId: null, jobTitle: '' });
    setIsSubmitting(false);
    fetchJobs();
  };

  const toggleJobStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'AKTIF' ? 'CLOSED' : 'AKTIF';
    const { error: dbError } = await supabase
      .from('jobs')
      .update({ status: newStatus })
      .eq('id', id);
    
    if (dbError) showNotification(dbError.message, 'error');
    else {
        showNotification(`Status diubah menjadi ${newStatus}`);
        fetchJobs();
    }
  };

  const myJobs = jobs.filter(j => j.partner_id === user.id || (user.role === UserRole.ADMIN));
  const filteredMyJobs = myJobs.filter(j => j.title.toLowerCase().includes(searchTerm.toLowerCase()));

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
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300" onClick={() => !isSubmitting && setDeleteConfirm({...deleteConfirm, isOpen: false})}></div>
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-sm overflow-hidden relative z-10 animate-in zoom-in-95 duration-200">
            <div className="p-10 text-center">
              <div className="w-20 h-20 bg-red-50 text-id-red rounded-[2rem] flex items-center justify-center mx-auto mb-8 animate-bounce">
                <AlertTriangle size={40} />
              </div>
              <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-2">Hapus Lowongan?</h3>
              <p className="text-xs font-medium text-slate-400 mb-10 leading-relaxed italic">
                Anda akan menghapus lowongan <span className="text-slate-900 font-black not-italic">"{deleteConfirm.jobTitle}"</span> secara permanen dari portal.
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

      {/* Modal Create/Edit Loker */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => !isSubmitting && setIsModalOpen(false)}></div>
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden relative z-10 animate-in zoom-in-95 flex flex-col max-h-[90vh]">
            <div className="px-8 py-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-white">
                  <Briefcase size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">{isEditing ? 'Edit Lowongan Kerja' : 'Posting Lowongan Baru'}</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{user.name}</p>
                </div>
              </div>
              <button onClick={() => !isSubmitting && setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20}/></button>
            </div>

            <form onSubmit={handleSubmit} className="p-8 overflow-y-auto space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Judul Pekerjaan</label>
                  <input name="title" required value={formData.title} onChange={handleInputChange} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" placeholder="Contoh: Senior Network Engineer" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Tipe Kontrak</label>
                  <select name="type" value={formData.type} onChange={handleInputChange} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 appearance-none">
                    <option>Full-time</option>
                    <option>Kontrak</option>
                    <option>Freelance</option>
                    <option>Internship</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Lokasi Kerja</label>
                  <input name="location" required value={formData.location} onChange={handleInputChange} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" placeholder="Contoh: Jakarta Selatan (Remote/Hybrid)" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Pengalaman</label>
                  <input name="experience" required value={formData.experience} onChange={handleInputChange} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" placeholder="Contoh: 1-3 tahun" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Estimasi Gaji (Opsional)</label>
                  <input name="salary" value={formData.salary} onChange={handleInputChange} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" placeholder="Contoh: Rp 8.000.000 - Rp 12.000.000" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Keahlian (Pisahkan dengan koma)</label>
                  <input name="tags" value={formData.tags} onChange={handleInputChange} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" placeholder="CCNA, BGP, Cisco, Python..." />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Deskripsi Pekerjaan & Kualifikasi</label>
                <textarea name="description" required value={formData.description} onChange={handleInputChange} rows={6} className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all resize-none"></textarea>
              </div>

              {error && (
                <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-3 text-id-red">
                  <AlertCircle size={18} />
                  <p className="text-[10px] font-black uppercase tracking-tight">{error}</p>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 shrink-0">
                <button type="button" disabled={isSubmitting} onClick={() => setIsModalOpen(false)} className="px-8 py-3.5 bg-slate-100 text-slate-500 text-[10px] font-black rounded-xl uppercase tracking-widest hover:bg-slate-200">Batal</button>
                <button type="submit" disabled={isSubmitting} className="px-8 py-3.5 bg-id-red text-white text-[10px] font-black rounded-xl uppercase tracking-widest flex items-center gap-2 hover:bg-red-700 transition-all shadow-xl shadow-red-500/20">
                  {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Save size={16} />}
                  {isEditing ? 'Simpan Perubahan' : 'Publish Lowongan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Header & Stats */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-slate-900 tracking-tight leading-none uppercase">Kelola Lowongan</h1>
          <p className="text-sm font-medium text-slate-400 italic">Daftar lowongan yang diposting oleh {user.name}.</p>
        </div>
        
        <button 
          onClick={openCreateModal}
          className="flex items-center gap-2 px-8 py-3.5 bg-slate-900 text-white text-[10px] font-black rounded-xl shadow-xl shadow-slate-900/10 hover:bg-slate-800 transition-all uppercase tracking-widest active:scale-95 shrink-0"
        >
          <Plus size={16} strokeWidth={3} />
          Tambah Loker
        </button>
      </div>

      {/* Toolbar */}
      <div className="relative group w-full max-w-md">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-id-red transition-colors w-4 h-4" />
        <input 
          type="text" 
          placeholder="Cari loker Anda..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-12 pr-4 py-3.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:border-id-red outline-none transition-all shadow-sm"
        />
      </div>

      {/* Main Table Content */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-50 bg-slate-50/50">
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Informasi Posisi</th>
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Engagement</th>
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Tanggal Posting</th>
                <th className="px-8 py-5 text-right text-[9px] font-black text-slate-400 uppercase tracking-widest">Aksi</th>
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
              ) : filteredMyJobs.length > 0 ? filteredMyJobs.map(job => (
                <tr key={job.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-8 py-6">
                    <div className="flex flex-col gap-1">
                      <span className="text-sm font-black text-slate-900 tracking-tight">{job.title}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">{job.type}</span>
                        <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400 uppercase tracking-tight">
                          <MapPin size={10} /> {job.location}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <button 
                      onClick={() => toggleJobStatus(job.id, job.status)}
                      className={`px-3 py-1 text-[8px] font-black rounded-full uppercase tracking-widest border transition-all ${
                        job.status === 'AKTIF' ? 'bg-emerald-50 text-emerald-600 border-emerald-500/20 hover:bg-emerald-100' : 'bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      {job.status}
                    </button>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-2 text-slate-700">
                      <Users size={12} />
                      <span className="text-xs font-black">{job.applicants || 0} Pelamar</span>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-2 text-slate-400">
                      <Clock size={12} />
                      <span className="text-[10px] font-bold">{job.postedAt}</span>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => handleEdit(job)}
                        className="p-2 text-slate-400 hover:text-blue-500 transition-colors" 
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
                      <p className="text-xs font-black uppercase tracking-widest">Belum ada lowongan yang diposting</p>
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

export default MyJobsPage;
