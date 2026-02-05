
import React, { useState, useEffect, useRef } from 'react';
import { Target, Zap, ChevronRight, Award, Trophy, Clock, X, CheckCircle2, XCircle, AlertCircle, FileText, Loader2, UploadCloud, Check } from 'lucide-react';
import { User } from '../../types';
import { supabase } from '../../lib/supabase';
import { calculateBadge } from '../../App';

interface Question {
  text: string;
  type?: 'BOOLEAN' | 'MULTIPLE_CHOICE' | 'UPLOAD';
  options?: string[];
  correctAnswer: string;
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
  mission_id: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

const MissionsPage: React.FC<{ user: User, setUser: React.Dispatch<React.SetStateAction<User | null>> }> = ({ user, setUser }) => {
  const [missions, setMissions] = useState<Mission[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [activeMission, setActiveMission] = useState<Mission | null>(null);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  
  // Jawaban bisa berupa string ('TRUE'/'FALSE', index '0'-'3', atau 'UPLOAD_DONE')
  const [userAnswers, setUserAnswers] = useState<Record<number, string | null>>({});
  
  const [quizResult, setQuizResult] = useState<{ correct: number; wrong: number; timeout: number; totalXP: number } | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  // State khusus upload
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadComplete, setUploadComplete] = useState(false);

  const timerRef = useRef<any>(null);

  const fetchMissions = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('missions')
      .select('*')
      .order('created_at', { ascending: false });

    if (data) {
      setMissions(data as Mission[]);
    }
    
    // Fetch Submissions status
    const { data: subData } = await supabase
      .from('mission_submissions')
      .select('mission_id, status')
      .eq('user_id', user.id);
      
    if (subData) {
      setSubmissions(subData as Submission[]);
    }

    setIsLoading(false);
  };

  useEffect(() => {
    fetchMissions();

    const channel = supabase
      .channel('missions_public_sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'missions' }, fetchMissions)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'mission_submissions', filter: `user_id=eq.${user.id}` }, fetchMissions)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [user.id]);

  useEffect(() => {
    if (activeMission && !quizResult && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && activeMission && !quizResult) {
      handleTimeout();
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timeLeft, activeMission, quizResult]);

  const handleTimeout = () => {
    const updatedAnswers = { ...userAnswers, [currentQuestionIdx]: null };
    setUserAnswers(updatedAnswers);
    proceedToNext(updatedAnswers);
  };

  const startMission = (mission: Mission) => {
    // Cek apakah sudah ada submission pending
    const sub = submissions.find(s => s.mission_id === mission.id);
    if (sub && sub.status === 'PENDING') {
      alert("Tugas Anda sedang direview oleh admin.");
      return;
    }
    if (sub && sub.status === 'APPROVED') {
      alert("Anda sudah menyelesaikan misi ini.");
      return;
    }

    if (!mission.questions || mission.questions.length === 0) {
      alert('Misi ini belum memiliki soal dari Admin.');
      return;
    }
    setActiveMission(mission);
    setCurrentQuestionIdx(0);
    setTimeLeft(mission.questions[0].timeLimit || 10);
    setUserAnswers({});
    setQuizResult(null);
    setUploadComplete(false);
  };

  const proceedToNext = (answers: Record<number, string | null>) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setUploadComplete(false);

    if (currentQuestionIdx < (activeMission?.questions.length || 0) - 1) {
      setTimeout(() => {
        const nextIdx = currentQuestionIdx + 1;
        setCurrentQuestionIdx(nextIdx);
        setTimeLeft(activeMission?.questions[nextIdx].timeLimit || 10);
      }, 500);
    } else {
      finishQuiz(answers);
    }
  };

  const handleAnswer = (answer: string) => {
    if (userAnswers[currentQuestionIdx] !== undefined) return;
    
    const updatedAnswers = { ...userAnswers, [currentQuestionIdx]: answer };
    setUserAnswers(updatedAnswers);
    proceedToNext(updatedAnswers);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadingFile(true);
      // Simulasi upload process
      setTimeout(() => {
        setUploadingFile(false);
        setUploadComplete(true);
      }, 1500);
    }
  };

  const submitUploadTask = async () => {
    if (!activeMission) return;
    setIsUpdating(true);

    // Kirim ke tabel submissions
    const { error } = await supabase.from('mission_submissions').insert({
      mission_id: activeMission.id,
      user_id: user.id,
      user_name: user.name,
      mission_title: activeMission.title,
      file_url: "https://simulated-bucket.com/file.pdf", // Simulasi URL
      status: 'PENDING'
    });

    if (error) {
      alert("Gagal mengirim tugas: " + error.message);
    } else {
      // Tutup modal dan refresh
      closeQuiz();
      fetchMissions();
      alert("Tugas berhasil dikirim! Menunggu approval admin untuk mendapatkan XP.");
    }
    setIsUpdating(false);
  };

  const finishQuiz = async (finalAnswers: Record<number, string | null>) => {
    if (!activeMission) return;

    let correctCount = 0;
    let wrongCount = 0;
    let timeoutCount = 0;
    let hasUpload = false;

    activeMission.questions.forEach((q, idx) => {
      const ans = finalAnswers[idx];
      const type = q.type || 'BOOLEAN';

      if (type === 'UPLOAD') {
        hasUpload = true;
        // Upload logic handled separately, but count as correct in result view for now or pending
      } else if (ans === null) {
        timeoutCount++;
      } else {
        if (ans === q.correctAnswer) {
          correctCount++;
        } else {
          wrongCount++;
        }
      }
    });

    // Jika ada upload task, logic finish beda: submit ke DB
    if (hasUpload) {
      submitUploadTask();
      return; 
    }

    const earnedXP = (correctCount * 100) - ((wrongCount + timeoutCount) * 50);
    const finalEarnedXP = earnedXP < 0 ? 0 : earnedXP;
    
    setQuizResult({ correct: correctCount, wrong: wrongCount, timeout: timeoutCount, totalXP: finalEarnedXP });

    if (finalEarnedXP > 0 && user.id && !user.id.startsWith('dummy')) {
      setIsUpdating(true);
      const newTotalPoints = user.points + finalEarnedXP;
      const newBadge = calculateBadge(newTotalPoints);

      let updatedSubskills = { ...(user.subskillProgress || {}) };
      if (correctCount === activeMission.questions.length) {
        // ... (existing skill logic)
      }

      const { error } = await supabase
        .from('profiles')
        .update({ 
          points: newTotalPoints,
          badge: newBadge,
          subskill_progress: updatedSubskills
        })
        .eq('id', user.id);
      
      if (!error) {
        setUser(prev => {
          if (!prev) return null;
          return { 
            ...prev, 
            points: newTotalPoints,
            badge: newBadge,
            subskillProgress: updatedSubskills
          };
        });
      }
      setIsUpdating(false);
    }
  };

  const closeQuiz = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setActiveMission(null);
    setQuizResult(null);
    setUploadComplete(false);
  };

  const renderQuestionInput = (question: Question) => {
    const type = question.type || 'BOOLEAN';

    if (type === 'UPLOAD') {
      return (
        <div className="flex flex-col items-center gap-6 w-full">
          <div className={`w-full h-40 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center relative transition-all ${uploadComplete ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 bg-slate-50'}`}>
            <input 
              type="file" 
              className="absolute inset-0 opacity-0 cursor-pointer" 
              onChange={handleFileUpload}
              disabled={uploadingFile || uploadComplete}
            />
            {uploadingFile ? (
              <div className="flex flex-col items-center text-slate-400">
                <Loader2 className="animate-spin mb-2" size={32} />
                <span className="text-[10px] font-black uppercase tracking-widest">Mengunggah...</span>
              </div>
            ) : uploadComplete ? (
              <div className="flex flex-col items-center text-emerald-600">
                <CheckCircle2 size={40} className="mb-2" />
                <span className="text-xs font-black uppercase tracking-widest">File Terunggah</span>
              </div>
            ) : (
              <div className="flex flex-col items-center text-slate-400">
                <UploadCloud size={40} className="mb-2" />
                <span className="text-[10px] font-black uppercase tracking-widest">Klik atau Drag File</span>
                <span className="text-[9px] font-medium mt-1">PDF / JPG / PNG (Max 5MB)</span>
              </div>
            )}
          </div>
          
          {uploadComplete && (
            <button 
              onClick={() => handleAnswer('UPLOAD_DONE')} 
              className="w-full py-4 bg-slate-900 text-white text-[10px] font-black rounded-xl uppercase tracking-widest hover:bg-slate-800 transition-all flex items-center justify-center gap-2 animate-in slide-in-from-bottom-2"
            >
              Kirim Tugas <Check size={16} />
            </button>
          )}
        </div>
      );
    }

    if (type === 'MULTIPLE_CHOICE') {
      return (
        <div className="grid grid-cols-1 gap-3 w-full">
          {question.options?.map((opt, idx) => (
            <button 
              key={idx}
              onClick={() => handleAnswer(idx.toString())}
              disabled={userAnswers[currentQuestionIdx] !== undefined}
              className={`p-4 rounded-xl border-2 flex items-center gap-4 text-left transition-all ${
                userAnswers[currentQuestionIdx] === idx.toString() 
                  ? 'border-slate-900 bg-slate-900 text-white' 
                  : 'border-slate-100 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                userAnswers[currentQuestionIdx] === idx.toString() ? 'bg-white text-slate-900' : 'bg-slate-100 text-slate-400'
              }`}>
                {String.fromCharCode(65 + idx)}
              </div>
              <span className="text-xs font-bold">{opt}</span>
            </button>
          ))}
        </div>
      );
    }

    // Default: BOOLEAN
    return (
      <div className="grid grid-cols-2 gap-4 w-full">
        <button 
          onClick={() => handleAnswer('TRUE')}
          disabled={userAnswers[currentQuestionIdx] !== undefined}
          className={`py-6 rounded-2xl border-2 flex flex-col items-center justify-center gap-3 transition-all ${
            userAnswers[currentQuestionIdx] === 'TRUE' 
            ? 'border-emerald-500 bg-emerald-50 text-emerald-600' 
            : 'border-slate-100 bg-slate-50 text-slate-400 hover:border-emerald-200 hover:bg-emerald-50/30'
          }`}
        >
          <CheckCircle2 size={32} />
          <span className="text-xs font-black uppercase tracking-widest">Benar / True</span>
        </button>
        <button 
          onClick={() => handleAnswer('FALSE')}
          disabled={userAnswers[currentQuestionIdx] !== undefined}
          className={`py-6 rounded-2xl border-2 flex flex-col items-center justify-center gap-3 transition-all ${
            userAnswers[currentQuestionIdx] === 'FALSE' 
            ? 'border-id-red bg-red-50 text-id-red' 
            : 'border-slate-100 bg-slate-50 text-slate-400 hover:border-red-200 hover:bg-red-50/30'
          }`}
        >
          <XCircle size={32} />
          <span className="text-xs font-black uppercase tracking-widest">Salah / False</span>
        </button>
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto py-4 animate-in fade-in duration-700">
      {activeMission && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-md" onClick={closeQuiz}></div>
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-2xl overflow-hidden relative z-10 animate-in zoom-in-95 flex flex-col max-h-[90vh]">
            
            {!quizResult ? (
              <>
                <div className="px-10 py-8 bg-slate-900 text-white flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-id-red rounded-2xl flex items-center justify-center shadow-lg shadow-red-500/20">
                      <Target size={24} />
                    </div>
                    <div>
                      <h3 className="text-lg font-black uppercase tracking-tight leading-none">{activeMission.title}</h3>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1.5">
                        Tugas {currentQuestionIdx + 1} dari {activeMission.questions.length}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-colors ${timeLeft <= 5 ? 'bg-red-500/10 border-red-500 text-red-500 animate-pulse' : 'bg-white/10 border-white/10 text-white'}`}>
                      <Clock size={16} />
                      <span className="text-sm font-black mono">{timeLeft}s</span>
                    </div>
                    <button onClick={closeQuiz} className="text-slate-400 hover:text-white transition-colors">
                      <X size={24} />
                    </button>
                  </div>
                </div>

                <div className="p-10 space-y-10 overflow-y-auto">
                  <div className="w-full bg-slate-100 rounded-full h-1.5 mb-12">
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ${timeLeft <= 5 ? 'bg-id-red' : 'bg-emerald-500'}`}
                      style={{ width: `${(timeLeft / activeMission.questions[currentQuestionIdx].timeLimit) * 100}%` }}
                    ></div>
                  </div>

                  <div className="min-h-[100px] flex items-center justify-center text-center">
                    <h2 className="text-xl md:text-2xl font-black text-slate-900 leading-relaxed italic">
                      "{activeMission.questions[currentQuestionIdx].text}"
                    </h2>
                  </div>

                  <div className="flex justify-center">
                    {renderQuestionInput(activeMission.questions[currentQuestionIdx])}
                  </div>

                  <div className="text-center">
                    <p className="text-[10px] font-bold text-slate-300 uppercase tracking-[0.2em]">
                      Tips: Benar = +100 XP <span className="mx-2">•</span> Salah = -50 XP
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="p-12 text-center animate-in zoom-in-95">
                <div className={`w-24 h-24 mx-auto mb-8 rounded-full flex items-center justify-center shadow-2xl ${
                  quizResult.totalXP >= 0 ? 'bg-emerald-500 shadow-emerald-500/20' : 'bg-id-red shadow-red-500/20'
                }`}>
                  {quizResult.totalXP >= 0 ? <Trophy size={48} className="text-white" /> : <AlertCircle size={48} className="text-white" />}
                </div>

                <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight mb-2">Misi Selesai!</h2>
                <p className="text-sm font-medium text-slate-400 mb-6">Hasil tantangan validasi kompetensi Anda.</p>

                {quizResult.correct === activeMission.questions.length && (
                  <div className="mb-6 p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-center gap-3 animate-bounce">
                    <Award className="text-emerald-600" size={20} />
                    <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Skill Baru Terverifikasi!</span>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-3 mb-10">
                  <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100">
                    <span className="text-[8px] font-black text-emerald-600 uppercase tracking-widest block mb-1">Benar</span>
                    <span className="text-lg font-black text-slate-900">{quizResult.correct}</span>
                  </div>
                  <div className="bg-red-50 p-4 rounded-2xl border border-red-100">
                    <span className="text-[8px] font-black text-id-red uppercase tracking-widest block mb-1">Salah</span>
                    <span className="text-lg font-black text-slate-900">{quizResult.wrong}</span>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block mb-1">Wkt Habis</span>
                    <span className="text-lg font-black text-slate-900">{quizResult.timeout}</span>
                  </div>
                </div>

                <div className="bg-slate-900 p-8 rounded-[2rem] text-white mb-10 shadow-xl shadow-slate-900/20">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] block mb-2">Total Akumulasi XP</span>
                  <div className="flex items-center justify-center gap-3">
                    <Zap size={24} className="text-id-red fill-id-red" />
                    <span className={`text-4xl font-black tracking-tighter ${quizResult.totalXP >= 0 ? 'text-white' : 'text-id-red'}`}>
                      {quizResult.totalXP > 0 ? `+${quizResult.totalXP}` : quizResult.totalXP}
                    </span>
                  </div>
                  {isUpdating && <p className="text-[8px] text-emerald-400 mt-2 animate-pulse uppercase font-bold tracking-widest">Sinkronisasi Cloud...</p>}
                </div>

                <button 
                  onClick={closeQuiz}
                  className="w-full py-5 bg-slate-100 text-slate-900 text-[11px] font-black rounded-2xl uppercase tracking-[0.2em] hover:bg-slate-200 transition-all shadow-sm"
                >
                  Kembali ke Dashboard Misi
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start mb-10 gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight leading-none">Misi Karir</h1>
          <p className="text-xs font-medium text-slate-400">Selesaikan tantangan untuk membuktikan kualitasmu pada Partner.</p>
        </div>
        
        <div className="bg-white border border-slate-100 px-5 py-2.5 rounded-lg flex items-center gap-4 shadow-sm">
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-black text-slate-900 leading-none">{missions.length}</span>
            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-1">Tersedia</span>
          </div>
          <div className="w-px h-6 bg-slate-100"></div>
          <div className="flex items-center gap-2">
            <Trophy size={14} className="text-amber-500" />
            <p className="text-[10px] font-black text-slate-900 uppercase tracking-widest">
              <span className="text-id-red uppercase">{user.badge}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Grid Mission Logic (No Change) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full py-20 flex flex-col items-center justify-center gap-4 text-center">
             <Loader2 size={40} className="text-id-red animate-spin" />
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sinkronisasi Misi Cloud...</p>
          </div>
        ) : missions.length > 0 ? missions.map((mission) => {
          const maxRewardValue = (mission.questions?.length || 0) * 100;
          const sub = submissions.find(s => s.mission_id === mission.id);
          const isPending = sub?.status === 'PENDING';
          const isApproved = sub?.status === 'APPROVED';
          const isRejected = sub?.status === 'REJECTED';

          return (
            <div 
              key={mission.id} 
              className={`bg-white rounded-xl p-8 border shadow-sm relative group transition-all flex flex-col h-full ${
                isApproved ? 'border-emerald-200 bg-emerald-50/10' : 
                isPending ? 'border-blue-200 bg-blue-50/10' : 
                isRejected ? 'border-red-200 bg-red-50/10' :
                'border-slate-100 hover:border-slate-200'
              }`}
            >
              <div className="flex justify-between items-start mb-6">
                <div className="flex flex-col gap-1.5">
                  <span className="text-[8px] font-black text-slate-400 uppercase tracking-[0.2em] leading-none">
                    {mission.category}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <div className={`w-1.5 h-1.5 rounded-full ${
                      mission.difficulty === 'HARD' ? 'bg-id-red' : 
                      mission.difficulty === 'MEDIUM' ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}></div>
                    <span className="text-[9px] font-black text-slate-900 uppercase tracking-widest">
                      {mission.difficulty}
                    </span>
                  </div>
                </div>
                
                {isApproved ? (
                  <div className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded text-[8px] font-black uppercase tracking-widest border border-emerald-200 flex items-center gap-1">
                    <CheckCircle2 size={10} /> Selesai
                  </div>
                ) : isPending ? (
                  <div className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-[8px] font-black uppercase tracking-widest border border-blue-200 flex items-center gap-1">
                    <Clock size={10} /> Review
                  </div>
                ) : isRejected ? (
                  <div className="bg-red-100 text-red-700 px-2 py-1 rounded text-[8px] font-black uppercase tracking-widest border border-red-200 flex items-center gap-1">
                    <XCircle size={10} /> Ditolak
                  </div>
                ) : (
                  <div className={`${
                    mission.status === 'IN_PROGRESS' ? 'bg-blue-50 text-blue-600' : 'bg-slate-50 text-slate-400'
                  } px-2 py-1 rounded text-[8px] font-black uppercase tracking-widest border border-current opacity-70`}>
                    {mission.status}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 bg-slate-50 rounded-lg flex items-center justify-center border border-slate-100 text-slate-400 group-hover:text-id-red group-hover:bg-red-50 group-hover:border-red-100 transition-all">
                  <Target size={20} />
                </div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight leading-tight group-hover:text-id-red transition-colors">
                  {mission.title}
                </h3>
              </div>

              <div className="mb-8 flex-1">
                <p className="text-[12px] text-slate-500 leading-relaxed font-medium">
                  {mission.description}
                </p>
                {isRejected && (
                  <p className="mt-2 text-[10px] text-red-500 italic font-bold">
                    * Misi ditolak admin. Silakan coba kerjakan ulang.
                  </p>
                )}
              </div>

              <div className="mb-4 flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <FileText size={12} className="text-slate-300" />
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                    {mission.questions?.length || 0} Soal
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock size={12} className="text-slate-300" />
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                    Timed
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-6 border-t border-slate-50 mt-auto">
                <div className="flex flex-col">
                  <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest mb-0.5">HADIAH MAKS</span>
                  <div className="flex items-center gap-1.5">
                    <Zap size={12} className="text-id-red fill-id-red" />
                    <span className="text-sm font-black text-slate-900 tracking-tight">
                      +{maxRewardValue.toLocaleString()} XP
                    </span>
                  </div>
                </div>
                
                <button 
                  onClick={() => startMission(mission)}
                  disabled={isApproved || isPending}
                  className={`flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest transition-colors group ${
                    isApproved ? 'text-emerald-500 cursor-default' : 
                    isPending ? 'text-blue-500 cursor-default' :
                    'text-slate-900 hover:text-id-red'
                  }`}
                >
                  {isApproved ? 'Terklaim' : isPending ? 'Menunggu' : isRejected ? 'Ulangi Misi' : 'Mulai Misi'} 
                  {!isApproved && !isPending && <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />}
                </button>
              </div>
            </div>
          );
        }) : (
          <div className="col-span-full py-20 text-center border-2 border-dashed border-slate-200 rounded-3xl bg-slate-50/30">
            <Target size={40} className="text-slate-200 mx-auto mb-4" />
            <p className="text-slate-400 font-bold uppercase tracking-widest">Belum ada misi tersedia</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MissionsPage;
