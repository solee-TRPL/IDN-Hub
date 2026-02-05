import React, { useState, useEffect, useRef } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link,
  useLocation,
  Navigate,
} from "react-router-dom";
import { User, UserRole, BadgeTier, UserStatus } from "./types";
import { supabase } from "./lib/supabase";
// Shared pages
import LandingPage from "./pages/shared/LandingPage";
import Dashboard from "./pages/shared/Dashboard";
import JobBoard from "./pages/shared/JobBoard";
import JobDetailPage from "./pages/shared/JobDetailPage";
import Leaderboard from "./pages/shared/Leaderboard";
import CommunityPage from "./pages/shared/CommunityPage";
import LevelPage from "./pages/shared/LevelPage";
import OnboardingPage from "./pages/shared/OnboardingPage";
import CompaniesPage from "./pages/shared/CompaniesPage";
// Alumni pages
import QuizPage from "./pages/alumni/QuizPage";
import MissionsPage from "./pages/alumni/MissionsPage";
import StorePage from "./pages/alumni/StorePage";
import SkillTreePage from "./pages/alumni/SkillTreePage";
import ProfilePage from "./pages/alumni/ProfilePage";
// Partner pages
import TalentSearchPage from "./pages/partner/TalentSearchPage";
import TalentDetailPage from "./pages/partner/TalentDetailPage";
import MyJobsPage from "./pages/partner/MyJobsPage";
import PartnerFeedPage from "./pages/partner/PartnerFeedPage";
import CompanyInfoPage from "./pages/partner/CompanyInfoPage";
// Admin pages
import AdminStorePage from "./pages/admin/AdminStorePage";
import AdminMissionsPage from "./pages/admin/AdminMissionsPage";
import AdminJobsPage from "./pages/admin/AdminJobsPage";
import UserManagementPage from "./pages/admin/UserManagementPage";
import AdminExpPage from "./pages/admin/AdminExpPage";
import {
  ADMIN_NAV_LINKS,
  ALUMNI_NAV_LINKS,
  PARTNER_NAV_LINKS,
} from "./constants";
import {
  LogOut,
  User as UserIcon,
  Bell,
  Menu,
  X,
  ChevronDown,
  Settings,
  ShieldAlert,
  Briefcase,
  Zap,
  UserCircle,
  Building,
  Edit3,
} from "lucide-react";

const SESSION_KEY = "idn_talent_session";

// Fungsi Helper untuk menghitung tier berdasarkan XP
export const calculateBadge = (points: number): BadgeTier => {
  if (points <= 500) return BadgeTier.NEWBIE;
  if (points <= 2000) return BadgeTier.SPECIALIST;
  if (points <= 5000) return BadgeTier.EXPERT;
  return BadgeTier.LEGEND;
};

const AppContent: React.FC<{
  user: User;
  logout: () => void;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}> = ({ user, logout, setUser }) => {
  const location = useLocation();
  const [isMoreDropdownOpen, setIsMoreDropdownOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  // Sync user profile from Supabase in real-time
  useEffect(() => {
    if (!user.id || user.id.startsWith("dummy")) return;

    const profileSubscription = supabase
      .channel(`profile_realtime_${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "profiles",
          filter: `id=eq.${user.id}`,
        },
        (payload: any) => {
          const newData = payload.new;
          setUser((prev) => {
            if (!prev) return null;

            return {
              ...prev,
              points: newData.points,
              streak: newData.streak,
              trustScore: newData.trust_score,
              badge: calculateBadge(newData.points),
              name: newData.name,
              bio: newData.bio,
              skills: newData.skills || [],
              subskillProgress: newData.subskill_progress || {},
              avatarUrl: newData.avatar_url,
              certificates: newData.certificates || [],
              linkedin: newData.linkedin,
              portfolio: newData.portfolio,
              location: newData.location,
              trainingProgram: newData.training_program,
            };
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(profileSubscription);
    };
  }, [user.id, setUser]);

  const mainAlumniLinks = ALUMNI_NAV_LINKS.filter((l) =>
    ["Home", "Jobs", "Misi", "Community", "Partner"].includes(l.name),
  );
  const moreAlumniLinks = ALUMNI_NAV_LINKS.filter((l) =>
    ["Skill", "Rank", "Level Info", "Store"].includes(l.name),
  );
  const mainPartnerLinks = PARTNER_NAV_LINKS.filter((l) =>
    ["Statistik", "Community", "Loker Saya"].includes(l.name),
  );
  const morePartnerLinks = PARTNER_NAV_LINKS.filter((l) =>
    ["Talent Search", "Company Info", "Post Feed", "Level Info"].includes(
      l.name,
    ),
  );
  const mainAdminLinks = ADMIN_NAV_LINKS.filter((l) =>
    ["Dashboard", "Community", "User Management", "Jobs Control"].includes(
      l.name,
    ),
  );
  const moreAdminLinks = ADMIN_NAV_LINKS.filter((l) =>
    ["Kelola Misi", "Kelola Toko", "Post Feed", "Kelola EXP"].includes(l.name),
  );

  const currentMainLinks =
    user.role === UserRole.ADMIN
      ? mainAdminLinks
      : user.role === UserRole.PARTNER
        ? mainPartnerLinks
        : mainAlumniLinks;
  const currentMoreLinks =
    user.role === UserRole.PARTNER
      ? morePartnerLinks
      : user.role === UserRole.ALUMNI
        ? moreAlumniLinks
        : user.role === UserRole.ADMIN
          ? moreAdminLinks
          : [];
  const isMoreActive = currentMoreLinks.some(
    (l) => l.path === location.pathname,
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      )
        setIsMoreDropdownOpen(false);
      if (
        profileDropdownRef.current &&
        !profileDropdownRef.current.contains(event.target as Node)
      )
        setIsProfileDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="flex flex-col h-screen bg-white overflow-hidden">
      <header className="h-[72px] bg-white border-b border-slate-100 flex items-center px-4 md:px-10 shrink-0 z-50">
        <div className="flex items-center gap-3 shrink-0">
          <img
            src="./assets/Logo-Background.png"
            alt="Logo"
            className="w-9 h-9 object-contain"
          />
          <div className="flex flex-col leading-none">
            <span className="text-base font-black tracking-tight text-[#1a202c] uppercase">
              TALENT HUB
            </span>
            <span className="text-[9px] font-bold text-id-red uppercase tracking-widest mt-0.5">
              ID-Networkers
            </span>
          </div>
        </div>

        <nav className="hidden lg:flex h-full items-center gap-2 ml-10">
          {currentMainLinks.map((link) => (
            <Link
              key={link.name}
              to={link.path}
              className={`relative h-full flex items-center px-4 text-[11px] font-black uppercase tracking-wider transition-all ${location.pathname === link.path ? "text-slate-900" : "text-slate-500 hover:text-slate-800"}`}
            >
              {link.name}
              {location.pathname === link.path && (
                <div className="absolute bottom-0 left-0 w-full h-0.5 bg-slate-900 rounded-full"></div>
              )}
            </Link>
          ))}
          {currentMoreLinks.length > 0 && (
            <div className="relative h-full" ref={dropdownRef}>
              <button
                onClick={() => setIsMoreDropdownOpen(!isMoreDropdownOpen)}
                className={`relative h-full flex items-center gap-1.5 px-4 text-[11px] font-black uppercase tracking-wider transition-all ${isMoreActive ? "text-slate-900" : "text-slate-500 hover:text-slate-800"}`}
              >
                More{" "}
                <ChevronDown
                  size={14}
                  className={`transition-transform ${isMoreDropdownOpen ? "rotate-180" : ""}`}
                />
                {isMoreActive && (
                  <div className="absolute bottom-0 left-0 w-full h-0.5 bg-slate-900 rounded-full"></div>
                )}
              </button>
              {isMoreDropdownOpen && (
                <div className="absolute top-[72px] left-0 w-48 bg-white border border-slate-100 shadow-xl rounded-b-md py-2 animate-in fade-in slide-in-from-top-2 duration-200">
                  {currentMoreLinks.map((link) => (
                    <Link
                      key={link.name}
                      to={link.path}
                      onClick={() => setIsMoreDropdownOpen(false)}
                      className={`block px-5 py-3 text-[11px] font-black uppercase tracking-widest ${location.pathname === link.path ? "bg-slate-50 text-slate-900" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"}`}
                    >
                      {link.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </nav>

        <div className="flex-1"></div>

        <div className="flex items-center gap-2 md:gap-5">
          {user.role === UserRole.ALUMNI && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-lg group hover:border-id-red transition-all cursor-pointer">
              <Zap size={14} className="text-id-red fill-id-red" />
              <div className="flex flex-col items-start leading-none">
                <span className="text-[10px] font-black text-slate-900 tracking-tight">
                  {user.points.toLocaleString()} XP
                </span>
                <span className="text-[7px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                  Real-time Balance
                </span>
              </div>
            </div>
          )}

          <div
            className="flex items-center gap-4 border-l border-slate-100 pl-4 md:pl-6 ml-2 relative"
            ref={profileDropdownRef}
          >
            <button
              onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
              className="flex items-center gap-3 hover:bg-slate-50 p-1.5 rounded-xl transition-all"
            >
              <div className="flex flex-col items-end hidden sm:flex">
                <span className="text-[11px] font-black text-slate-800 uppercase leading-none">
                  {user.name}
                </span>
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.15em] mt-1">
                  {user.role}
                </span>
              </div>
              <div className="w-9 h-9 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400 border border-slate-200 overflow-hidden">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt="Avatar"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <UserCircle size={20} />
                )}
              </div>
              <ChevronDown
                size={14}
                className={`text-slate-300 transition-transform ${isProfileDropdownOpen ? "rotate-180" : ""}`}
              />
            </button>
            {isProfileDropdownOpen && (
              <div className="absolute top-[72px] right-0 w-56 bg-white border border-slate-100 shadow-2xl rounded-md py-2 animate-in fade-in slide-in-from-top-2 duration-200 z-[60]">
                {user.role === UserRole.ALUMNI && (
                  <Link
                    to="/profile"
                    onClick={() => setIsProfileDropdownOpen(false)}
                    className="flex items-center gap-3 px-5 py-3 text-[11px] font-black uppercase tracking-widest text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                  >
                    <Edit3 size={14} /> Edit Profile
                  </Link>
                )}
                {user.role === UserRole.PARTNER && (
                  <Link
                    to="/company-info"
                    onClick={() => setIsProfileDropdownOpen(false)}
                    className="flex items-center gap-3 px-5 py-3 text-[11px] font-black uppercase tracking-widest text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                  >
                    <Building size={14} /> Company Profile
                  </Link>
                )}
                <div className="h-px bg-slate-100 my-1"></div>
                <button
                  onClick={logout}
                  className="w-full flex items-center gap-3 px-5 py-3 text-[11px] font-black uppercase tracking-widest text-id-red hover:bg-red-50 transition-colors"
                >
                  <LogOut size={14} /> Keluar
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-white">
        <div className="flex-1 overflow-y-auto p-6 md:p-10 lg:p-14">
          <Routes>
            <Route path="/" element={<Dashboard user={user} />} />
            <Route path="/jobs" element={<JobBoard user={user} />} />
            <Route path="/jobs/:id" element={<JobDetailPage user={user} />} />
            <Route path="/companies" element={<CompaniesPage />} />
            <Route path="/leaderboard" element={<Leaderboard user={user} />} />
            <Route path="/quiz" element={<QuizPage user={user} />} />
            <Route path="/community" element={<CommunityPage user={user} />} />
            <Route path="/level" element={<LevelPage user={user} />} />
            <Route path="/level-info" element={<LevelPage user={user} />} />
            <Route
              path="/misi"
              element={<MissionsPage user={user} setUser={setUser} />}
            />
            <Route path="/store" element={<StorePage user={user} />} />
            <Route
              path="/skill"
              element={<SkillTreePage user={user} setUser={setUser} />}
            />
            <Route
              path="/profile"
              element={
                <ProfilePage
                  user={user}
                  onUpdate={(updated: User) => setUser(updated)}
                />
              }
            />
            <Route path="/talent-search" element={<TalentSearchPage />} />
            <Route
              path="/talent/:id"
              element={<TalentDetailPage user={user} />}
            />
            <Route path="/my-jobs" element={<MyJobsPage user={user} />} />
            <Route
              path="/partner-feed"
              element={<PartnerFeedPage user={user} />}
            />
            <Route
              path="/company-info"
              element={
                <CompanyInfoPage
                  user={user}
                  onUpdate={(updated: User) => setUser(updated)}
                />
              }
            />
            <Route path="/store-admin" element={<AdminStorePage />} />
            <Route path="/missions-admin" element={<AdminMissionsPage />} />
            <Route path="/jobs-admin" element={<AdminJobsPage />} />
            <Route path="/users" element={<UserManagementPage />} />
            <Route path="/xp-admin" element={<AdminExpPage />} />
          </Routes>
        </div>
      </main>
    </div>
  );
};

const App: React.FC = () => {
  // Inisialisasi state dari localStorage jika ada
  const [user, setUser] = useState<User | null>(() => {
    const savedSession = localStorage.getItem(SESSION_KEY);
    try {
      return savedSession ? JSON.parse(savedSession) : null;
    } catch (e) {
      console.error("Session parse error:", e);
      return null;
    }
  });

  // Efek untuk menyimpan user ke localStorage setiap kali state berubah
  useEffect(() => {
    if (user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }, [user]);

  const handleLogout = () => {
    setUser(null);
  };

  const login = async (role: UserRole, email?: string) => {
    if (!email) {
      alert("Email wajib diisi untuk login.");
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const isDummy =
      normalizedEmail === "admin@gmail.com" ||
      normalizedEmail === "alumni@gmail.com" ||
      normalizedEmail === "partner@gmail.com" ||
      normalizedEmail === "patner@gmail.com";

    const demoConfigs = {
      "admin@gmail.com": {
        name: "Admin Demo",
        role: UserRole.ADMIN,
        points: 9999,
        badge: BadgeTier.LEGEND,
      },
      "alumni@gmail.com": {
        name: "Alumni Demo",
        role: UserRole.ALUMNI,
        points: 2450,
        badge: BadgeTier.EXPERT,
      },
      "partner@gmail.com": {
        name: "Partner Demo",
        role: UserRole.PARTNER,
        points: 0,
        badge: BadgeTier.LEGEND,
      },
      "patner@gmail.com": {
        name: "Partner Demo",
        role: UserRole.PARTNER,
        points: 0,
        badge: BadgeTier.LEGEND,
      },
    };

    let profile = null;

    try {
      const { data, error: dbError } = await supabase
        .from("profiles")
        .select("*")
        .eq("email", normalizedEmail)
        .single();

      profile = data;

      if (isDummy && !profile) {
        const config = demoConfigs[normalizedEmail as keyof typeof demoConfigs];
        const { data: inserted } = await supabase
          .from("profiles")
          .insert({
            email: normalizedEmail,
            name: config.name,
            role: config.role,
            status: UserStatus.ACTIVE,
            points: config.points,
            badge: config.badge,
            skills:
              config.role === UserRole.ALUMNI ? ["Networking", "Cisco"] : [],
            subskill_progress: {},
          })
          .select()
          .single();
        profile = inserted;
      }
    } catch (e) {
      console.error("Login Error:", e);
    }

    if (!profile) {
      alert(`Email '${email}' tidak terdaftar di sistem.`);
      return;
    }

    if (profile.status === UserStatus.PENDING) {
      if (profile.role === UserRole.PARTNER) {
        alert(
          "AKSES DIBATASI: Akun Perusahaan Anda sedang dalam tahap peninjauan Admin.",
        );
      } else {
        alert("AKSES DIBLOKIR: Akun Alumni Anda belum diaktivasi.");
      }
      return;
    }

    const userData: User = {
      id: profile.id || "unknown",
      name: profile.name || "User",
      email: profile.email || normalizedEmail,
      role: (profile.role as UserRole) || UserRole.ALUMNI,
      status: (profile.status as UserStatus) || UserStatus.ACTIVE,
      points: profile.points || 0,
      streak: profile.streak || 0,
      trustScore: profile.trust_score || 50,
      badge: calculateBadge(profile.points || 0),
      skills: profile.skills || [],
      subskillProgress: profile.subskill_progress || {},
      batch: profile.batch,
      trainingProgram: profile.training_program,
      bio: profile.bio,
      avatarUrl: profile.avatar_url,
      // TAMBAHKAN MAPPING DATA BARU DI SINI
      certificates: profile.certificates || [],
      linkedin: profile.linkedin,
      portfolio: profile.portfolio,
      location: profile.location,
    };

    setUser(userData);
  };

  return (
    <Router>
      <Routes>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route
          path="*"
          element={
            user ? (
              <AppContent user={user} logout={handleLogout} setUser={setUser} />
            ) : (
              <LandingPage onLogin={login} />
            )
          }
        />
      </Routes>
    </Router>
  );
};

export default App;
