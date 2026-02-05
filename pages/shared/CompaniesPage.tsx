
import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { UserRole, UserStatus } from '../../types';
import { 
  Building, 
  MapPin, 
  Search, 
  ShieldCheck, 
  Loader2, 
  Globe, 
  Users, 
  Briefcase,
  ExternalLink
} from 'lucide-react';

interface PartnerCompany {
  id: string;
  name: string;
  avatar_url: string;
  location: string;
  bio: string; // Contains pipe separated data: Industry | Capital | Size | Desc
  portfolio: string; // Website
  linkedin: string;
}

const CompaniesPage: React.FC = () => {
  const [companies, setCompanies] = useState<PartnerCompany[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchCompanies = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', UserRole.PARTNER)
      .eq('status', UserStatus.ACTIVE)
      .order('name', { ascending: true });

    if (!error && data) {
      setCompanies(data as PartnerCompany[]);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const filteredCompanies = companies.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Helper untuk memparsing BIO
  const getCompanyDetails = (bio: string) => {
    const parts = bio ? bio.split('|') : [];
    return {
      industry: parts[0]?.trim() || 'Teknologi Informasi',
      size: parts[2]?.trim() || '-',
      desc: parts.slice(3).join(' ').trim() || 'Mitra resmi ID-Networkers.'
    };
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-700 pb-20">
      
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-slate-900 tracking-tight leading-none uppercase">Hiring Partners</h1>
          <p className="text-sm font-medium text-slate-400">Jelajahi perusahaan terkemuka yang tergabung dalam ekosistem Talent Hub.</p>
        </div>
        
        <div className="relative w-full lg:w-80 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-id-red transition-colors w-4.5 h-4.5" />
          <input 
            type="text"
            placeholder="Cari perusahaan..."
            className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-xl shadow-sm text-sm font-medium focus:outline-none focus:ring-4 focus:ring-id-red/5 focus:border-id-red/20 transition-all placeholder:text-slate-300 text-slate-900"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-4">
          <Loader2 size={40} className="text-id-red animate-spin" />
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Memuat Partner...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCompanies.length > 0 ? filteredCompanies.map((company) => {
            const details = getCompanyDetails(company.bio);
            
            return (
              <div key={company.id} className="bg-white rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all group overflow-hidden flex flex-col h-full">
                
                {/* Card Header & Logo */}
                <div className="p-8 pb-0">
                  <div className="flex justify-between items-start mb-6">
                    <div className="w-16 h-16 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-center overflow-hidden">
                      {company.avatar_url ? (
                        <img src={company.avatar_url} alt={company.name} className="w-full h-full object-cover" />
                      ) : (
                        <Building size={24} className="text-slate-300" />
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full border border-emerald-100">
                      <ShieldCheck size={12} />
                      <span className="text-[8px] font-black uppercase tracking-widest">Verified</span>
                    </div>
                  </div>
                  
                  <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight leading-tight mb-2 group-hover:text-id-red transition-colors">
                    {company.name}
                  </h3>
                  
                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className="text-[9px] font-bold text-slate-500 bg-slate-50 px-2 py-1 rounded border border-slate-100 flex items-center gap-1">
                      <Briefcase size={10} /> {details.industry}
                    </span>
                    {company.location && (
                      <span className="text-[9px] font-bold text-slate-500 bg-slate-50 px-2 py-1 rounded border border-slate-100 flex items-center gap-1">
                        <MapPin size={10} /> {company.location}
                      </span>
                    )}
                  </div>
                </div>

                {/* Description */}
                <div className="px-8 flex-1">
                  <p className="text-xs text-slate-400 font-medium leading-relaxed line-clamp-3 italic">
                    "{details.desc}"
                  </p>
                </div>

                {/* Footer Actions */}
                <div className="p-6 mt-6 border-t border-slate-50 bg-slate-50/50 flex gap-3">
                  {company.portfolio && (
                    <a 
                      href={company.portfolio.startsWith('http') ? company.portfolio : `https://${company.portfolio}`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex-1 py-3 bg-white border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-600 flex items-center justify-center gap-2 hover:bg-slate-50 hover:text-slate-900 transition-all"
                    >
                      <Globe size={14} /> Website
                    </a>
                  )}
                  {company.linkedin && (
                    <a 
                      href={company.linkedin.startsWith('http') ? company.linkedin : `https://${company.linkedin}`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex-1 py-3 bg-[#0077b5] text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-[#006097] transition-all shadow-lg shadow-blue-500/20"
                    >
                      LinkedIn <ExternalLink size={12} />
                    </a>
                  )}
                  {!company.portfolio && !company.linkedin && (
                    <button disabled className="w-full py-3 bg-slate-100 text-slate-400 rounded-xl text-[10px] font-black uppercase tracking-widest cursor-not-allowed">
                      Info Terbatas
                    </button>
                  )}
                </div>
              </div>
            );
          }) : (
            <div className="col-span-full py-24 text-center border-2 border-dashed border-slate-200 rounded-[3rem] bg-slate-50/30">
              <Building className="w-12 h-12 text-slate-200 mx-auto mb-4" />
              <p className="text-slate-400 font-bold uppercase tracking-widest">Tidak ada perusahaan ditemukan</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CompaniesPage;
