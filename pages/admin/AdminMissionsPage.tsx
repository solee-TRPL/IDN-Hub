
import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { calculateBadge } from '../../App';
import { 
  Plus, 
  Target, 
  Trash2, 
  Edit3, 
  Search, 
  Zap, 
  X, 
  Award,
  ChevronRight,
  Filter,
  FileText,
  Save,
  ListChecks,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  AlertCircle,
  AlertTriangle,
  UploadCloud,
  LayoutList,
  ToggleLeft,
  Eye,
  Download,
  Inbox
} from 'lucide-react';

// Update Interface Question untuk mendukung variasi tipe
interface Question {
  text: string;
  type: 'BOOLEAN' | 'MULTIPLE_CHOICE' | 'UPLOAD';
  options?: string[]; // Untuk ABCD
  correctAnswer: string; // 'TRUE'/'FALSE' atau Index '0'-'3'
  timeLimit: number;
}

interface Mission {
  id: string;
  title: string;
  description: string;
  reward_type: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  status: 'OPEN' | 'COMPLETED' | 'IN_PROGRESS';
  category: string;
  questions: Question[];
}

interface Submission {
  id: string;
  mission_id: string;
  user_id: string;
  user_name: string;
  mission_title: string;
  file_url: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  created_at: string;
}

const AdminMissionsPage: React.FC = () => {
  const [missions, setMissions] = useState<Mission[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  
  const [selectedMission, setSelectedMission] = useState<Mission | null>(null);
  
  // Notification State
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  // State untuk Form Soal Baru
  const [newQuestionType, setNewQuestionType] = useState<'BOOLEAN' | 'MULTIPLE_CHOICE' | 'UPLOAD'>('BOOLEAN');
  const [newQuestion, setNewQuestion] = useState('');
  const [newCorrectAnswer, setNewCorrectAnswer] = useState<string>('TRUE');
  const [newOptions, setNewOptions] = useState<string[]>(['', '', '', '']); // A, B, C, D
  const [newTimeLimit, setNewTimeLimit] = useState<number>(10); 
  
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  
  const [isEditing, setIsEditing] = useState(false);
  const [editingMissionId, setEditingMissionId] = useState<string | null>(null);

  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; id: string | null; title: string }>({
    isOpen: false,
    id: null,
    title: ''
  });

  const [formData, setFormData] = useState<Omit<Mission, 'id' | 'questions'>>({
    title: '',
    description: '',
    reward_type: 'OTOMATIS',
    difficulty: 'EASY',
    status: 'OPEN',
    category: 'GENERAL'
  });

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const fetchMissions = async () => {
    setIsLoading(true);
    const { data, error: dbError } = await supabase
      .from('missions')
      .select('*')
      .order('created_at', { ascending: false });

    if (dbError) {
      setError('Gagal memuat misi: ' + dbError.message);
    } else if (data) {
      setMissions(data as Mission[]);
    }
    setIsLoading(false);
  };

  const fetchSubmissions = async () => {
    const { data } = await supabase
      .from('mission_submissions')
      .select('*')
      .eq('status', 'PENDING')
      .order('created_at', { ascending: true });
    
    if (data) setSubmissions(data as Submission[]);
  };

  useEffect(() => {
    fetchMissions();
    fetchSubmissions();

    const channel = supabase
      .channel('missions_admin_sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'missions' }, fetchMissions)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'mission_submissions' }, fetchSubmissions)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Reset form soal saat modal dibuka/tipe diganti
  useEffect(() => {
    if (newQuestionType === 'BOOLEAN') {
      setNewCorrectAnswer('TRUE');
    } else if (newQuestionType === 'MULTIPLE_CHOICE') {
      setNewCorrectAnswer('0'); // Default index 0 (Option A)
    } else {
      setNewCorrectAnswer('UPLOAD_DONE'); // Dummy value for upload
    }
  }, [newQuestionType]);

  const openCreateModal = () => {
    setIsEditing(false);
    setEditingMissionId(null);
    setFormData({
      title: '',
      description: '',
      reward_type: 'OTOMATIS',
      difficulty: 'EASY',
      status: 'OPEN',
      category: 'GENERAL'
    });
    setIsModalOpen(true);
  };

  const handleEdit = (mission: Mission) => {
    setIsEditing(true);
    setEditingMissionId(mission.id);
    setFormData({
      title: mission.title,
      description: mission.description,
      reward_type: mission.reward_type,
      difficulty: mission.difficulty,
      status: mission.status,
      category: mission.category
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    if (isEditing && editingMissionId) {
      const { error: dbError } = await supabase
        .from('missions')
        .update(formData)
        .eq('id', editingMissionId);

      if (dbError) {
        showNotification('Gagal memperbarui misi: ' + dbError.message, 'error');
      } else {
        showNotification('Misi berhasil diperbarui');
        setIsModalOpen(false);
        fetchMissions();
      }
    } else {
      const { error: dbError } = await supabase
        .from('missions')
        .insert({
          ...formData,
          questions: []
        });

      if (dbError) {
        showNotification('Gagal membuat misi: ' + dbError.message, 'error');
      } else {
        showNotification('Misi baru berhasil dibuat');
        setIsModalOpen(false);
        fetchMissions();
      }
    }
    setIsLoading(false);
  };

  const openDeleteConfirm = (id: string, title: string) => {
    setDeleteConfirm({ isOpen: true, id, title });
  };

  const confirmDelete = async () => {
    if (!deleteConfirm.id) return;
    setIsLoading(true);
    
    const { error: dbError } = await supabase
      .from('missions')
      .delete()
      .eq('id', deleteConfirm.id);
    
    if (dbError) {
      showNotification("Gagal menghapus misi: " + dbError.message, 'error');
    } else {
      showNotification("Misi berhasil dihapus");
      fetchMissions();
    }
    
    setDeleteConfirm({ isOpen: false, id: null, title: '' });
    setIsLoading(false);
  };

  const openQuestionManager = (mission: Mission) => {
    setSelectedMission(mission);
    setIsQuestionModalOpen(true);
    setNewQuestion('');
    setNewQuestionType('BOOLEAN');
    setNewOptions(['', '', '', '']);
  };

  const addQuestion = async () => {
    if (!selectedMission || !newQuestion.trim()) return;
    setIsLoading(true);

    const questionPayload: Question = {
      text: newQuestion.trim(),
      type: newQuestionType,
      correctAnswer: newCorrectAnswer,
      timeLimit: newTimeLimit,
      options: newQuestionType === 'MULTIPLE_CHOICE' ? newOptions : undefined
    };

    const updatedQuestions = [...selectedMission.questions, questionPayload];

    const { error: dbError } = await supabase
      .from('missions')
      .update({ questions: updatedQuestions })
      .eq('id', selectedMission.id);

    if (dbError) {
      showNotification("Gagal menambah soal: " + dbError.message, 'error');
    } else {
      showNotification("Soal berhasil ditambahkan");
      // Reset Form
      setNewQuestion('');
      setNewQuestionType('BOOLEAN');
      setNewOptions(['', '', '', '']);
      setNewTimeLimit(10); 
      setSelectedMission({ ...selectedMission, questions: updatedQuestions });
      fetchMissions();
    }
    setIsLoading(false);
  };

  const removeQuestion = async (index: number) => {
    if (!selectedMission) return;
    setIsLoading(true);

    const updatedQuestions = [...selectedMission.questions];
    updatedQuestions.splice(index, 1);

    const { error: dbError } = await supabase
      .from('missions')
      .update({ questions: updatedQuestions })
      .eq('id', selectedMission.id);

    if (dbError) {
      showNotification("Gagal menghapus soal: " + dbError.message, 'error');
    } else {
      showNotification("Soal berhasil dihapus");
      setSelectedMission({ ...selectedMission, questions: updatedQuestions });
      fetchMissions();
    }
    setIsLoading(false);
  };

  const updateOption = (index: number, value: string) => {
    const updated = [...newOptions];
    updated[index] = value;
    setNewOptions(updated);
  };

  const handleApproveSubmission = async (submission: Submission) => {
    setIsProcessing(true);
    
    // 1. Ambil detail misi untuk tahu reward XP
    const { data: mission } = await supabase.from('missions').select('difficulty').eq('id', submission.mission_id).single();
    let xpReward = 100; // Default
    if (mission) {
      if (mission.difficulty === 'MEDIUM') xpReward = 200;
      if (mission.difficulty === 'HARD') xpReward = 500;
    }

    // 2. Update status submission
    const { error: subError } = await supabase
      .from('mission_submissions')
      .update({ status: 'APPROVED' })
      .eq('id', submission.id);

    if (subError) {
      showNotification("Gagal update status submission", 'error');
      setIsProcessing(false);
      return;
    }

    // 3. Tambahkan XP ke user
    const { data: userData } = await supabase.from('profiles').select('points').eq('id', submission.user_id).single();
    if (userData) {
      const newPoints = (userData.points || 0) + xpReward;
      await supabase.from('profiles').update({
        points: newPoints,
        badge: calculateBadge(newPoints)
      }).eq('id', submission.user_id);
    }

    showNotification(`Submission disetujui. +${xpReward} XP dikirim ke user.`);
    fetchSubmissions();
    setIsProcessing(false);
  };

  const handleRejectSubmission = async (submission: Submission) => {
    if(!window.confirm("Tolak tugas ini? User harus upload ulang.")) return;
    
    setIsProcessing(true);
    const { error } = await supabase
      .from('mission_submissions')
      .update({ status: 'REJECTED' })
      .eq('id', submission.id);

    if (error) showNotification("Gagal menolak submission.", 'error');
    else {
      showNotification("Submission ditolak.");
      fetchSubmissions();
    }
    
    setIsProcessing(false);
  };

  const filteredMissions = missions.filter(m => 
    m.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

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

      {/* Modal Review Submission */}
      {isReviewModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsReviewModalOpen(false)}></div>
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-4xl overflow-hidden relative z-10 animate-in zoom-in-95 flex flex-col max-h-[90vh]">
            <div className="px-8 py-6 bg-slate-900 text-white flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
                  <Inbox size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-black uppercase tracking-tight leading-none">Review Tugas Upload</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Antrean Validasi</p>
                </div>
              </div>
              <button onClick={() => setIsReviewModalOpen(false)} className="text-slate-400 hover:text-white"><X size={20}/></button>
            </div>

            <div className="p-8 overflow-y-auto bg-slate-50 min-h-[400px]">
              {submissions.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-center">
                  <CheckCircle2 size={48} className="text-emerald-200 mb-4" />
                  <h3 className="text-slate-400 font-bold uppercase tracking-widest">Semua Tugas Telah Direview</h3>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {submissions.map((sub) => (
                    <div key={sub.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="bg-blue-50 text-blue-600 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest">{sub.user_name}</span>
                          <span className="text-[9px] font-bold text-slate-400">• {new Date(sub.created_at).toLocaleDateString()}</span>
                        </div>
                        <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight mb-2">{sub.mission_title}</h4>
                        <div className="flex items-center gap-3">
                          <div className="bg-slate-100 px-3 py-1.5 rounded-lg flex items-center gap-2">
                            <FileText size={14} className="text-slate-500" />
                            <span className="text-[10px] font-bold text-slate-600 truncate max-w-[200px]">Bukti Upload</span>
                          </div>
                          <a 
                            href="#" 
                            onClick={(e) => { e.preventDefault(); alert("Simulasi: File akan didownload."); }}
                            className="text-[10px] font-black text-blue-500 hover:underline flex items-center gap-1"
                          >
                            <Download size={12} /> Download
                          </a>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 w-full md:w-auto">
                        <button 
                          onClick={() => handleRejectSubmission(sub)}
                          disabled={isProcessing}
                          className="flex-1 md:flex-none px-6 py-3 bg-red-50 text-id-red text-[10px] font-black rounded-xl uppercase tracking-widest hover:bg-red-100 transition-all"
                        >
                          Tolak
                        </button>
                        <button 
                          onClick={() => handleApproveSubmission(sub)}
                          disabled={isProcessing}
                          className="flex-1 md:flex-none px-6 py-3 bg-emerald-500 text-white text-[10px] font-black rounded-xl uppercase tracking-widest hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20"
                        >
                          Approve (+XP)
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Custom Delete Confirm */}
      {deleteConfirm.isOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300" onClick={() => !isLoading && setDeleteConfirm({ ...deleteConfirm, isOpen: false })}></div>
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-sm overflow-hidden relative z-10 animate-in zoom-in-95 duration-200">
            <div className="p-10 text-center">
              <div className="w-20 h-20 bg-red-50 text-id-red rounded-[2rem] flex items-center justify-center mx-auto mb-8 animate-bounce">
                <AlertTriangle size={40} />
              </div>
              <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-2">Hapus Misi?</h3>
              <p className="text-xs font-medium text-slate-400 mb-10 leading-relaxed italic">
                Anda akan menghapus misi <span className="text-slate-900 font-black not-italic">"{deleteConfirm.title}"</span> secara permanen dari sistem cloud.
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

      {/* Modal Kelola Soal */}
      {isQuestionModalOpen && selectedMission && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => !isLoading && setIsQuestionModalOpen(false)}></div>
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden relative z-10 animate-in zoom-in-95 flex flex-col max-h-[90vh]">
            <div className="px-8 py-6 bg-slate-900 text-white flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
                  <ListChecks size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-black uppercase tracking-tight leading-none">Kelola Soal Misi</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{selectedMission.title}</p>
                </div>
              </div>
              <button onClick={() => !isLoading && setIsQuestionModalOpen(false)} className="text-slate-400 hover:text-white"><X size={20}/></button>
            </div>

            <div className="p-8 space-y-6 overflow-y-auto">
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-4">
                
                {/* Tipe Soal Selector */}
                <div className="flex gap-2 p-1 bg-white border border-slate-200 rounded-xl mb-2">
                  <button 
                    onClick={() => setNewQuestionType('BOOLEAN')}
                    className={`flex-1 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg flex items-center justify-center gap-2 transition-all ${newQuestionType === 'BOOLEAN' ? 'bg-slate-900 text-white' : 'text-slate-400 hover:bg-slate-50'}`}
                  >
                    <ToggleLeft size={14} /> Benar/Salah
                  </button>
                  <button 
                    onClick={() => setNewQuestionType('MULTIPLE_CHOICE')}
                    className={`flex-1 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg flex items-center justify-center gap-2 transition-all ${newQuestionType === 'MULTIPLE_CHOICE' ? 'bg-slate-900 text-white' : 'text-slate-400 hover:bg-slate-50'}`}
                  >
                    <LayoutList size={14} /> ABCD
                  </button>
                  <button 
                    onClick={() => setNewQuestionType('UPLOAD')}
                    className={`flex-1 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg flex items-center justify-center gap-2 transition-all ${newQuestionType === 'UPLOAD' ? 'bg-slate-900 text-white' : 'text-slate-400 hover:bg-slate-50'}`}
                  >
                    <UploadCloud size={14} /> Upload
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    {newQuestionType === 'UPLOAD' ? 'Instruksi Tugas' : 'Pertanyaan / Soal'}
                  </label>
                  <input 
                    disabled={isLoading}
                    value={newQuestion} 
                    onChange={e => setNewQuestion(e.target.value)} 
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:border-slate-900 outline-none text-xs font-bold text-slate-900" 
                    placeholder={newQuestionType === 'UPLOAD' ? "Contoh: Upload CV terbaru Anda dalam format PDF..." : "Ketik pertanyaan teknis..."}
                  />
                </div>
                
                {/* Dynamic Answer Section based on Type */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {newQuestionType !== 'UPLOAD' && (
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Kunci Jawaban</label>
                      
                      {newQuestionType === 'BOOLEAN' ? (
                        <div className="flex p-1 bg-slate-200 rounded-lg">
                          <button 
                            disabled={isLoading}
                            onClick={() => setNewCorrectAnswer('TRUE')}
                            className={`flex-1 py-1.5 rounded-md text-[10px] font-black uppercase transition-all flex items-center justify-center gap-1.5 ${newCorrectAnswer === 'TRUE' ? 'bg-emerald-50 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                          >
                            <CheckCircle2 size={12} /> True
                          </button>
                          <button 
                            disabled={isLoading}
                            onClick={() => setNewCorrectAnswer('FALSE')}
                            className={`flex-1 py-1.5 rounded-md text-[10px] font-black uppercase transition-all flex items-center justify-center gap-1.5 ${newCorrectAnswer === 'FALSE' ? 'bg-id-red text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                          >
                            <XCircle size={12} /> False
                          </button>
                        </div>
                      ) : (
                        <select 
                          className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:border-slate-900 outline-none text-xs font-bold text-slate-900"
                          value={newCorrectAnswer}
                          onChange={(e) => setNewCorrectAnswer(e.target.value)}
                        >
                          <option value="0">Opsi A</option>
                          <option value="1">Opsi B</option>
                          <option value="2">Opsi C</option>
                          <option value="3">Opsi D</option>
                        </select>
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Waktu (Detik)</label>
                    <div className="relative">
                      <Clock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                      <input 
                        disabled={isLoading}
                        type="number"
                        min="5"
                        max="300"
                        value={newTimeLimit} 
                        onChange={e => setNewTimeLimit(parseInt(e.target.value))} 
                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:border-slate-900 outline-none text-xs font-bold text-slate-900" 
                      />
                    </div>
                  </div>
                </div>

                {/* Multiple Choice Options Inputs */}
                {newQuestionType === 'MULTIPLE_CHOICE' && (
                  <div className="space-y-2 pt-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Pilihan Jawaban</label>
                    {newOptions.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className={`text-[10px] font-black w-4 ${newCorrectAnswer === idx.toString() ? 'text-emerald-500' : 'text-slate-300'}`}>
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <input 
                          value={opt}
                          onChange={(e) => updateOption(idx, e.target.value)}
                          placeholder={`Opsi ${String.fromCharCode(65 + idx)}`}
                          className={`flex-1 px-3 py-2 bg-white border rounded-lg text-xs font-medium focus:outline-none ${newCorrectAnswer === idx.toString() ? 'border-emerald-500 ring-1 ring-emerald-500/20' : 'border-slate-200 focus:border-slate-900'}`}
                        />
                        {newCorrectAnswer === idx.toString() && <CheckCircle2 size={14} className="text-emerald-500" />}
                      </div>
                    ))}
                  </div>
                )}
                
                <button 
                  disabled={isLoading || !newQuestion.trim()}
                  onClick={addQuestion}
                  className="w-full py-3 bg-slate-900 text-white text-[10px] font-black rounded-xl uppercase tracking-widest hover:bg-slate-800 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} strokeWidth={3} />} 
                  Tambah Soal
                </button>
              </div>

              <div className="space-y-3">
                {selectedMission.questions && selectedMission.questions.length > 0 ? selectedMission.questions.map((q, idx) => (
                  <div key={idx} className="flex items-center justify-between p-4 bg-white border border-slate-100 rounded-xl group hover:border-slate-300 transition-all shadow-sm">
                    <div className="flex items-start gap-4">
                      <div className="mt-1">
                        {q.type === 'UPLOAD' ? (
                          <div className="w-5 h-5 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
                            <UploadCloud size={12} />
                          </div>
                        ) : q.type === 'MULTIPLE_CHOICE' ? (
                          <div className="w-5 h-5 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center">
                            <LayoutList size={12} />
                          </div>
                        ) : q.correctAnswer === 'TRUE' ? (
                          <div className="w-5 h-5 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
                            <CheckCircle2 size={12} />
                          </div>
                        ) : (
                          <div className="w-5 h-5 bg-red-100 text-id-red rounded-full flex items-center justify-center">
                            <XCircle size={12} />
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <p className="text-xs font-bold text-slate-700 leading-relaxed">{q.text}</p>
                        <div className="flex items-center gap-3">
                          <span className={`text-[8px] font-black uppercase tracking-widest text-slate-400`}>
                            {q.type || 'BOOLEAN'} 
                            {q.type === 'MULTIPLE_CHOICE' && ` • Kunci: ${String.fromCharCode(65 + parseInt(q.correctAnswer))}`}
                            {q.type === 'BOOLEAN' && ` • Kunci: ${q.correctAnswer}`}
                          </span>
                          <span className="flex items-center gap-1 text-[8px] font-black text-slate-400 uppercase tracking-widest">
                            <Clock size={10} /> {q.timeLimit} Detik
                          </span>
                        </div>
                      </div>
                    </div>
                    <button onClick={() => !isLoading && removeQuestion(idx)} className="p-2 text-slate-400 hover:text-id-red transition-all">
                      <Trash2 size={14} />
                    </button>
                  </div>
                )) : (
                  <div className="py-12 text-center text-slate-300">
                    <FileText size={32} className="mx-auto mb-3 opacity-20" />
                    <p className="text-[10px] font-black uppercase tracking-widest">Belum ada soal ditambahkan</p>
                  </div>
                )}
              </div>
            </div>
            
            <div className="p-6 border-t border-slate-50 bg-slate-50 flex justify-end shrink-0">
              <button onClick={() => setIsQuestionModalOpen(false)} className="px-8 py-3 bg-slate-900 text-white text-[10px] font-black rounded-xl uppercase tracking-widest hover:bg-slate-800">Selesai</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah/Edit Misi */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => !isLoading && setIsModalOpen(false)}></div>
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-xl overflow-hidden relative z-10 animate-in zoom-in-95">
            <div className="px-8 py-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-white">
                  <Target size={20} />
                </div>
                <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">{isEditing ? 'Edit Misi' : 'Buat Misi Baru'}</h3>
              </div>
              <button onClick={() => !isLoading && setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20}/></button>
            </div>

            <form onSubmit={handleSave} className="p-8 space-y-6">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Judul Misi</label>
                <input required value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-slate-900 outline-none text-xs font-bold text-slate-900" placeholder="Contoh: Lab OSPF Multi-Area" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Kategori</label>
                  <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-slate-900 outline-none text-xs font-bold text-slate-900 uppercase tracking-widest">
                    <option>NETWORKING</option>
                    <option>DEVELOPMENT</option>
                    <option>SECURITY</option>
                    <option>COMMUNITY</option>
                    <option>CONTENT</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Kesulitan</label>
                  <select value={formData.difficulty} onChange={e => setFormData({...formData, difficulty: e.target.value as any})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-slate-900 outline-none text-xs font-bold text-slate-900 uppercase tracking-widest">
                    <option value="EASY">EASY</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HARD">HARD</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Status Awal</label>
                  <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value as any})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-slate-900 outline-none text-xs font-bold text-slate-900 uppercase tracking-widest">
                    <option value="OPEN">OPEN</option>
                    <option value="IN_PROGRESS">IN PROGRESS</option>
                  </select>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl flex items-center gap-3 border border-slate-100 opacity-60">
                   <Zap size={14} className="text-id-red" />
                   <div className="flex flex-col">
                     <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Hadiah XP</span>
                     <span className="text-[10px] font-black text-slate-900 uppercase">Otomatis Terisi</span>
                   </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Deskripsi Misi</label>
                <textarea required rows={3} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-slate-900 outline-none text-xs font-bold text-slate-900 resize-none" placeholder="Jelaskan apa yang harus dilakukan alumni..." />
              </div>

              <button type="submit" disabled={isLoading} className="w-full py-4 bg-slate-900 text-white text-[10px] font-black rounded-xl uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 flex justify-center items-center">
                {isLoading ? <Loader2 size={16} className="animate-spin" /> : (isEditing ? 'Simpan Perubahan' : 'Publish Misi')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-slate-900 tracking-tight leading-none uppercase">Kelola Misi Alumni</h1>
          <p className="text-sm font-medium text-slate-400 italic">Buat tantangan teknis untuk memvalidasi kompetensi para talenta.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full lg:w-auto">
          {submissions.length > 0 && (
            <button 
              onClick={() => setIsReviewModalOpen(true)}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3.5 bg-blue-50 text-blue-600 text-[10px] font-black rounded-xl border border-blue-100 hover:bg-blue-100 transition-all uppercase tracking-widest shrink-0 animate-pulse"
            >
              <Inbox size={16} />
              Review Tugas ({submissions.length})
            </button>
          )}
          <div className="relative w-full sm:w-64 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Cari misi..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:border-id-red outline-none transition-all shadow-sm"
            />
          </div>
          <button 
            onClick={openCreateModal}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3.5 bg-slate-900 text-white text-[10px] font-black rounded-xl shadow-xl shadow-slate-900/10 hover:bg-slate-800 transition-all uppercase tracking-widest active:scale-95 shrink-0"
          >
            <Plus size={16} strokeWidth={3} />
            Buat Misi
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-3 text-id-red">
          <AlertCircle size={18} />
          <p className="text-xs font-black uppercase tracking-tight">{error}</p>
        </div>
      )}

      {/* Table List */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-50 bg-slate-50/50">
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Judul & Kategori</th>
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Kesulitan</th>
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Hadiah Maks</th>
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Soal</th>
                <th className="px-8 py-5 text-right text-[9px] font-black text-slate-400 uppercase tracking-widest">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {isLoading && missions.length === 0 ? (
                 <tr>
                    <td colSpan={5} className="py-20 text-center">
                      <Loader2 size={32} className="text-slate-200 mx-auto animate-spin" />
                    </td>
                 </tr>
              ) : filteredMissions.map(mission => {
                const autoRewardValue = (mission.questions?.length || 0) * 100;
                return (
                  <tr key={mission.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex flex-col gap-1">
                        <span className="text-sm font-black text-slate-900 tracking-tight">{mission.title}</span>
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{mission.category}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className={`px-2 py-0.5 text-[9px] font-black rounded uppercase tracking-widest border ${
                        mission.difficulty === 'HARD' ? 'bg-red-50 text-id-red border-id-red/20' :
                        mission.difficulty === 'MEDIUM' ? 'bg-amber-50 text-amber-600 border-amber-500/20' :
                        'bg-emerald-50 text-emerald-600 border-emerald-500/20'
                      }`}>
                        {mission.difficulty}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-1.5">
                        <Zap size={12} className="text-id-red fill-id-red" />
                        <span className="text-sm font-black text-slate-900">+{autoRewardValue.toLocaleString()} XP</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-1.5">
                        <FileText size={12} className="text-slate-400" />
                        <span className="text-xs font-bold text-slate-600">{mission.questions?.length || 0} Soal</span>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-2 transition-opacity">
                        <button 
                          onClick={() => openQuestionManager(mission)}
                          className="p-2 text-slate-400 hover:text-emerald-500 transition-colors"
                          title="Kelola Soal Misi"
                        >
                          <ListChecks size={16} />
                        </button>
                        <button 
                          onClick={() => handleEdit(mission)}
                          className="p-2 text-slate-400 hover:text-blue-500 transition-colors"
                          title="Edit Misi"
                        >
                          <Edit3 size={16} />
                        </button>
                        <button 
                          onClick={() => openDeleteConfirm(mission.id, mission.title)} 
                          className="p-2 text-slate-400 hover:text-id-red transition-colors"
                          title="Hapus Misi"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredMissions.length === 0 && !isLoading && (
                <tr>
                  <td colSpan={5} className="py-20 text-center">
                    <Target size={40} className="text-slate-100 mx-auto mb-4" />
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Belum ada misi yang dibuat</p>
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

export default AdminMissionsPage;
