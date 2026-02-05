
import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { UserRole, UserStatus } from '../../types';
import { 
  UserPlus, 
  Mail, 
  Copy, 
  CheckCircle2, 
  Clock, 
  Search, 
  ShieldCheck, 
  Trash2,
  ExternalLink,
  Zap,
  User as UserIcon,
  X,
  AlertTriangle,
  Building,
  Check,
  Ban,
  Globe
} from 'lucide-react';

const UserManagementPage: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<UserRole.ALUMNI | UserRole.PARTNER>(UserRole.ALUMNI);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; userId: string | null; userName: string }>({
    isOpen: false,
    userId: null,
    userName: ''
  });

  const fetchUsers = async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error) setUsers(data);
  };

  useEffect(() => {
    fetchUsers();
    // Fix: Add explicit schema: 'public' to postgres_changes filter
    const sub = supabase.channel('profiles_admin_realtime').on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, fetchUsers).subscribe();
    return () => { supabase.removeChannel(sub); };
  }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail || !inviteName) return;
    setIsLoading(true);
    
    const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    
    const { error } = await supabase.from('profiles').insert({
      email: inviteEmail.trim().toLowerCase(),
      name: inviteName.trim(),
      role: UserRole.ALUMNI,
      status: UserStatus.PENDING,
      invitation_token: token,
      points: 0,
      badge: 'Newbie',
      trust_score: 50
    });

    if (error) {
      alert("Gagal mengundang: " + error.message);
    } else {
      setInviteEmail('');
      setInviteName('');
    }
    setIsLoading(false);
  };

  const approvePartner = async (id: string) => {
    setIsLoading(true);
    const { error } = await supabase.from('profiles').update({ status: UserStatus.ACTIVE }).eq('id', id);
    if (error) {
      alert("Gagal mengaktifkan Partner: " + error.message);
    } else {
      await fetchUsers(); // Refresh data
    }
    setIsLoading(false);
  };

  const copyLink = (token: string, id: string) => {
    let currentUrl = window.location.href;
    let basePart = currentUrl.split('#')[0];
    if (basePart.startsWith('blob:')) basePart = basePart.replace('blob:', '');
    if (!basePart.endsWith('/') && !basePart.endsWith('index.html')) basePart += '/';
    const link = `${basePart}#/onboarding?token=${token}`;
    
    navigator.clipboard.writeText(link).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const confirmDelete = (id: string, name: string) => {
    setDeleteModal({ isOpen: true, userId: id, userName: name });
  };

  const handleDelete = async () => {
    if (!deleteModal.userId) return;
    setIsLoading(true);
    const { error } = await supabase.from('profiles').delete().eq('id', deleteModal.userId);
    if (error) alert("Gagal menghapus: " + error.message);
    setIsLoading(false);
    setDeleteModal({ isOpen: false, userId: null, userName: '' });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-700 pb-20">
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setDeleteModal({ ...deleteModal, isOpen: false })}></div>
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-sm overflow-hidden relative z-10 animate-in zoom-in-95 duration-200">
            <div className="p-8 text-center">
              <div className="w-16 h-16 bg-red-50 text-id-red rounded-2xl flex items-center justify-center mx-auto mb-6">
                <AlertTriangle size={32} />
              </div>
              <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight mb-2">Hapus Pengguna?</h3>
              <p className="text-xs font-medium text-slate-400 mb-8 leading-relaxed">
                Menghapus <span className="text-slate-900 font-black">{deleteModal.userName}</span> akan menghilangkan akses dan datanya dari sistem selamanya.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setDeleteModal({ ...deleteModal, isOpen: false })} className="py-3.5 bg-slate-50 text-slate-400 text-[10px] font-black rounded-xl uppercase tracking-widest hover:bg-slate-100 transition-all">Batal</button>
                <button onClick={handleDelete} disabled={isLoading} className="py-3.5 bg-id-red text-white text-[10px] font-black rounded-xl uppercase tracking-widest shadow-lg shadow-red-500/20 hover:bg-red-700 transition-all flex items-center justify-center">{isLoading ? '...' : 'Ya, Hapus'}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight leading-none">Manajemen Pengguna</h1>
          <p className="text-xs font-medium text-slate-400 italic">Kontrol akses ekosistem ID-Networks Hub.</p>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-xl shadow-sm">
          <button onClick={() => setActiveTab(UserRole.ALUMNI)} className={`flex items-center gap-2 px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === UserRole.ALUMNI ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400'}`}>
            <UserIcon size={14} /> Alumni
          </button>
          <button onClick={() => setActiveTab(UserRole.PARTNER)} className={`flex items-center gap-2 px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === UserRole.PARTNER ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400'}`}>
            <Building size={14} /> Partners
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          {activeTab === UserRole.ALUMNI ? (
            <div className="bg-white rounded-3xl border border-slate-100 p-8 shadow-sm sticky top-10">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-id-red rounded-xl flex items-center justify-center text-white shadow-lg shadow-red-500/20">
                  <UserPlus size={20} />
                </div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Undang Alumni</h3>
              </div>
              <form onSubmit={handleInvite} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Nama Alumni</label>
                  <input required placeholder="Nama Lengkap" className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" value={inviteName} onChange={(e) => setInviteName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Email Resmi (IDN)</label>
                  <input required type="email" placeholder="alumni@idn.sch.id" className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-id-red text-xs font-bold text-slate-900 transition-all" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} />
                </div>
                <button type="submit" disabled={isLoading} className="w-full py-4 bg-slate-900 text-white text-[10px] font-black rounded-xl uppercase tracking-widest shadow-xl shadow-slate-900/10 hover:bg-slate-800 transition-all flex justify-center items-center gap-2">{isLoading ? 'Processing...' : 'Generate Link'}</button>
              </form>
            </div>
          ) : (
            <div className="bg-slate-900 rounded-3xl p-8 text-white sticky top-10 overflow-hidden">
               <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
               <div className="flex items-center gap-3 mb-6 relative z-10">
                 <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg">
                   <ShieldCheck size={20} />
                 </div>
                 <h3 className="text-sm font-black uppercase tracking-widest">Info Kemitraan</h3>
               </div>
               <p className="text-[11px] text-slate-400 leading-relaxed font-medium relative z-10">
                 Daftar perusahaan di sebelah adalah yang mendaftar melalui portal publik. Admin wajib memverifikasi profil dan domain email mereka sebelum disetujui.
               </p>
               <div className="mt-6 pt-6 border-t border-white/10 space-y-3 relative z-10">
                 <div className="flex items-center gap-2">
                   <CheckCircle2 size={12} className="text-emerald-400" />
                   <span className="text-[9px] font-black uppercase tracking-widest">Validasi PIC HR</span>
                 </div>
                 <div className="flex items-center gap-2">
                   <CheckCircle2 size={12} className="text-emerald-400" />
                   <span className="text-[9px] font-black uppercase tracking-widest">Cek Website / LinkedIn</span>
                 </div>
               </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-2">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-8 py-5 border-b border-slate-50 bg-slate-50/30 flex justify-between items-center">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Daftar {activeTab === UserRole.ALUMNI ? 'Alumni' : 'Partner'}</h3>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 w-3.5 h-3.5" />
                <input className="pl-8 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-[10px] font-bold outline-none" placeholder="Cari..." />
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <tbody className="divide-y divide-slate-50">
                  {users.filter(u => u.role === activeTab).length > 0 ? (
                    users.filter(u => u.role === activeTab).map((user) => (
                      <tr key={user.id} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="px-8 py-5">
                          <div className="flex items-start gap-3">
                             <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${activeTab === UserRole.ALUMNI ? 'bg-slate-100 text-slate-400' : 'bg-blue-50 text-blue-500'}`}>
                               {activeTab === UserRole.ALUMNI ? <UserIcon size={16} /> : <Building size={16} />}
                             </div>
                             <div className="flex flex-col">
                              <span className="text-xs font-black text-slate-900 uppercase tracking-tight">{user.name}</span>
                              <span className="text-[10px] font-medium text-slate-400">{user.email}</span>
                              {activeTab === UserRole.PARTNER && user.bio && (
                                <div className="mt-2 flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded w-fit border border-slate-100">
                                  <Globe size={10} className="text-slate-300" />
                                  <span className="text-[8px] font-bold text-slate-400 uppercase truncate max-w-[150px]">{user.bio}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-5">
                          <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-black uppercase ${
                            user.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                          }`}>
                            {user.status === 'ACTIVE' ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                            {user.status}
                          </div>
                        </td>
                        <td className="px-8 py-5 text-right">
                          <div className="flex items-center justify-end gap-3">
                            {activeTab === UserRole.PARTNER && user.status === 'PENDING' && (
                              <button 
                                onClick={() => approvePartner(user.id)} 
                                disabled={isLoading}
                                className="flex items-center gap-2 px-4 py-1.5 bg-emerald-500 text-white rounded-lg text-[9px] font-black uppercase hover:bg-emerald-600 transition-all shadow-md active:scale-95 disabled:opacity-50"
                              >
                                <Check size={12} /> {isLoading ? '...' : 'Approve'}
                              </button>
                            )}
                            {activeTab === UserRole.ALUMNI && user.status === 'PENDING' && (
                              <button onClick={() => copyLink(user.invitation_token, user.id)} className="text-[9px] font-black text-blue-500 uppercase hover:underline">
                                {copiedId === user.id ? 'Tersalin!' : 'Copy Link'}
                              </button>
                            )}
                            <button onClick={() => confirmDelete(user.id, user.name)} className="p-2 text-slate-200 hover:text-id-red transition-all opacity-0 group-hover:opacity-100">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} className="py-20 text-center">
                        <div className="flex flex-col items-center gap-2 opacity-20">
                          <Building size={40} className="text-slate-400" />
                          <p className="text-[10px] font-black uppercase tracking-widest">Tidak ada data {activeTab.toLowerCase()}</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserManagementPage;
