
import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { 
  Zap, 
  Settings, 
  Edit3, 
  Save, 
  X, 
  Activity, 
  Info,
  Loader2,
  CheckCircle2
} from 'lucide-react';

interface XpConfig {
  key: string;
  value: number;
  description: string;
}

const AdminExpPage: React.FC = () => {
  const [configs, setConfigs] = useState<XpConfig[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<number>(0);
  const [isSaving, setIsSaving] = useState(false);

  const fetchConfigs = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('xp_config')
      .select('*')
      .order('key', { ascending: true });

    if (!error && data) {
      setConfigs(data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchConfigs();
    
    // Subscribe to changes
    const sub = supabase
      .channel('xp_config_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'xp_config' }, fetchConfigs)
      .subscribe();

    return () => {
      supabase.removeChannel(sub);
    };
  }, []);

  const handleEditClick = (config: XpConfig) => {
    setIsEditing(config.key);
    setEditValue(config.value);
  };

  const handleSave = async (key: string) => {
    setIsSaving(true);
    const { error } = await supabase
      .from('xp_config')
      .update({ value: editValue })
      .eq('key', key);

    if (error) {
      alert("Gagal menyimpan: " + error.message);
    } else {
      setIsEditing(null);
      await fetchConfigs();
    }
    setIsSaving(false);
  };

  const formatKey = (key: string) => {
    return key.replace(/_/g, ' ').toUpperCase();
  };

  const getIcon = (key: string) => {
    if (key.includes('MISSION')) return '🎯';
    if (key.includes('QUIZ')) return '🧠';
    if (key.includes('LIKE')) return '❤️';
    if (key.includes('COMMENT')) return '💬';
    return '⚡';
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Manajemen Nilai EXP</h1>
        <p className="text-sm font-medium text-slate-400">Atur besaran poin XP yang didapatkan alumni untuk setiap aktivitas di platform.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full py-20 text-center">
            <Loader2 size={32} className="text-id-red animate-spin mx-auto" />
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-3">Memuat Konfigurasi...</p>
          </div>
        ) : configs.map((config) => (
          <div key={config.key} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm relative group hover:border-slate-200 transition-all">
            <div className="flex justify-between items-start mb-4">
              <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-2xl shadow-sm">
                {getIcon(config.key)}
              </div>
              {isEditing === config.key ? (
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => handleSave(config.key)}
                    disabled={isSaving}
                    className="p-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20"
                  >
                    {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  </button>
                  <button 
                    onClick={() => setIsEditing(null)}
                    disabled={isSaving}
                    className="p-2 bg-slate-100 text-slate-400 rounded-lg hover:bg-slate-200 transition-all"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <button 
                  onClick={() => handleEditClick(config)}
                  className="p-2 text-slate-300 hover:text-blue-500 transition-colors"
                >
                  <Edit3 size={18} />
                </button>
              )}
            </div>

            <div className="space-y-1 mb-6">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">{formatKey(config.key)}</h3>
              <p className="text-[10px] font-medium text-slate-400 leading-relaxed">{config.description}</p>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-50">
              <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">NILAI SAAT INI</span>
              <div className="flex items-center gap-2">
                <Zap size={16} className="text-id-red fill-id-red" />
                {isEditing === config.key ? (
                  <input 
                    type="number"
                    autoFocus
                    className="w-20 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-right text-lg font-black text-slate-900 focus:outline-none focus:border-id-red"
                    value={editValue}
                    onChange={(e) => setEditValue(Number(e.target.value))}
                  />
                ) : (
                  <span className="text-2xl font-black text-slate-900 tracking-tight">{config.value}</span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-xl p-6 flex items-start gap-4">
        <Info size={20} className="text-blue-600 shrink-0 mt-0.5" />
        <div>
          <h4 className="text-xs font-black text-blue-900 uppercase tracking-widest mb-1">Catatan Sistem</h4>
          <p className="text-[11px] text-blue-700/80 leading-relaxed font-medium">
            Perubahan nilai XP akan berlaku secara real-time untuk aktivitas yang dilakukan <b>setelah</b> perubahan disimpan. Aktivitas yang sudah berlalu tidak akan dihitung ulang.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminExpPage;
