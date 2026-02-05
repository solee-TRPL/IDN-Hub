
import React from 'react';
import { 
  Trophy, 
  Target, 
  Zap, 
  ShieldCheck, 
  Users, 
  Briefcase, 
  LayoutDashboard, 
  Award, 
  MessageCircle,
  TrendingUp,
  Brain,
  Info,
  ShoppingCart,
  LayoutGrid,
  Search,
  FileText,
  Building,
  Settings,
  PieChart,
  Send,
  Store,
  Sliders
} from 'lucide-react';
import { UserRole } from './types';

export const COLORS = {
  primary: '#db1514',
};

// Navigasi untuk Alumni
export const ALUMNI_NAV_LINKS = [
  { name: 'Home', path: '/', icon: <LayoutDashboard className="w-5 h-5" /> },
  { name: 'Community', path: '/community', icon: <Users className="w-5 h-5" /> },
  { name: 'Partner', path: '/companies', icon: <Building className="w-5 h-5" /> }, // New Menu
  { name: 'Jobs', path: '/jobs', icon: <Briefcase className="w-5 h-5" /> },
  { name: 'Misi', path: '/misi', icon: <Target className="w-5 h-5" /> },
  { name: 'Store', path: '/store', icon: <ShoppingCart className="w-5 h-5" /> },
  { name: 'Rank', path: '/leaderboard', icon: <Trophy className="w-5 h-5" /> },
  { name: 'Skill', path: '/skill', icon: <Award className="w-5 h-5" /> },
];

// Navigasi untuk Partner
export const PARTNER_NAV_LINKS = [
  { name: 'Statistik', path: '/', icon: <PieChart className="w-5 h-5" /> },
  { name: 'Community', path: '/community', icon: <Users className="w-5 h-5" /> },
  { name: 'Loker Saya', path: '/my-jobs', icon: <FileText className="w-5 h-5" /> },
  { name: 'Talent Search', path: '/talent-search', icon: <Users className="w-5 h-5" /> },
  { name: 'Company Info', path: '/company-info', icon: <Building className="w-5 h-5" /> },
  { name: 'Post Feed', path: '/partner-feed', icon: <Send className="w-5 h-5" /> },
  { name: 'Level Info', path: '/level-info', icon: <Info className="w-5 h-5" /> },
];

// Navigasi untuk Admin
export const ADMIN_NAV_LINKS = [
  { name: 'Dashboard', path: '/', icon: <LayoutDashboard className="w-5 h-5" /> },
  { name: 'Community', path: '/community', icon: <Users className="w-5 h-5" /> },
  { name: 'User Management', path: '/users', icon: <Users className="w-5 h-5" /> },
  { name: 'Jobs Control', path: '/jobs-admin', icon: <Briefcase className="w-5 h-5" /> },
  { name: 'Kelola Misi', path: '/missions-admin', icon: <Target className="w-5 h-5" /> },
  { name: 'Kelola Toko', path: '/store-admin', icon: <Store className="w-5 h-5" /> },
  { name: 'Post Feed', path: '/partner-feed', icon: <Send className="w-5 h-5" /> },
  { name: 'Kelola EXP', path: '/xp-admin', icon: <Sliders className="w-5 h-5" /> },
];

export const NAVIGATION_LINKS = ALUMNI_NAV_LINKS; // Default

export const BADGE_COLORS: Record<string, string> = {
  Newbie: 'bg-slate-100 text-slate-600',
  Pro: 'bg-blue-100 text-blue-600',
  Expert: 'bg-purple-100 text-purple-600',
  Legend: 'bg-amber-100 text-amber-600 border border-amber-300',
};
