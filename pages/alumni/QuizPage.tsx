
import React, { useState, useEffect } from 'react';
import { User, QuizQuestion } from '../../types';
import { Brain, Zap, Clock, Trophy, AlertCircle, CheckCircle2 } from 'lucide-react';
import { generateDailyQuiz } from '../../services/geminiService';

const QuizPage: React.FC<{ user: User }> = ({ user }) => {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [quizComplete, setQuizComplete] = useState(false);

  useEffect(() => {
    const fetchQuiz = async () => {
      setLoading(true);
      const data = await generateDailyQuiz();
      setQuestions(data);
      setLoading(false);
    };
    fetchQuiz();
  }, []);

  const handleAnswer = (index: number) => {
    if (isAnswered) return;
    setSelectedOption(index);
    setIsAnswered(true);
    if (index === questions[currentQuestion].correctAnswer) {
      setScore(prev => prev + 1);
    }
  };

  const nextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
    } else {
      setQuizComplete(true);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="w-12 h-12 border-4 border-id-red border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-500 font-bold animate-pulse">Menghasilkan Quiz Hari Ini (Gemini AI)...</p>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center p-8">
        <AlertCircle size={64} className="text-slate-200" />
        <h3 className="text-xl font-bold">Oops! Terjadi kesalahan.</h3>
        <p className="text-slate-500 max-w-xs">Gagal memuat kuis hari ini. Silakan coba lagi nanti atau hubungi admin.</p>
      </div>
    );
  }

  if (quizComplete) {
    return (
      <div className="max-w-xl mx-auto py-12 px-6">
        <div className="bg-white rounded-[2.5rem] p-10 text-center shadow-xl border border-slate-100">
           <div className="w-24 h-24 bg-id-red text-white rounded-full flex items-center justify-center mx-auto mb-8 shadow-lg shadow-red-500/20">
             <Trophy size={48} />
           </div>
           <h2 className="text-3xl font-extrabold mb-2">Quiz Selesai!</h2>
           <p className="text-slate-500 mb-8">Kamu berhasil menjawab {score} dari {questions.length} pertanyaan dengan benar.</p>
           
           <div className="bg-slate-50 p-6 rounded-3xl mb-8">
             <div className="flex justify-between items-center mb-2">
               <span className="text-sm font-bold text-slate-500">ID-Points Didapat</span>
               <span className="text-xl font-bold text-id-red">+{score * 50}</span>
             </div>
             <div className="flex justify-between items-center">
               <span className="text-sm font-bold text-slate-500">Streak Bonus</span>
               <span className="text-xl font-bold text-orange-500">+10</span>
             </div>
           </div>

           <button 
             onClick={() => window.location.href = '#/'}
             className="w-full py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 transition-colors"
           >
             Kembali ke Dashboard
           </button>
        </div>
      </div>
    );
  }

  const question = questions[currentQuestion];

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in zoom-in duration-300">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Brain className="text-id-red" />
            Daily Brain Teaser
          </h1>
          <p className="text-sm text-slate-500">Pertanyaan {currentQuestion + 1} dari {questions.length}</p>
        </div>
        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl border border-slate-100 shadow-sm">
           <Clock className="w-4 h-4 text-slate-400" />
           <span className="font-mono font-bold text-slate-700">00:45</span>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] p-8 md:p-12 shadow-sm border border-slate-100">
        <div className="w-full bg-slate-50 rounded-full h-1.5 mb-12">
          <div 
            className="bg-id-red h-full rounded-full transition-all duration-500" 
            style={{width: `${((currentQuestion + 1) / questions.length) * 100}%`}}
          ></div>
        </div>

        <h3 className="text-xl md:text-2xl font-bold text-slate-800 mb-8 leading-relaxed">
          {question.question}
        </h3>

        <div className="space-y-4">
          {question.options.map((option, idx) => {
            const isCorrect = idx === question.correctAnswer;
            const isSelected = idx === selectedOption;
            
            let buttonClass = "w-full p-5 rounded-2xl border-2 text-left font-bold transition-all flex justify-between items-center ";
            if (!isAnswered) {
              buttonClass += "border-slate-100 hover:border-id-red/30 hover:bg-red-50/30 text-slate-600";
            } else {
              if (isCorrect) {
                buttonClass += "border-green-500 bg-green-50 text-green-700";
              } else if (isSelected) {
                buttonClass += "border-id-red bg-red-50 text-id-red";
              } else {
                buttonClass += "border-slate-100 bg-white text-slate-400 opacity-50";
              }
            }

            return (
              <button 
                key={idx} 
                className={buttonClass}
                onClick={() => handleAnswer(idx)}
                disabled={isAnswered}
              >
                <span>{option}</span>
                {isAnswered && isCorrect && <CheckCircle2 className="w-5 h-5" />}
              </button>
            );
          })}
        </div>

        {isAnswered && (
          <div className="mt-12 flex items-center justify-between">
            <div className={`text-sm font-bold ${selectedOption === question.correctAnswer ? 'text-green-600' : 'text-id-red'}`}>
              {selectedOption === question.correctAnswer ? 'Hebat! Jawabanmu Benar (+50 PTS)' : 'Oops! Belum Tepat (0 PTS)'}
            </div>
            <button 
              onClick={nextQuestion}
              className="px-8 py-3 bg-slate-900 text-white font-bold rounded-xl flex items-center gap-2 hover:bg-slate-800"
            >
              {currentQuestion < questions.length - 1 ? 'Lanjut' : 'Lihat Hasil'}
              <Zap className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <div className="bg-amber-50 border border-amber-100 p-6 rounded-3xl flex items-start gap-4">
        <Zap className="w-6 h-6 text-amber-500 shrink-0" />
        <p className="text-sm text-amber-700 leading-relaxed font-medium">
          <strong>Tip:</strong> Selesaikan quiz harian sebelum jam 10 pagi untuk mendapatkan bonus "Early Bird" sebesar +25 poin tambahan!
        </p>
      </div>
    </div>
  );
};

export default QuizPage;
