
import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  ShoppingCart, 
  Search, 
  Zap, 
  X, 
  Tag, 
  Package, 
  DollarSign,
  ChevronRight,
  Globe,
  Code,
  ShoppingBag,
  Gift,
  Palette,
  Cloud,
  History,
  CheckCircle2,
  Clock,
  User,
  ExternalLink,
  AlertTriangle,
  Save,
  Loader2,
  AlertCircle
} from 'lucide-react';

interface StoreItem {
  id: string;
  title: string;
  category: string;
  stock: number;
  price: number;
  icon_type: string;
}

interface Transaction {
  id: string;
  status: 'PENDING' | 'COMPLETED';
  created_at: string;
  price_at_purchase: number;
  profiles: {
    name: string;
  };
  store_items: {
    title: string;
    category: string;
  };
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

const AdminStorePage: React.FC = () => {
  const [items, setItems] = useState<StoreItem[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [activeTab, setActiveTab] = useState<'PRODUCTS' | 'HISTORY'>('PRODUCTS');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Notification State
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  // State untuk Custom Delete Confirm
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; id: string | null; title: string }>({
    isOpen: false,
    id: null,
    title: ''
  });

  const [formData, setFormData] = useState({
    title: '',
    category: 'VOUCHER',
    stock: 0,
    price: 0,
    icon_type: 'globe'
  });

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const fetchItems = async () => {
    setIsLoading(true);
    const { data, error: dbError } = await supabase
      .from('store_items')
      .select('*')
      .order('created_at', { ascending: false });

    if (dbError) {
      setError('Gagal memuat produk: ' + dbError.message);
    } else {
      setItems(data || []);
    }
    setIsLoading(false);
  };

  const fetchTransactions = async () => {
    setIsLoading(true);
    const { data, error: dbError } = await supabase
      .from('store_transactions')
      .select(`
        id,
        status,
        created_at,
        price_at_purchase,
        profiles (name),
        store_items (title, category)
      `)
      .order('created_at', { ascending: false });

    if (dbError) {
      setError('Gagal memuat transaksi: ' + dbError.message);
    } else {
      setTransactions(data as any || []);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchItems();
    fetchTransactions();

    const itemSub = supabase
      .channel('store_items_sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'store_items' }, fetchItems)
      .subscribe();

    const transSub = supabase
      .channel('store_transactions_sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'store_transactions' }, fetchTransactions)
      .subscribe();

    return () => {
      supabase.removeChannel(itemSub);
      supabase.removeChannel(transSub);
    };
  }, []);

  const openCreateModal = () => {
    setIsEditing(false);
    setEditingItemId(null);
    setFormData({ title: '', category: 'VOUCHER', stock: 0, price: 0, icon_type: 'globe' });
    setIsModalOpen(true);
  };

  const handleEdit = (item: StoreItem) => {
    setIsEditing(true);
    setEditingItemId(item.id);
    setFormData({
      title: item.title,
      category: item.category,
      stock: item.stock,
      price: item.price,
      icon_type: item.icon_type
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    const payload = {
      title: formData.title,
      category: formData.category,
      stock: formData.stock,
      price: formData.price,
      icon_type: formData.icon_type
    };

    let dbError;
    if (isEditing && editingItemId) {
      const { error } = await supabase
        .from('store_items')
        .update(payload)
        .eq('id', editingItemId);
      dbError = error;
    } else {
      const { error } = await supabase
        .from('store_items')
        .insert(payload);
      dbError = error;
    }

    if (dbError) {
      showNotification('Gagal menyimpan ke cloud: ' + dbError.message, 'error');
    } else {
      showNotification('Produk berhasil disimpan');
      setIsModalOpen(false);
      fetchItems();
    }
    setIsSubmitting(false);
  };

  const openDeleteConfirm = (id: string, title: string) => {
    setDeleteConfirm({ isOpen: true, id, title });
  };

  const confirmDelete = async () => {
    if (!deleteConfirm.id) return;
    
    setIsSubmitting(true);
    const { error: dbError } = await supabase
      .from('store_items')
      .delete()
      .eq('id', deleteConfirm.id);

    if (dbError) {
      showNotification("Gagal menghapus produk: " + dbError.message, 'error');
    } else {
      showNotification("Produk berhasil dihapus");
      fetchItems();
    }
    
    setDeleteConfirm({ isOpen: false, id: null, title: '' });
    setIsSubmitting(false);
  };

  const updateTransactionStatus = async (transId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'PENDING' ? 'COMPLETED' : 'PENDING';
    const { error: dbError } = await supabase
      .from('store_transactions')
      .update({ status: newStatus })
      .eq('id', transId);

    if (dbError) {
      showNotification("Gagal memperbarui status: " + dbError.message, 'error');
    } else {
      showNotification(`Transaksi ditandai ${newStatus}`);
      fetchTransactions();
    }
  };

  const filteredItems = items.filter(i => 
    i.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredTransactions = transactions.filter(t => 
    t.profiles?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.store_items?.title.toLowerCase().includes(searchTerm.toLowerCase())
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

      {/* Modal Custom Delete Confirm */}
      {deleteConfirm.isOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300" onClick={() => !isSubmitting && setDeleteConfirm({ ...deleteConfirm, isOpen: false })}></div>
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-sm overflow-hidden relative z-10 animate-in zoom-in-95 duration-200">
            <div className="p-10 text-center">
              <div className="w-20 h-20 bg-red-50 text-id-red rounded-[2rem] flex items-center justify-center mx-auto mb-8 animate-bounce">
                <AlertTriangle size={40} />
              </div>
              <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-2">Hapus Produk?</h3>
              <p className="text-xs font-medium text-slate-400 mb-10 leading-relaxed italic">
                Anda akan menghapus produk <span className="text-slate-900 font-black not-italic">"{deleteConfirm.title}"</span> secara permanen dari daftar toko cloud.
              </p>
              <div className="flex flex-col gap-3">
                <button 
                  onClick={confirmDelete}
                  disabled={isSubmitting}
                  className="w-full py-4 bg-id-red text-white text-[10px] font-black rounded-xl uppercase tracking-[0.2em] shadow-xl shadow-red-500/20 hover:bg-red-700 transition-all flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  Ya, Hapus Produk
                </button>
                <button 
                  onClick={() => setDeleteConfirm({ ...deleteConfirm, isOpen: false })}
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

      {/* Modal Tambah/Edit Produk */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => !isSubmitting && setIsModalOpen(false)}></div>
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-lg overflow-hidden relative z-10 animate-in zoom-in-95">
            <div className="px-8 py-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-white">
                  {isEditing ? <Edit3 size={20} /> : <Plus size={20} />}
                </div>
                <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">
                  {isEditing ? 'Edit Produk XP' : 'Tambah Produk XP'}
                </h3>
              </div>
              <button onClick={() => !isSubmitting && setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20}/></button>
            </div>

            <form onSubmit={handleSave} className="p-8 space-y-6">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Nama Produk</label>
                <input required value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-slate-900 outline-none text-xs font-bold text-slate-900" placeholder="Contoh: Voucher AWS Cloud" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Kategori</label>
                  <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-slate-900 outline-none text-xs font-bold text-slate-900">
                    <option>VOUCHER</option>
                    <option>MERCHANDISE</option>
                    <option>EXCLUSIVE ACCESS</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Icon</label>
                  <select value={formData.icon_type} onChange={e => setFormData({...formData, icon_type: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-slate-900 outline-none text-xs font-bold text-slate-900">
                    <option value="globe">Networking</option>
                    <option value="code">Code</option>
                    <option value="bag">Shopping</option>
                    <option value="gift">Gift</option>
                    <option value="cloud">Cloud</option>
                    <option value="zap">Points</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Harga (XP)</label>
                  <input type="number" required value={formData.price} onChange={e => setFormData({...formData, price: parseInt(e.target.value)})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-slate-900 outline-none text-xs font-bold text-slate-900" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Stok Awal</label>
                  <input type="number" required value={formData.stock} onChange={e => setFormData({...formData, stock: parseInt(e.target.value)})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-slate-900 outline-none text-xs font-bold text-slate-900" />
                </div>
              </div>

              {error && (
                <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-3 text-id-red">
                  <AlertCircle size={16} />
                  <p className="text-[9px] font-black uppercase tracking-tight">{error}</p>
                </div>
              )}

              <button 
                type="submit" 
                disabled={isSubmitting}
                className="w-full py-4 bg-slate-900 text-white text-[10px] font-black rounded-xl uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 flex items-center justify-center gap-2"
              >
                {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                {isEditing ? 'Simpan Perubahan' : 'Publish Produk'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Header & Navigation */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
        <div className="space-y-4">
          <div className="space-y-1">
            <h1 className="text-3xl font-black text-slate-900 tracking-tight leading-none uppercase">Store Control</h1>
            <p className="text-sm font-medium text-slate-400 italic">Pantau inventaris dan riwayat penukaran XP alumni di cloud.</p>
          </div>
          
          <div className="flex bg-slate-100 p-1 rounded-xl w-fit">
            <button 
              onClick={() => setActiveTab('PRODUCTS')}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'PRODUCTS' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <Package size={14} /> Kelola Produk
            </button>
            <button 
              onClick={() => setActiveTab('HISTORY')}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'HISTORY' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <History size={14} /> Riwayat Penukaran
            </button>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full lg:w-auto">
          <div className="relative w-full sm:w-64 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder={activeTab === 'PRODUCTS' ? "Cari produk..." : "Cari nama alumni..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:border-slate-900 outline-none transition-all shadow-sm"
            />
          </div>
          {activeTab === 'PRODUCTS' && (
            <button 
              onClick={openCreateModal}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3.5 bg-slate-900 text-white text-[10px] font-black rounded-xl shadow-xl shadow-slate-900/10 hover:bg-slate-800 transition-all uppercase tracking-widest active:scale-95 shrink-0"
            >
              <Plus size={16} strokeWidth={3} />
              Tambah Produk
            </button>
          )}
        </div>
      </div>

      {activeTab === 'PRODUCTS' ? (
        <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-50 bg-slate-50/50">
                  <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Produk</th>
                  <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Kategori</th>
                  <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Harga</th>
                  <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Stok</th>
                  <th className="px-8 py-5 text-right text-[9px] font-black text-slate-400 uppercase tracking-widest">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {isLoading && items.length === 0 ? (
                  <tr><td colSpan={5} className="py-20 text-center"><Loader2 className="animate-spin mx-auto text-slate-200" size={32}/></td></tr>
                ) : filteredItems.length > 0 ? filteredItems.map(item => {
                  const IconComp = ICON_MAP[item.icon_type] || Globe;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-slate-900 group-hover:text-white transition-all">
                            <IconComp size={20} />
                          </div>
                          <span className="text-sm font-black text-slate-900 tracking-tight">{item.title}</span>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <span className="px-2.5 py-1 bg-blue-50 text-blue-600 text-[9px] font-black rounded uppercase tracking-widest">
                          {item.category}
                        </span>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-1.5">
                          <Zap size={12} className="text-id-red fill-id-red" />
                          <span className="text-sm font-black text-slate-900">{item.price.toLocaleString()} XP</span>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-2">
                          <div className={`w-1.5 h-1.5 rounded-full ${item.stock > 5 ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`}></div>
                          <span className="text-sm font-black text-slate-600">{item.stock} Unit</span>
                        </div>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <div className="flex items-center justify-end gap-2 transition-opacity">
                          <button 
                            onClick={() => handleEdit(item)}
                            className="p-2 text-slate-400 hover:text-blue-500 transition-colors"
                            title="Edit Produk"
                          >
                            <Edit3 size={16} />
                          </button>
                          <button 
                            onClick={() => openDeleteConfirm(item.id, item.title)} 
                            className="p-2 text-slate-400 hover:text-id-red transition-colors"
                            title="Hapus Produk"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }) : (
                  <tr>
                    <td colSpan={5} className="py-24 text-center">
                      <div className="max-w-xs mx-auto space-y-3 opacity-20">
                        <Package size={64} className="mx-auto" />
                        <p className="text-xs font-black uppercase tracking-widest">Tidak ada produk ditemukan</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-50 bg-slate-50/50">
                  <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Alumni</th>
                  <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Produk Dipesan</th>
                  <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Harga Beli (XP)</th>
                  <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Waktu Transaksi</th>
                  <th className="px-8 py-5 text-right text-[9px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {isLoading && transactions.length === 0 ? (
                  <tr><td colSpan={5} className="py-20 text-center"><Loader2 className="animate-spin mx-auto text-slate-200" size={32}/></td></tr>
                ) : filteredTransactions.length > 0 ? filteredTransactions.map(trans => (
                  <tr key={trans.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-slate-900 text-white rounded-lg flex items-center justify-center text-[10px] font-black">
                          {trans.profiles?.name.substring(0, 2).toUpperCase()}
                        </div>
                        <span className="text-xs font-black text-slate-900">{trans.profiles?.name}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex flex-col">
                        <span className="text-xs font-black text-slate-800">{trans.store_items?.title}</span>
                        <span className="text-[9px] font-bold text-slate-400 uppercase">{trans.store_items?.category}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-1.5">
                        <Zap size={12} className="text-id-red fill-id-red" />
                        <span className="text-xs font-black text-slate-900">{trans.price_at_purchase?.toLocaleString()}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2 text-slate-500">
                        <Clock size={12} />
                        <span className="text-[10px] font-bold">{new Date(trans.created_at).toLocaleString('id-ID')}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <button 
                        onClick={() => updateTransactionStatus(trans.id, trans.status)}
                        className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest transition-all ${
                          trans.status === 'PENDING' 
                            ? 'bg-amber-50 text-amber-600 border border-amber-200 hover:bg-amber-100' 
                            : 'bg-emerald-50 text-emerald-600 border border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        {trans.status === 'PENDING' ? <Clock size={12}/> : <CheckCircle2 size={12}/>}
                        {trans.status}
                      </button>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={5} className="py-20 text-center">
                      <History size={40} className="text-slate-100 mx-auto mb-4" />
                      <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Belum ada riwayat penukaran</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminStorePage;
