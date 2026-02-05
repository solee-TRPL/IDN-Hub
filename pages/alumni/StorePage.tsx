
import React, { useState, useEffect } from 'react';
import { User } from '../../types';
import { supabase } from '../../lib/supabase';
import { 
  Zap, 
  Globe, 
  Code, 
  ShoppingBag, 
  Gift, 
  Palette, 
  Cloud,
  Check,
  ChevronRight,
  Info,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2
} from 'lucide-react';

interface StoreItem {
  id: string;
  title: string;
  category: string;
  stock: number;
  price: number;
  icon_type: string;
}

const ICON_MAP: Record<string, any> = {
  globe: Globe,
  code: Code,
  bag: ShoppingBag,
  gift: Gift,
  palette: Palette,
  cloud: Cloud,
  zap: Zap
};

const StorePage: React.FC<{ user: User }> = ({ user }) => {
  const [items, setItems] = useState<StoreItem[]>([]);
  const [activeFilter, setActiveFilter] = useState('SEMUA');
  const [purchaseStatus, setPurchaseStatus] = useState<{ success: boolean; message: string } | null>(null);
  const [isProcessing, setIsProcessing] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchItems = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('store_items')
      .select('*')
      .order('created_at', { ascending: false });

    if (data) setItems(data);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchItems();
    const sub = supabase
      .channel('store_public_sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'store_items' }, fetchItems)
      .subscribe();

    return () => {
      supabase.removeChannel(sub);
    };
  }, []);

  const handleExchange = async (item: StoreItem) => {
    if (user.points < item.price) return;
    if (item.stock <= 0) return;

    setIsProcessing(item.id);

    try {
      // 1. Kurangi XP User
      const newPoints = user.points - item.price;
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ points: newPoints })
        .eq('id', user.id);

      if (profileError) throw profileError;

      // 2. Kurangi Stok Produk
      const { error: stockError } = await supabase
        .from('store_items')
        .update({ stock: item.stock - 1 })
        .eq('id', item.id);

      if (stockError) throw stockError;

      // 3. Catat Transaksi
      const { error: transError } = await supabase
        .from('store_transactions')
        .insert({
          user_id: user.id,
          item_id: item.id,
          price_at_purchase: item.price,
          status: 'PENDING'
        });

      if (transError) throw transError;

      // Success
      setPurchaseStatus({ 
        success: true, 
        message: `Berhasil menukarkan ${item.title}. Permintaan Anda sedang diproses oleh Admin.` 
      });
      fetchItems();
    } catch (err: any) {
      setPurchaseStatus({ 
        success: false, 
        message: 'Terjadi kesalahan saat penukaran: ' + err.message 
      });
    } finally {
      setIsProcessing(null);
      setTimeout(() => setPurchaseStatus(null), 5000);
    }
  };

  const filteredItems = items.filter(item => 
    activeFilter === 'SEMUA' || item.category === activeFilter
  );

  return (
    <div className="max-w-6xl mx-auto py-4 animate-in fade-in duration-700">
      {purchaseStatus && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[100] w-full max-w-md animate-in slide-in-from-top-4 duration-300">
          <div className={`px-6 py-4 rounded-2xl shadow-2xl border flex items-center gap-4 ${purchaseStatus.success ? 'bg-emerald-50 border-emerald-100 text-emerald-800' : 'bg-red-50 border-red-100 text-id-red'}`}>
            {purchaseStatus.success ? <CheckCircle2 className="shrink-0" size={24} /> : <AlertCircle className="shrink-0" size={24} />}
            <p className="text-xs font-black uppercase tracking-tight">{purchaseStatus.message}</p>
            <button onClick={() => setPurchaseStatus(null)} className="ml-auto opacity-40 hover:opacity-100">
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start mb-10 gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight leading-none">XP Marketplace</h1>
          <p className="text-xs font-medium text-slate-400">Tukarkan akumulasi XP Anda dengan reward eksklusif & merchandise (Cloud Sync).</p>
        </div>
        
        <div className="bg-slate-50 border border-slate-100 px-5 py-2.5 rounded-lg flex items-center gap-4 shadow-sm">
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-black text-slate-900 leading-none">{user.points.toLocaleString()} XP</span>
            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-1">Saldo Anda</span>
          </div>
          <div className="w-px h-6 bg-slate-200"></div>
          <div className="w-8 h-8 bg-id-red rounded-lg flex items-center justify-center text-white shadow-sm">
            <Zap size={14} className="fill-white" />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 mb-10 overflow-x-auto pb-2 scrollbar-hide">
        {['SEMUA', 'VOUCHER', 'MERCHANDISE', 'EXCLUSIVE ACCESS'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveFilter(tab)}
            className={`
              px-6 py-2.5 rounded text-[10px] font-black uppercase tracking-[0.2em] transition-all whitespace-nowrap
              ${activeFilter === tab 
                ? 'bg-slate-900 text-white shadow-lg shadow-slate-900/10' 
                : 'bg-white border border-slate-100 text-slate-400 hover:text-slate-600 hover:border-slate-200'}
            `}
          >
            {tab}
          </button>
        ))}
      </div>

      {isLoading ? (
         <div className="py-20 flex flex-col items-center justify-center gap-4">
           <Loader2 size={40} className="text-id-red animate-spin" />
           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Memuat Marketplace...</p>
         </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredItems.length > 0 ? filteredItems.map((item) => {
            const canAfford = user.points >= item.price;
            const IconComp = ICON_MAP[item.icon_type] || Globe;
            const loading = isProcessing === item.id;
            
            return (
              <div 
                key={item.id} 
                className="bg-white rounded-xl p-6 border border-slate-100 shadow-sm relative group transition-all hover:border-slate-200 flex flex-col h-full"
              >
                <div className="aspect-[4/3] bg-slate-50 rounded-lg flex items-center justify-center relative mb-6 border border-slate-50 group-hover:bg-slate-100/50 transition-colors">
                  <div className="absolute top-4 right-4 bg-white/80 backdrop-blur-sm px-2.5 py-1 rounded border border-slate-100 shadow-sm">
                    <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">{item.category}</span>
                  </div>
                  <div className="transform group-hover:scale-110 transition-transform duration-500 text-slate-400 group-hover:text-id-red transition-colors">
                    <IconComp size={32} />
                  </div>
                </div>

                <div className="flex-1 flex flex-col">
                  <div className="mb-6">
                    <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight leading-tight group-hover:text-id-red transition-colors mb-2">
                      {item.title}
                    </h3>
                    <div className="flex items-center gap-2">
                      <div className={`w-1.5 h-1.5 rounded-full ${item.stock > 0 ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                        Tersedia: {item.stock} Stok
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-6 border-t border-slate-50 mt-auto">
                    <div className="flex flex-col">
                      <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest mb-0.5">HARGA</span>
                      <div className="flex items-center gap-1.5">
                        <Zap size={14} className="text-id-red fill-id-red" />
                        <span className="text-base font-black text-slate-900 tracking-tight">
                          {item.price.toLocaleString()}
                        </span>
                      </div>
                    </div>
                    
                    <button 
                      disabled={!canAfford || item.stock === 0 || loading}
                      onClick={() => handleExchange(item)}
                      className={`
                        px-6 py-3 rounded text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 shadow-sm min-w-[120px] flex items-center justify-center
                        ${(canAfford && item.stock > 0 && !loading) 
                          ? 'bg-slate-900 text-white hover:bg-slate-800' 
                          : 'bg-slate-50 text-slate-300 border border-slate-100 cursor-not-allowed'}
                      `}
                    >
                      {loading ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      ) : item.stock === 0 ? (
                        'Habis'
                      ) : canAfford ? (
                        'Tukarkan'
                      ) : (
                        'XP Kurang'
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          }) : (
            <div className="col-span-full py-20 text-center border-2 border-dashed border-slate-100 rounded-[2rem] bg-slate-50/50">
               <ShoppingBag size={48} className="text-slate-200 mx-auto mb-4" />
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Belum ada produk di kategori ini</p>
            </div>
          )}
        </div>
      )}

      <div className="mt-16 bg-blue-50/50 border border-blue-100 rounded-xl p-6 flex items-start gap-4 shadow-sm">
        <Info size={18} className="text-blue-500 shrink-0 mt-0.5" />
        <div className="flex flex-col gap-1">
          <p className="text-[10px] font-black text-blue-900 uppercase tracking-tight">Informasi Marketplace</p>
          <p className="text-[11px] text-blue-700/70 font-medium leading-relaxed">
            Item merchandise fisik akan dikirimkan ke alamat Anda dalam 3-5 hari kerja setelah penukaran. Voucher digital akan langsung muncul di menu "Sertifikat & Voucher" pada profil Anda setelah disetujui Admin.
          </p>
        </div>
      </div>
    </div>
  );
};

export default StorePage;
