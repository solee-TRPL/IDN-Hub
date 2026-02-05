
import React, { useState, useEffect, useRef } from 'react';
import { User, UserRole } from '../../types';
import { supabase } from '../../lib/supabase';
import { calculateBadge } from '../../App';
import { 
  Heart, 
  MessageCircle, 
  Send, 
  ShieldCheck, 
  Globe, 
  MoreVertical, 
  Smile, 
  Paperclip, 
  CheckCheck, 
  Building,
  Edit2,
  Trash2,
  X,
  AlertTriangle,
  Loader2,
  CheckCircle2
} from 'lucide-react';

interface Reply {
  id: string;
  comment_id: string;
  user_name: string;
  text: string;
  role: string;
  replying_to?: string;
  created_at: string;
}

interface Comment {
  id: string;
  post_id: string;
  user_name: string;
  text: string;
  created_at: string;
  status?: string;
  replies?: Reply[];
}

interface Post {
  id: string;
  author_id: string;
  author_name: string;
  role: string;
  content: string;
  type: 'OFFICIAL' | 'GENERAL';
  avatar_bg: string;
  badge_color: string;
  created_at: string;
  likes_count: number;
  has_liked: boolean;
  comments: Comment[];
  profiles?: {
    bio: string;
  };
}

const CommunityPage: React.FC<{ user: User }> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'OFFICIAL' | 'GENERAL'>('OFFICIAL');
  const [posts, setPosts] = useState<Post[]>([]);
  const [newPostContent, setNewPostContent] = useState('');
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [activeCommentId, setActiveCommentId] = useState<string | null>(null);
  
  // Edit & Delete State
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; postId: string | null }>({
    isOpen: false,
    postId: null
  });
  const [isProcessing, setIsProcessing] = useState(false);

  // Notification State
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  // XP Config Cache
  const [likeXpReward, setLikeXpReward] = useState(3);

  const chatEndRef = useRef<HTMLDivElement>(null);

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // Fetch XP Config on Mount
  useEffect(() => {
    const fetchXpConfig = async () => {
      const { data } = await supabase
        .from('xp_config')
        .select('value')
        .eq('key', 'LIKE_REWARD')
        .single();
      
      if (data) setLikeXpReward(data.value);
    };
    fetchXpConfig();
  }, []);

  const fetchPosts = async () => {
    // Modified query to fetch profile bio for company type extraction
    const { data: postsData, error: postsError } = await supabase
      .from('posts')
      .select(`
        *,
        profiles:author_id ( bio ),
        comments (*, replies (*)),
        likes (user_name)
      `)
      .order('created_at', { ascending: true });

    if (postsError) {
      console.error(postsError);
      return;
    }

    const formattedPosts = postsData.map((p: any) => ({
      ...p,
      likes_count: p.likes?.length || 0,
      has_liked: p.likes?.some((l: any) => l.user_name === user.name),
      comments: p.comments || [],
      profiles: p.profiles
    }));

    setPosts(formattedPosts);
  };

  useEffect(() => {
    fetchPosts();

    const postsSubscription = supabase
      .channel('community_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, fetchPosts)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comments' }, fetchPosts)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'replies' }, fetchPosts)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'likes' }, fetchPosts)
      .subscribe();

    return () => {
      supabase.removeChannel(postsSubscription);
    };
  }, [user.name]);

  useEffect(() => {
    if (activeTab === 'GENERAL' && !editingPostId) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [posts, activeTab, editingPostId]);

  const handleCreatePost = async () => {
    if (!newPostContent.trim()) return;
    setIsProcessing(true);
    
    if (editingPostId) {
      // Logic Update Post
      const { error } = await supabase
        .from('posts')
        .update({ content: newPostContent.trim() })
        .eq('id', editingPostId);

      if (!error) {
        showNotification("Pesan berhasil diedit");
        setEditingPostId(null);
        setNewPostContent('');
      } else {
        showNotification("Gagal mengupdate pesan: " + error.message, 'error');
      }
    } else {
      // Logic Create Post
      const { error } = await supabase.from('posts').insert({
        author_id: user.id,
        author_name: user.name,
        role: user.role,
        content: newPostContent.trim(),
        type: 'GENERAL',
        avatar_bg: user.role === UserRole.ALUMNI ? 'bg-slate-100' : 'bg-slate-900',
        badge_color: user.role === UserRole.ADMIN ? 'bg-slate-900' : (user.role === UserRole.PARTNER ? 'bg-blue-600' : 'bg-slate-400')
      });

      if (!error) {
        setNewPostContent('');
        // showNotification("Pesan terkirim"); // Optional, maybe too noisy for chat
      } else {
        showNotification("Gagal mengirim pesan: " + error.message, 'error');
      }
    }
    setIsProcessing(false);
  };

  const handleEditClick = (post: Post) => {
    setEditingPostId(post.id);
    setNewPostContent(post.content);
  };

  const cancelEdit = () => {
    setEditingPostId(null);
    setNewPostContent('');
  };

  const confirmDelete = (postId: string) => {
    setDeleteModal({ isOpen: true, postId });
  };

  const handleDeletePost = async () => {
    if (!deleteModal.postId) return;
    setIsProcessing(true);

    const { error } = await supabase
      .from('posts')
      .delete()
      .eq('id', deleteModal.postId);

    if (error) {
      showNotification("Gagal menghapus pesan: " + error.message, 'error');
    } else {
      showNotification("Pesan dihapus");
    }

    setIsProcessing(false);
    setDeleteModal({ isOpen: false, postId: null });
  };

  const handleLike = async (postId: string) => {
    const post = posts.find(p => p.id === postId);
    if (!post || post.has_liked) return;

    const isOfficial = post.type === 'OFFICIAL';
    const isAlumni = user.role === UserRole.ALUMNI;

    // 1. Simpan Like ke Database
    const { error: likeError } = await supabase.from('likes').insert({
      post_id: postId,
      user_id: user.id,
      user_name: user.name,
      status: (isOfficial && isAlumni) ? 'REWARDED' : 'PENDING'
    });

    if (likeError) return;

    // 2. Logika EXP Otomatis (Dynamic Value) jika Alumni like Post Official
    if (isOfficial && isAlumni) {
      const newPoints = user.points + likeXpReward; // Use dynamic value
      await supabase.from('profiles').update({
        points: newPoints,
        badge: calculateBadge(newPoints)
      }).eq('id', user.id);
    }
  };

  const handleAddComment = async (postId: string) => {
    const text = commentInputs[postId];
    if (!text || !text.trim()) return;

    const { error } = await supabase.from('comments').insert({
      post_id: postId,
      user_id: user.id,
      user_name: user.name,
      text: text.trim(),
      status: 'PENDING' 
    });

    if (!error) {
      setCommentInputs({ ...commentInputs, [postId]: '' });
      showNotification("Komentar terkirim");
    }
  };

  const getTimeLabel = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getFullDateLabel = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  // Helper untuk mendapatkan Label Perusahaan dari BIO
  const getCompanyLabel = (post: Post) => {
    if (post.role === 'ADMIN') return 'OFFICIAL PLATFORM';
    if (post.profiles?.bio) {
      // Format bio di DB (dari CompanyInfoPage): Industry | CapitalType | Size | About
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

  const filteredPosts = posts.filter(p => p.type === activeTab);
  const officialPosts = [...posts].filter(p => p.type === 'OFFICIAL').reverse();

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-120px)] flex flex-col animate-in fade-in duration-700">
      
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
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => !isProcessing && setDeleteModal({ ...deleteModal, isOpen: false })}></div>
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-sm overflow-hidden relative z-10 animate-in zoom-in-95 duration-200">
            <div className="p-8 text-center">
              <div className="w-16 h-16 bg-red-50 text-id-red rounded-2xl flex items-center justify-center mx-auto mb-6">
                <AlertTriangle size={32} />
              </div>
              <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight mb-2">Hapus Pesan?</h3>
              <p className="text-xs font-medium text-slate-400 mb-8 leading-relaxed">
                Pesan ini akan dihapus secara permanen dari forum komunitas.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => setDeleteModal({ ...deleteModal, isOpen: false })} 
                  disabled={isProcessing}
                  className="py-3.5 bg-slate-50 text-slate-400 text-[10px] font-black rounded-xl uppercase tracking-widest hover:bg-slate-100 transition-all"
                >
                  Batal
                </button>
                <button 
                  onClick={handleDeletePost} 
                  disabled={isProcessing}
                  className="py-3.5 bg-id-red text-white text-[10px] font-black rounded-xl uppercase tracking-widest shadow-lg shadow-red-500/20 hover:bg-red-700 transition-all flex items-center justify-center gap-2"
                >
                  {isProcessing ? <Loader2 size={14} className="animate-spin" /> : 'Ya, Hapus'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-center mb-4 gap-4 px-2 shrink-0">
        <div className="flex bg-slate-100 p-1 rounded-xl shadow-sm w-full md:w-auto">
          <button 
            onClick={() => setActiveTab('OFFICIAL')}
            className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'OFFICIAL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400'}`}
          >
            <ShieldCheck size={14} /> Official
          </button>
          
          {user.role !== UserRole.PARTNER && (
            <button 
              onClick={() => setActiveTab('GENERAL')}
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'GENERAL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400'}`}
            >
              <Globe size={14} /> Open Forum
            </button>
          )}
        </div>
        <div className="hidden md:flex flex-col items-end">
           <span className="text-[10px] font-black text-slate-900 uppercase tracking-tight">Community Ecosystem</span>
           <span className="text-[8px] font-bold text-slate-900 uppercase tracking-widest">ID-Networks Talent Portal</span>
        </div>
      </div>

      {activeTab === 'GENERAL' ? (
        <div className="flex-1 bg-[#efeae2] rounded-[2rem] border border-slate-200 shadow-inner overflow-hidden flex flex-col relative">
          <div className="bg-white/80 backdrop-blur-md px-6 py-3 border-b border-slate-200 flex items-center justify-between shrink-0 z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-id-red rounded-full flex items-center justify-center text-white shadow-md">
                <Globe size={20} />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-black text-slate-900 tracking-tight">Open Forum Alumni</span>
                <span className="text-[9px] font-bold text-emerald-600 uppercase tracking-widest flex items-center gap-1">
                   <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                   Real-time Interaction
                </span>
              </div>
            </div>
            <button className="text-slate-400 hover:text-slate-600 transition-colors">
              <MoreVertical size={20} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4 scroll-smooth">
            <div className="flex justify-center mb-6">
              <span className="px-3 py-1 bg-white/60 backdrop-blur-sm rounded-lg text-[9px] font-black text-slate-500 uppercase tracking-widest shadow-sm">
                Hari Ini
              </span>
            </div>

            {filteredPosts.map((post) => {
              const isMe = post.author_name === user.name;
              const isAdmin = user.role === UserRole.ADMIN;
              const isEditable = isMe || isAdmin;

              return (
                <div key={post.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} group relative`}>
                  
                  <div className={`max-w-[85%] md:max-w-[70%] relative px-4 py-2.5 rounded-2xl shadow-sm group-hover:shadow-md transition-all ${
                    isMe 
                    ? 'bg-[#d9fdd3] text-slate-800 rounded-tr-none' 
                    : 'bg-white text-slate-800 rounded-tl-none border border-slate-100'
                  }`}>
                    {!isMe && (
                      <span className="block text-[10px] font-black text-id-red uppercase tracking-tight mb-0.5">
                        {post.author_name}
                      </span>
                    )}
                    <p className="text-xs font-medium leading-relaxed whitespace-pre-wrap">{post.content}</p>
                    <div className="flex items-center justify-end gap-1 mt-1">
                      <span className="text-[8px] font-bold text-slate-400 uppercase">
                        {getTimeLabel(post.created_at)}
                      </span>
                      {isMe && <CheckCheck size={12} className="text-blue-500" />}
                    </div>

                    {/* Action Buttons for Author/Admin */}
                    {isEditable && (
                      <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2 flex gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all z-20">
                        {isMe && (
                          <button 
                            onClick={() => handleEditClick(post)} 
                            className="bg-white border border-slate-200 p-1.5 rounded-full shadow-sm text-slate-400 hover:text-blue-500 hover:border-blue-200"
                            title="Edit"
                          >
                            <Edit2 size={12} />
                          </button>
                        )}
                        <button 
                          onClick={() => confirmDelete(post.id)}
                          className="bg-white border border-slate-200 p-1.5 rounded-full shadow-sm text-slate-400 hover:text-id-red hover:border-red-200"
                          title="Hapus"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    )}
                  </div>
                  
                  <button 
                    onClick={() => handleLike(post.id)}
                    className={`mt-1 flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9px] font-black transition-all ${
                      post.has_liked ? 'bg-red-50 border-red-100 text-id-red' : 'bg-white border-slate-100 text-slate-300 opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    <Heart size={10} className={post.has_liked ? "fill-id-red" : ""} />
                    {post.likes_count > 0 && post.likes_count}
                  </button>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>

          {/* Input Area */}
          <div className="bg-white/80 backdrop-blur-md p-4 shrink-0 border-t border-slate-200 relative">
            
            {/* Edit Indicator */}
            {editingPostId && (
              <div className="absolute -top-10 left-4 right-4 bg-amber-50 border border-amber-200 text-amber-700 px-4 py-2 rounded-t-xl flex justify-between items-center text-[10px] font-bold shadow-sm">
                <span className="flex items-center gap-2"><Edit2 size={12} /> Sedang mengedit pesan...</span>
                <button onClick={cancelEdit} className="hover:text-amber-900"><X size={14} /></button>
              </div>
            )}

            <div className="flex items-center gap-3">
              <button className="text-slate-400 hover:text-id-red transition-colors p-1">
                <Smile size={24} />
              </button>
              <button className="text-slate-400 hover:text-id-red transition-colors p-1">
                <Paperclip size={22} />
              </button>
              <div className="flex-1 relative">
                <input 
                  type="text"
                  placeholder={editingPostId ? "Edit pesan Anda..." : "Ketik pesan..."}
                  value={newPostContent}
                  onChange={(e) => setNewPostContent(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !isProcessing && handleCreatePost()}
                  className={`w-full bg-white border rounded-full px-6 py-3 text-sm font-medium text-slate-900 focus:outline-none transition-all shadow-sm ${editingPostId ? 'border-amber-300 ring-2 ring-amber-100' : 'border-slate-200 focus:border-id-red'}`}
                  autoFocus={!!editingPostId}
                />
              </div>
              <button 
                onClick={handleCreatePost}
                disabled={!newPostContent.trim() || isProcessing}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all shadow-lg ${
                  newPostContent.trim() 
                    ? (editingPostId ? 'bg-amber-500 text-white hover:bg-amber-600 scale-105' : 'bg-id-red text-white hover:bg-red-700 scale-105')
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                {isProcessing ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : editingPostId ? (
                  <CheckCheck size={20} />
                ) : (
                  <Send size={20} className="translate-x-0.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto space-y-6 px-2 pb-10">
          {officialPosts.length > 0 ? officialPosts.map((post) => {
            const companyLabel = getCompanyLabel(post);
            const isPartnerPost = post.role === 'PARTNER';

            return (
              <div key={post.id} className="bg-white rounded-3xl p-8 border border-red-50 shadow-sm relative group hover:border-red-100 transition-all">
                {/* UPDATED: Badge Kanan Atas menjadi ROLE */}
                <div className="absolute top-6 right-8 text-[8px] font-black text-id-red bg-red-50 px-3 py-1 rounded-full border border-red-100 uppercase tracking-widest">
                  {post.role}
                </div>
                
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
                    <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] mt-1">
                      {getFullDateLabel(post.created_at)}
                    </p>
                  </div>
                </div>

                <div className="mb-8">
                  <p className="text-[14px] leading-relaxed font-medium text-slate-700 whitespace-pre-wrap">
                    {post.content}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-6 border-t border-slate-50">
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={() => handleLike(post.id)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all ${
                        post.has_liked ? 'bg-red-50 border-red-100 text-id-red' : 'bg-slate-50 border-slate-100 text-slate-400 hover:text-id-red'
                      }`}
                    >
                      <Heart size={16} className={post.has_liked ? "fill-id-red" : ""} />
                      <span className="text-xs font-black">{post.likes_count}</span>
                    </button>
                    
                    <button 
                      onClick={() => setActiveCommentId(activeCommentId === post.id ? null : post.id)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all ${activeCommentId === post.id ? 'bg-blue-50 border-blue-100 text-[#0088cc]' : 'bg-slate-50 border-slate-100 text-slate-400 hover:text-[#0088cc]'}`}
                    >
                      <MessageCircle size={16} />
                      <span className="text-xs font-black">{post.comments.length}</span>
                    </button>
                  </div>
                </div>

                {activeCommentId === post.id && (
                  <div className="mt-6 pt-6 border-t border-slate-50 animate-in slide-in-from-top-2">
                    <div className="space-y-4 mb-6">
                      {post.comments.map((comment) => (
                        <div key={comment.id} className="flex gap-3">
                          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 text-[9px] font-black text-slate-400 border border-slate-200">
                            {comment.user_name.substring(0, 2).toUpperCase()}
                          </div>
                          <div className="flex-1 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-[10px] font-black text-slate-900 uppercase">{comment.user_name}</span>
                              <span className="text-[8px] font-bold text-slate-400 uppercase">{getTimeLabel(comment.created_at)}</span>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed font-medium italic">"{comment.text}"</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center gap-3">
                      <input 
                        type="text" 
                        placeholder="Tulis komentar..." 
                        className="flex-1 bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-200 transition-all shadow-sm"
                        value={commentInputs[post.id] || ''}
                        onChange={(e) => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddComment(post.id)}
                      />
                      <button 
                        onClick={() => handleAddComment(post.id)}
                        className="p-3 bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-all disabled:opacity-30"
                        disabled={!commentInputs[post.id]?.trim()}
                      >
                        <Send size={18} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          }) : (
            <div className="py-20 flex flex-col items-center justify-center text-center bg-white rounded-[2.5rem] border border-slate-100 border-dashed">
              <ShieldCheck size={64} className="text-slate-100 mb-4" />
              <p className="text-xs font-black text-slate-400 uppercase tracking-widest italic">Belum ada pembaruan resmi</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CommunityPage;
