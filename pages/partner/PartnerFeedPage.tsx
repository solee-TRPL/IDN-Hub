
import React, { useState, useEffect } from 'react';
import { User, UserRole } from '../../types';
import { supabase } from '../../lib/supabase';
import { calculateBadge } from '../../App';
import { 
  MessageSquare, 
  Heart, 
  Zap, 
  Trash2, 
  Edit3, 
  Award, 
  X, 
  ChevronDown, 
  ChevronUp, 
  Reply as ReplyIcon, 
  Clock as ClockIcon, 
  Loader2, 
  AlertCircle, 
  AlertTriangle, 
  Save, 
  ShieldCheck, 
  Building,
  CheckCircle2
} from 'lucide-react';

interface Reply {
  id: string;
  user_name: string;
  text: string;
  created_at: string;
  role: string;
  replying_to?: string;
}

interface Comment {
  id: string;
  user_name: string;
  text: string;
  status: 'PENDING' | 'REWARDED';
  created_at: string;
  replies?: Reply[];
}

interface Reaction {
  id: string;
  user_name: string;
  status: 'PENDING' | 'REWARDED';
  created_at: string;
}

interface PartnerPost {
  id: string;
  content: string;
  author_name: string;
  role: string;
  avatar_bg: string;
  badge_color: string;
  created_at: string;
  likes_count: number;
  comments: Comment[];
  type: 'OFFICIAL' | 'GENERAL';
  reactions: Reaction[];
  profiles?: {
    bio: string;
  };
}

const PartnerFeedPage: React.FC<{ user: User }> = ({ user }) => {
  const [posts, setPosts] = useState<PartnerPost[]>([]);
  const [newPostContent, setNewPostContent] = useState('');
  const [activeTab, setActiveTab] = useState<'WRITE' | 'REACTIONS'>('WRITE');
  const [expandedCommentsPostId, setExpandedCommentsPostId] = useState<string | null>(null);
  const [activeReplyContext, setActiveReplyContext] = useState<{ commentId: string; userName: string } | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Notification State
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);

  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; id: string | null; snippet: string }>({
    isOpen: false,
    id: null,
    snippet: ''
  });

  const [xpConfig, setXpConfig] = useState<Record<string, number>>({});

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  useEffect(() => {
    // Fetch XP Config
    const fetchConfig = async () => {
      const { data } = await supabase.from('xp_config').select('key, value');
      if (data) {
        const configMap: Record<string, number> = {};
        data.forEach((item: any) => configMap[item.key] = item.value);
        setXpConfig(configMap);
      }
    };
    fetchConfig();
  }, []);

  const fetchPosts = async () => {
    setIsLoading(true);
    // Modified query to include profiles bio join
    const { data, error: dbError } = await supabase
      .from('posts')
      .select(`
        *,
        profiles:author_id ( bio ),
        comments (*, replies (*)),
        likes (*)
      `)
      .eq('type', 'OFFICIAL')
      .order('created_at', { ascending: false });

    if (dbError) {
      setError('Gagal memuat feed: ' + dbError.message);
    } else if (data) {
      const formattedPosts = data.map((p: any) => ({
        ...p,
        reactions: p.likes || [],
        comments: p.comments || [],
        profiles: p.profiles
      }));
      setPosts(formattedPosts);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchPosts();
    
    const channel = supabase
      .channel('partner_feed_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, fetchPosts)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comments' }, fetchPosts)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'likes' }, fetchPosts)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handlePost = async () => {
    if (!newPostContent.trim()) return;
    setIsLoading(true);
    setError('');
    
    const isAdmin = user.role === UserRole.ADMIN;
    
    if (isEditing && editingPostId) {
      const { error: dbError } = await supabase
        .from('posts')
        .update({ content: newPostContent.trim() })
        .eq('id', editingPostId);

      if (dbError) {
        showNotification('Gagal memperbarui postingan: ' + dbError.message, 'error');
      } else {
        showNotification('Postingan berhasil diperbarui');
        setNewPostContent('');
        setIsEditing(false);
        setEditingPostId(null);
        setActiveTab('REACTIONS');
        fetchPosts();
      }
    } else {
      const { error: dbError } = await supabase.from('posts').insert({
        author_id: user.id,
        author_name: user.name,
        role: user.role,
        content: newPostContent.trim(),
        type: 'OFFICIAL',
        avatar_bg: isAdmin ? 'bg-slate-900' : 'bg-blue-600',
        badge_color: isAdmin ? 'bg-slate-900' : 'bg-blue-600'
      });

      if (dbError) {
        showNotification('Gagal mempublish postingan: ' + dbError.message, 'error');
      } else {
        showNotification('Postingan berhasil dipublikasikan');
        setNewPostContent('');
        setActiveTab('REACTIONS');
        fetchPosts();
      }
    }
    setIsLoading(false);
  };

  const handleStartEdit = (post: PartnerPost) => {
    setIsEditing(true);
    setEditingPostId(post.id);
    setNewPostContent(post.content);
    setActiveTab('WRITE');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setEditingPostId(null);
    setNewPostContent('');
  };

  const openDeleteConfirm = (id: string, content: string) => {
    const snippet = content.length > 60 ? content.substring(0, 60) + '...' : content;
    setDeleteConfirm({ isOpen: true, id, snippet });
  };

  const confirmDelete = async () => {
    if (!deleteConfirm.id) return;
    setIsLoading(true);
    
    const { error: dbError } = await supabase
      .from('posts')
      .delete()
      .eq('id', deleteConfirm.id);
    
    if (dbError) {
      showNotification("Gagal menghapus postingan: " + dbError.message, 'error');
    } else {
      showNotification("Postingan dihapus");
      fetchPosts();
    }
    
    setDeleteConfirm({ isOpen: false, id: null, snippet: '' });
    setIsLoading(false);
  };

  const handleReply = async (postId: string, commentId: string) => {
    if (!replyText.trim()) return;
    
    const { error: dbError } = await supabase.from('replies').insert({
      comment_id: commentId,
      user_id: user.id,
      user_name: user.name,
      text: replyText.trim(),
      role: user.role,
      replying_to: activeReplyContext?.userName
    });

    if (dbError) {
      showNotification("Gagal membalas: " + dbError.message, 'error');
    } else {
      showNotification("Balasan terkirim");
      setReplyText('');
      setActiveReplyContext(null);
      fetchPosts();
    }
  };

  const handleAwardXP = async (type: 'REACTION' | 'COMMENT', itemId: string, targetUserName: string) => {
    setIsLoading(true);
    
    const { data: profile } = await supabase
      .from('profiles')
      .select('points, id')
      .eq('name', targetUserName)
      .single();

    if (!profile) {
      showNotification("User tidak ditemukan di sistem.", 'error');
      setIsLoading(false);
      return;
    }

    // Dynamic XP Calculation based on DB Config
    const reactionXP = xpConfig['LIKE_REWARD'] || 3;
    const commentXP = xpConfig['COMMENT_REWARD'] || 30;
    
    const xpAmount = type === 'REACTION' ? reactionXP : commentXP;
    const newPoints = (profile.points || 0) + xpAmount;

    const table = type === 'REACTION' ? 'likes' : 'comments';
    const { error: statusError } = await supabase
      .from(table)
      .update({ status: 'REWARDED' })
      .eq('id', itemId);

    if (statusError) {
      showNotification("Gagal memperbarui status reward: " + statusError.message, 'error');
      setIsLoading(false);
      return;
    }

    const { error: xpError } = await supabase
      .from('profiles')
      .update({ 
        points: newPoints,
        badge: calculateBadge(newPoints)
      })
      .eq('id', profile.id);

    if (xpError) {
      showNotification("Gagal mengirim XP: " + xpError.message, 'error');
    } else {
      showNotification(`+${xpAmount} XP berhasil dikirim ke ${targetUserName}`);
      fetchPosts();
    }
    setIsLoading(false);
  };

  const myPosts = posts.filter(p => p.author_name === user.name || user.role === UserRole.ADMIN);

  // Filter antrean reward hanya untuk yang PENDING (Like otomatis sudah REWARDED sehingga tidak muncul di sini)
  const pendingRewardItems = myPosts.flatMap(p => [
    ...p.reactions.map(r => ({ ...r, postId: p.id, type: 'REACTION' as const })),
    ...p.comments.map(c => ({ ...c, postId: p.id, type: 'COMMENT' as const, user_name: c.user_name, text: c.text }))
  ]).filter(i => i.status === 'PENDING');

  const getRewardValue = (type: string) => {
    return type === 'REACTION' ? (xpConfig['LIKE_REWARD'] || 3) : (xpConfig['COMMENT_REWARD'] || 30);
  };

  // Helper untuk mendapatkan Label Perusahaan
  const getCompanyLabel = (post: PartnerPost) => {
    if (post.role === 'ADMIN') return 'OFFICIAL PLATFORM';
    if (post.profiles?.bio) {
      const parts = post.profiles.bio.split('|');
      
      // Mengambil Index 1 (Capital Type / Kepemilikan Modal)
      // Contoh: "BUMN (Negara)" atau "Swasta Nasional"
      if (parts.length > 1) {
        const capitalType = parts[1].trim();
        
        // Filter sederhana untuk memastikan bukan URL (data legacy)
        if (!capitalType.toLowerCase().includes('http') && !capitalType.toLowerCase().includes('www')) {
           return capitalType.toUpperCase();
        }
      }
    }
    // Default jika data belum diupdate partner
    return 'VERIFIED PARTNER';
  };

  return (
    <div className="max-w-6xl mx-auto py-4 animate-in fade-in duration-700">
      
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

      {/* Delete Confirmation Modal */}
      {deleteConfirm.isOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300" onClick={() => !isLoading && setDeleteConfirm({ ...deleteConfirm, isOpen: false })}></div>
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-sm overflow-hidden relative z-10 animate-in zoom-in-95 duration-200">
            <div className="p-10 text-center">
              <div className="w-20 h-20 bg-red-50 text-id-red rounded-[2rem] flex items-center justify-center mx-auto mb-8 animate-bounce">
                <AlertTriangle size={40} />
              </div>
              <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-2">Hapus Feed?</h3>
              <p className="text-xs font-medium text-slate-400 mb-10 leading-relaxed italic">
                Anda akan menghapus postingan <span className="text-slate-900 font-black not-italic">"{deleteConfirm.snippet}"</span> secara permanen dari sistem cloud.
              </p>
              <div className="flex flex-col gap-3">
                <button 
                  onClick={confirmDelete}
                  disabled={isLoading}
                  className="w-full py-4 bg-id-red text-white text-[10px] font-black rounded-xl uppercase tracking-[0.2em] shadow-xl shadow-red-500/20 hover:bg-red-700 transition-all flex items-center justify-center gap-2"
                >
                  {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  Ya, Hapus Permanen
                </button>
                <button 
                  onClick={() => setDeleteConfirm({ ...deleteConfirm, isOpen: false })}
                  disabled={isLoading}
                  className="w-full py-4 bg-slate-50 text-slate-400 text-[10px] font-black rounded-xl uppercase tracking-[0.2em] hover:bg-slate-100 transition-all"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start mb-10 gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight leading-none">Feed Manajemen Portal</h1>
          <p className="text-xs font-medium text-slate-400">Kelola informasi ekosistem dan interaksi alumni secara cloud-sync.</p>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-lg">
          <button onClick={() => { setActiveTab('WRITE'); if(!isEditing) setNewPostContent(''); }} className={`px-6 py-2 rounded text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'WRITE' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400'}`}>
            {isEditing ? 'Mode Edit' : 'Tulis Post'}
          </button>
          <button onClick={() => setActiveTab('REACTIONS')} className={`px-6 py-2 rounded text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'REACTIONS' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400'}`}>Reward ({pendingRewardItems.length})</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-3 text-id-red animate-in slide-in-from-top-2">
              <AlertCircle size={18} />
              <p className="text-xs font-black uppercase tracking-tight">{error}</p>
            </div>
          )}

          {activeTab === 'WRITE' ? (
            <div className="bg-white rounded-xl border border-slate-100 p-8 shadow-sm relative overflow-hidden">
              {isEditing && (
                <div className="absolute top-0 left-0 w-full h-1 bg-amber-500 animate-pulse"></div>
              )}
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                  {isEditing ? 'Mengedit Postingan' : 'Postingan Baru'}
                </h3>
                {isEditing && (
                  <button onClick={cancelEdit} className="text-[10px] font-black text-id-red uppercase hover:underline">Batalkan Edit</button>
                )}
              </div>
              <textarea 
                className="w-full h-40 p-5 bg-slate-50 border border-slate-100 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:border-slate-900 transition-all resize-none mb-6"
                placeholder="Tulis update resmi untuk dilihat oleh seluruh Alumni..."
                value={newPostContent}
                onChange={(e) => setNewPostContent(e.target.value)}
              />
              <div className="flex justify-end gap-3">
                {isEditing && (
                   <button onClick={cancelEdit} className="px-6 py-3 bg-slate-100 text-slate-500 text-[10px] font-black rounded uppercase tracking-widest hover:bg-slate-200 transition-all">Batal</button>
                )}
                <button 
                  onClick={handlePost} 
                  disabled={!newPostContent.trim() || isLoading} 
                  className={`px-8 py-3 text-white text-[10px] font-black rounded uppercase tracking-widest transition-all disabled:opacity-30 shadow-lg flex items-center gap-2 ${isEditing ? 'bg-amber-600 hover:bg-amber-700' : 'bg-slate-900 hover:bg-slate-800'}`}
                >
                  {isLoading ? <Loader2 size={12} className="animate-spin" /> : (isEditing ? <Save size={12} /> : null)}
                  {isEditing ? 'Simpan Perubahan' : 'Publish Feed Official'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {myPosts.length > 0 ? myPosts.map((post) => {
                const companyLabel = getCompanyLabel(post);
                const isPartnerPost = post.role === 'PARTNER';

                return (
                  <div key={post.id} className="bg-white rounded-xl border border-slate-100 overflow-hidden shadow-sm hover:border-slate-200 transition-all relative">
                    {/* UPDATED: Badge Kanan Atas menjadi ROLE */}
                    <div className="absolute top-6 right-8 text-[8px] font-black text-slate-400 bg-slate-50 px-3 py-1 rounded-full border border-slate-200 uppercase tracking-widest">
                      {post.role}
                    </div>

                    <div className="p-8">
                      <div className="flex items-center gap-4 mb-6">
                        <div className={`w-12 h-12 ${post.avatar_bg} rounded-2xl flex items-center justify-center border border-slate-100 shadow-sm font-black text-sm text-slate-900 shrink-0`}>
                          {isPartnerPost ? <Building size={20} className="text-white" /> : <ShieldCheck size={24} className="text-id-red" />}
                        </div>
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-black text-slate-900 uppercase tracking-tight">{post.author_name}</h3>
                            {/* UPDATED: Badge samping nama menjadi KEPEMILIKAN MODAL (Capital Type) */}
                            <div className={`${isPartnerPost ? 'bg-blue-600 text-white' : 'bg-slate-900 text-white'} px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest`}>
                              {companyLabel}
                            </div>
                          </div>
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mt-1">
                            <ClockIcon size={12} />
                            Diposting pada {new Date(post.created_at).toLocaleDateString('id-ID')}
                          </span>
                        </div>
                      </div>

                      <p className="text-sm font-medium text-slate-600 leading-relaxed mb-6 whitespace-pre-wrap">{post.content}</p>
                      
                      <div className="flex items-center justify-between pt-6 border-t border-slate-50">
                        <div className="flex items-center gap-6">
                          <div className="flex items-center gap-1.5 text-id-red">
                            <Heart size={14} className="fill-id-red" />
                            <span className="text-[11px] font-black">{post.reactions.length}</span>
                          </div>
                          <button onClick={() => { setExpandedCommentsPostId(expandedCommentsPostId === post.id ? null : post.id); setActiveReplyContext(null); }} className={`flex items-center gap-1.5 transition-all ${expandedCommentsPostId === post.id ? 'text-blue-500' : 'text-slate-400'}`}>
                            <MessageSquare size={14} />
                            <span className="text-[11px] font-black">{post.comments.length}</span>
                            {expandedCommentsPostId === post.id ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                          </button>
                        </div>
                        <div className="flex items-center gap-1">
                          <button onClick={() => handleStartEdit(post)} className="p-2 text-slate-300 hover:text-blue-500 transition-colors"><Edit3 size={16} /></button>
                          <button onClick={() => openDeleteConfirm(post.id, post.content)} className="p-2 text-slate-300 hover:text-id-red transition-colors"><Trash2 size={16} /></button>
                        </div>
                      </div>
                    </div>

                    {expandedCommentsPostId === post.id && (
                      <div className="bg-slate-50 border-t border-slate-100 p-6 animate-in slide-in-from-top-2 duration-300">
                        {post.comments.length > 0 ? post.comments.map((comment) => (
                          <div key={comment.id} className="mb-6 last:mb-0 space-y-3">
                            <div className="flex gap-3 items-start">
                              <div className="w-8 h-8 bg-white border border-slate-200 rounded-lg flex items-center justify-center text-[10px] font-black text-slate-400 shrink-0">{comment.user_name.substring(0, 2).toUpperCase()}</div>
                              <div className="flex-1 bg-white p-3 rounded-xl border border-slate-200 shadow-sm relative">
                                <div className="flex justify-between items-center mb-1">
                                  <span className="text-[10px] font-black text-slate-900 uppercase">{comment.user_name}</span>
                                  <button onClick={() => { setActiveReplyContext({ commentId: comment.id, userName: comment.user_name }); setReplyText(''); }} className="text-[9px] font-black text-blue-500 uppercase flex items-center gap-1 hover:underline"><ReplyIcon size={10} /> Balas</button>
                                </div>
                                <p className="text-xs text-slate-600 italic">"{comment.text}"</p>
                              </div>
                            </div>
                          </div>
                        )) : (
                          <p className="text-center text-[10px] font-black text-slate-300 uppercase py-4">Belum ada komentar</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              }) : (
                <div className="py-20 text-center border-2 border-dashed border-slate-100 rounded-xl bg-slate-50/50">
                   <ClockIcon size={40} className="text-slate-200 mx-auto mb-4" />
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Belum ada postingan official dari Anda</p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="bg-slate-900 rounded-xl p-8 text-white sticky top-10 shadow-2xl shadow-slate-900/20">
            <h2 className="text-xs font-black uppercase tracking-[0.2em] mb-6 flex items-center gap-2"><Award size={16} className="text-id-red" /> Antrean Reward EXP (Cloud)</h2>
            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 scrollbar-hide">
              {pendingRewardItems.length > 0 ? pendingRewardItems.map((item) => (
                <div key={item.id} className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col gap-3 group hover:bg-white/10 transition-colors">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-tight block">{item.user_name}</span>
                      <span className={`text-[7px] font-black px-1.5 py-0.5 rounded uppercase tracking-widest ${item.type === 'REACTION' ? 'bg-red-500/20 text-red-400' : 'bg-blue-500/20 text-blue-400'}`}>{item.type}</span>
                    </div>
                    <button 
                      onClick={() => handleAwardXP(item.type, item.id, item.user_name)} 
                      disabled={isLoading}
                      className="px-3 py-1.5 bg-id-red text-white text-[9px] font-black rounded uppercase hover:bg-red-700 transition-all shadow-lg shadow-red-500/20 disabled:opacity-50"
                    >
                      {isLoading ? '...' : `+${getRewardValue(item.type)} XP`}
                    </button>
                  </div>
                  {item.type === 'COMMENT' && <p className="text-[10px] text-slate-400 italic">"{item.text}"</p>}
                </div>
              )) : (
                <div className="py-10 text-center opacity-30">
                  <Zap size={32} className="mx-auto mb-2" />
                  <p className="text-[9px] font-black uppercase tracking-widest text-center">Belum ada aktivitas baru yang perlu disetujui.<br/>Like Official Alumni sudah diproses otomatis.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PartnerFeedPage;
