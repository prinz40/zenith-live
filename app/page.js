'use client';
import { useState, useEffect, useRef } from 'react';
import { supabase, getCurrentProfile } from '../lib/supabase';
import SocialHub from '../components/SocialHub';
import InboxHub from '../components/InboxHub';
import WalletHub from '../components/WalletHub';
import LiveCallHub from '../components/LiveCallHub';
import PlayLounge from '../components/PlayLounge';
import AdminHub, { FOUNDER_EMAIL } from '../components/AdminHub';
import UserProfileModal from '../components/UserProfileModal';
import { Flame, Globe, Compass, Gamepad2, Video, MessageCircle, Crown, Lock, Coins, Search, ShieldCheck, Sparkles, X, User, LogOut, Pencil, Camera, Save, Check, ArrowLeft, RefreshCw, Images, SlidersHorizontal, Settings, Bell, Eye, EyeOff } from 'lucide-react';
const COUNTRIES = ['All Countries', 'Nigeria', 'Ghana', 'Kenya', 'South Africa', 'USA', 'UK', 'Canada', 'Brazil', 'Germany', 'France', 'Italy', 'Spain', 'Netherlands', 'UAE', 'India', 'Philippines', 'Japan', 'Australia', 'Mexico', 'Colombia'];
export default function ZenithLiveApp() {
  const [activeTab, setActiveTab] = useState('feed');
  const [currentUser, setCurrentUser] = useState(null);
  const [myProfile, setMyProfile] = useState(null);
  const [users, setUsers] = useState([]);
  const [countryFilter, setCountryFilter] = useState('All Countries');
  const [searchQuery, setSearchQuery] = useState('');
  const [minAge, setMinAge] = useState(18); const [maxAge, setMaxAge] = useState(60);
  const [verifiedOnly, setVerifiedOnly] = useState(false); const [vipOnly, setVipOnly] = useState(false); const [onlineOnly, setOnlineOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false); const [searching, setSearching] = useState(false); const [searchCount, setSearchCount] = useState(0);
  const [selectedChatUser, setSelectedChatUser] = useState(null);
  const [activeCallUser, setActiveCallUser] = useState(null);
  const [viewingUser, setViewingUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [isSignUp, setIsSignUp] = useState(true);
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [fullName, setFullName] = useState(''); const [age, setAge] = useState('22'); const [country, setCountry] = useState('Nigeria'); const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(false); const [showPaywall, setShowPaywall] = useState(false); const [authMessage, setAuthMessage] = useState('');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState(''); const [editAge, setEditAge] = useState('22'); const [editCountry, setEditCountry] = useState('Nigeria'); const [editBio, setEditBio] = useState(''); const [editAvatar, setEditAvatar] = useState(''); const [editCover, setEditCover] = useState('');
  const [savingProfile, setSavingProfile] = useState(false); const [uploadingAvatar, setUploadingAvatar] = useState(false); const [uploadingCover, setUploadingCover] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [settings, setSettings] = useState({ notifications: true, showAge: true, showCountry: true, privateProfile: false, allowMessages: true });
  const [showVerify, setShowVerify] = useState(false); const [verifyStep, setVerifyStep] = useState(1); const [verifySelfie, setVerifySelfie] = useState(null); const [verifySubmitting, setVerifySubmitting] = useState(false); const [cameraError, setCameraError] = useState('');
  const [verifyProgress, setVerifyProgress] = useState(0); const [verifyStatus, setVerifyStatus] = useState('Put your face in the oval');
  const [showAvatarPicker, setShowAvatarPicker] = useState(false); const [showCoverPicker, setShowCoverPicker] = useState(false);
  const videoRef = useRef(null); const canvasRef = useRef(null); const streamRef = useRef(null); const prevFrameRef = useRef(null);
  const avatarGalleryRef = useRef(null); const avatarCameraRef = useRef(null); const coverGalleryRef = useRef(null); const coverCameraRef = useRef(null);
  useEffect(() => { const init = async () => { const { data: { session } } = await supabase.auth.getSession(); if (session?.user) { setCurrentUser(session.user); await fetchProfile(session.user.id); } await fetchUsers(); }; init(); const { data: listener } = supabase.auth.onAuthStateChange(async (_ev, session) => { setCurrentUser(session?.user || null); if (session?.user) await fetchProfile(session.user.id); else setMyProfile(null); }); return () => listener.subscription.unsubscribe(); }, []);
  useEffect(() => { const t = setTimeout(() => { if (activeTab === 'discover') fetchUsers(); }, 500); return () => clearTimeout(t); }, [searchQuery, countryFilter, minAge, maxAge, verifiedOnly, vipOnly, onlineOnly, activeTab]);
  const fetchProfile = async (uid) => { const profile = await getCurrentProfile(); if (profile) { setMyProfile(profile); syncEditForm(profile); return; } const { data } = await supabase.from('profiles').select('*').eq('id', uid).single(); if (data) { setMyProfile(data); syncEditForm(data); } };
  const syncEditForm = (p) => { setEditName(p.full_name || ''); setEditAge(String(p.age || 22)); setEditCountry(p.country || 'Nigeria'); setEditBio(p.bio || ''); setEditAvatar(p.avatar_url || ''); setEditCover(p.cover_photo_url || ''); };
  const refreshProfile = async () => { if (currentUser) await fetchProfile(currentUser.id); await fetchUsers(); };
  const fetchUsers = async () => {
    setSearching(true);
    try {
      let q = supabase.from('profiles').select('*', { count: 'exact' }).gte('age', Number(minAge) || 18).lte('age', Number(maxAge) || 99).order('created_at', { ascending: false }).limit(100);
      if (countryFilter !== 'All Countries') q = q.eq('country', countryFilter);
      if (verifiedOnly) q = q.eq('is_verified', true);
      if (vipOnly) q = q.eq('is_vip', true);
      if (onlineOnly) q = q.eq('is_online', true);
      const { data, count } = await q;
      let list = data || [];
      const term = searchQuery.trim().toLowerCase();
      if (term) list = list.filter(u => (u.full_name || '').toLowerCase().includes(term) || (u.bio || '').toLowerCase().includes(term) || (u.country || '').toLowerCase().includes(term));
      setUsers(list); setSearchCount(count ?? list.length);
    } finally { setSearching(false); }
  };
  const handleSaveProfile = async () => {
    if (!currentUser) return; if (!editName.trim()) { setAuthMessage('Please enter your full name.'); return; } const ageNum = Number(editAge); if (ageNum < 18) { setAuthMessage('You must be 18+ to join Zenith Live.'); return; } setSavingProfile(true);
    try { const { data, error } = await supabase.from('profiles').update({ full_name: editName.trim(), age: ageNum, country: editCountry, bio: editBio.trim(), avatar_url: editAvatar.trim() || null, cover_photo_url: editCover.trim() || null, updated_at: new Date().toISOString() }).eq('id', currentUser.id).select().single(); if (error) throw error; setMyProfile(data); setIsEditingProfile(false); setAuthMessage('Profile updated successfully! ✅'); await fetchUsers(); } catch (err) { setAuthMessage('Could not save profile: ' + err.message); } finally { setSavingProfile(false); }
  };
  const handleAvatarUpload = async (e) => { const file = e.target.files?.[0]; if (!file || !currentUser) return; setUploadingAvatar(true); setShowAvatarPicker(false); try { const ext = file.name.split('.').pop(); const path = `${currentUser.id}/avatar-${Date.now()}.${ext}`; const { error } = await supabase.storage.from('zenith-media').upload(path, file, { upsert: true }); if (error) throw error; const { data } = supabase.storage.from('zenith-media').getPublicUrl(path); setEditAvatar(data.publicUrl); setAuthMessage('Photo uploaded! Tap Save Profile to apply it.'); } catch (err) { setAuthMessage('Upload failed: ' + err.message); } finally { setUploadingAvatar(false); } };
  const handleCoverUpload = async (e) => { const file = e.target.files?.[0]; if (!file || !currentUser) return; setUploadingCover(true); setShowCoverPicker(false); try { const ext = file.name.split('.').pop(); const path = `${currentUser.id}/cover-${Date.now()}.${ext}`; const { error } = await supabase.storage.from('zenith-media').upload(path, file, { upsert: true }); if (error) throw error; const { data } = supabase.storage.from('zenith-media').getPublicUrl(path); setEditCover(data.publicUrl); setAuthMessage('Cover uploaded! Tap Save Profile to apply it.'); } catch (err) { setAuthMessage('Cover upload failed: ' + err.message); } finally { setUploadingCover(false); } };
  const handleAuth = async (e) => {
    e.preventDefault(); setLoading(true); setAuthMessage('');
    try { const ageNum = Number(age); if (isSignUp && ageNum < 18) throw new Error('You must be 18+ to join Zenith Live.'); if (isSignUp && !fullName.trim()) throw new Error('Please enter your full name.'); if (isSignUp) { const { data, error } = await supabase.auth.signUp({ email: email.trim().toLowerCase(), password, options: { data: { full_name: fullName, age: ageNum, country, bio } } }); if (error) throw error; if (data.user) { const { error: pe } = await supabase.from('profiles').upsert({ id: data.user.id, full_name: fullName, email: email.trim().toLowerCase(), age: ageNum, country, bio, coins: 50, is_vip: false, is_verified: false, is_online: true, last_seen: new Date().toISOString() }); if (pe) throw new Error(pe.message); } if (!data.session) { setAuthMessage('Account created! Check your email to confirm, then Sign In.'); setIsSignUp(false); } else { setCurrentUser(data.user); await fetchProfile(data.user.id); await fetchUsers(); setShowAuth(false); setAuthMessage('Welcome to Zenith Live! +50 Coins credited.'); } } else { const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password }); if (error) throw error; await supabase.from('profiles').update({ is_online: true, last_seen: new Date().toISOString() }).eq('id', data.user.id); setCurrentUser(data.user); await fetchProfile(data.user.id); await fetchUsers(); setShowAuth(false); setAuthMessage('Welcome back to Zenith Live!'); } } catch (err) { setAuthMessage(err.message || 'Authentication failed.'); } finally { setLoading(false); }
  };
  const isVip = myProfile?.is_vip || false;
  const requireVip = (action) => { if (!currentUser) { setShowAuth(true); return; } if (!isVip) { setShowPaywall(true); return; } action(); };
  const handleStartCall = (user, type) => {
    const callType = type || 'video';
    const norm = { id: user.id || user.user_id, full_name: user.name || user.full_name || 'Zenith Member', country: user.country || 'Global', avatar_url: user.avatar_url, is_vip: user.is_vip, age: user.age || 22, callType: callType, isVoiceOnly: callType === 'voice' };
    requireVip(() => { setActiveCallUser(norm); setActiveTab('live'); });
  };
  const handleOpenChat = (user) => {
    const norm = { id: user.id || user.user_id, full_name: user.name || user.full_name || 'Zenith Member', country: user.country || 'Global', avatar_url: user.avatar_url, is_vip: user.is_vip, age: user.age || 22 };
    requireVip(() => { setSelectedChatUser(norm); setActiveTab('inbox'); });
  };
  const activateVip = async () => { setShowPaywall(false); setAuthMessage('VIP payment coming soon. Please contact Founder to activate VIP manually for now.'); };
  const goHome = () => setActiveTab('feed');
  const startCamera = async () => { setCameraError(''); try { const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false }); streamRef.current = stream; if (videoRef.current) videoRef.current.srcObject = stream; } catch (e) { setCameraError('Camera blocked. Please Allow Camera in your browser / WhatsApp browser settings, then tap Retry.'); } };
  const stopCamera = () => { if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; } };
  const openVerify = () => { if (!currentUser) { setShowAuth(true); return; } if ((myProfile?.age || 18) < 18) { setAuthMessage('You must be 18+ to verify.'); return; } setVerifyStep(1); setVerifySelfie(null); setVerifyProgress(0); setVerifyStatus('Put your face in the oval'); setShowVerify(true); setTimeout(() => startCamera(), 300); };
  const closeVerify = () => { stopCamera(); setShowVerify(false); };
  const captureSelfie = () => { const v = videoRef.current; const c = canvasRef.current; if (!v || !c) return; c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); setVerifySelfie(c.toDataURL('image/jpeg', 0.85)); setVerifyStep(4); };
  useEffect(() => {
    if (!showVerify || verifyStep === 4) return;
    const interval = setInterval(() => {
      const v = videoRef.current; const c = canvasRef.current; if (!v || !c || v.readyState !== 4) return;
      c.width = 80; c.height = 60; const ctx = c.getContext('2d'); ctx.drawImage(v, 0, 0, 80, 60); const data = ctx.getImageData(0, 0, 80, 60).data;
      let diff = 0; if (prevFrameRef.current) { for (let i = 0; i < data.length; i += 4) { diff += Math.abs(data[i] - prevFrameRef.current[i]); } }
      prevFrameRef.current = new Uint8ClampedArray(data); const movement = diff / (80 * 60);
      if (verifyStep === 1) { if (movement > 2) { setVerifyStatus('Movement detected! Hold still - Face Centered ✅'); setVerifyProgress(p => Math.min(100, p + 25)); } else setVerifyStatus('Put your face in the oval - Hold still'); if (verifyProgress >= 100) { setVerifyStep(2); setVerifyProgress(0); setVerifyStatus('Now TURN LEFT slowly...'); } }
      if (verifyStep === 2) { setVerifyStatus('Turn your head LEFT... Keep turning...'); if (movement > 12) { setVerifyProgress(p => Math.min(100, p + 20)); setVerifyStatus('Left turn detected! Keep going... ✅'); } if (verifyProgress >= 100) { setVerifyStep(3); setVerifyProgress(0); setVerifyStatus('Now TURN RIGHT...'); } }
      if (verifyStep === 3) { setVerifyStatus('Turn your head RIGHT... Then face center...'); if (movement > 12) { setVerifyProgress(p => Math.min(100, p + 20)); setVerifyStatus('Right turn detected! ✅ Now face center...'); } if (verifyProgress >= 100) { captureSelfie(); setVerifyStatus('Perfect! Selfie captured ✅'); } }
    }, 500);
    return () => clearInterval(interval);
  }, [showVerify, verifyStep, verifyProgress]);
  const submitVerification = async () => {
    if (!verifySelfie) return; setVerifySubmitting(true);
    try { const blob = await (await fetch(verifySelfie)).blob(); const path = `${currentUser.id}/verify-${Date.now()}.jpg`; const { error: upErr } = await supabase.storage.from('zenith-media').upload(path, blob, { upsert: true }); if (upErr) throw upErr; const { data } = supabase.storage.from('zenith-media').getPublicUrl(path); const { error } = await supabase.from('selfie_verifications').insert({ user_id: currentUser.id, full_name: myProfile?.full_name || fullName, age: myProfile?.age || Number(age) || 22, selfie_url: data.publicUrl, status: 'pending' }); if (error) throw error; closeVerify(); setAuthMessage('✅ Live Selfie submitted! Founder will review it and give you Verified Badge.'); } catch (e) { setAuthMessage('Verification failed: ' + e.message); } finally { setVerifySubmitting(false); }
  };
  const filteredUsers = users;
    const isFounder = [currentUser?.email, myProfile?.email].some((e) => e?.trim().toLowerCase() === 'adelowokellyt@gmail.com');
  
  return (
<div className="min-h-[100dvh] flex flex-col bg-[#06060c] text-white w-full">
      <header className="sticky top-0 z-30 bg-[#06060c]/95 backdrop-blur border-b-2 border-amber-500/40 px-4 py-3 flex items-center justify-between">
        <button onClick={goHome} className="flex items-center gap-3"><img src="/logo.png" alt="Zenith Live" className="w-14 h-14 rounded-full object-cover object-top border-[3px] border-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.7)]" /><div className="text-left leading-none"><h1 className="font-black text-xl tracking-wider text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.8)]">ZENITH LIVE</h1><span className="text-[10px] text-amber-200/90 font-extrabold tracking-widest">GLOBAL CONNECT & PLAY • Tap Logo for Home</span></div></button>
        <div className="flex items-center gap-2 relative z-50">{isFounder && (<button type="button" onClick={() => setActiveTab('admin')} className="flex items-center gap-1 bg-rose-600 px-2.5 py-1 rounded-full text-xs font-extrabold text-white cursor-pointer active:scale-95">👑 Admin</button>)}<button type="button" onClick={() => setActiveTab('wallet')} className="flex items-center gap-1 bg-[#121224] border border-amber-500/40 px-2.5 py-1 rounded-full text-xs font-extrabold text-amber-400 cursor-pointer active:scale-95"><Coins className="w-3.5 h-3.5" /> {myProfile?.coins ?? 50}</button><button type="button" onClick={() => setShowPaywall(true)} className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold cursor-pointer ${isVip ? 'zenith-gold' : 'zenith-royal'}`}><Crown className="w-3.5 h-3.5" /> {isVip ? 'VIP' : 'Upgrade'}</button></div>
    
      </header>
      {authMessage && <div className="mx-4 mt-3 bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs p-3 rounded-xl">{authMessage}</div>}
      {activeTab !== 'feed' && (<button onClick={goHome} className="mx-4 mt-3 flex items-center gap-1 text-xs font-bold text-amber-400 bg-[#121224] border border-amber-500/20 px-3 py-2 rounded-xl w-fit"><ArrowLeft className="w-3.5 h-3.5" /> Back to Home / Feed</button>)}
      <main className="flex-1 p-4 space-y-4 pb-24">
                {activeTab === 'discover' && (<>
          <div className="space-y-2.5">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="🔍 Search name, bio, country... Live Global Search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[#121224] border border-slate-800 rounded-xl pl-9 pr-3 py-2.5 text-xs focus:outline-none focus:border-amber-500"
                />
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`border rounded-xl px-3 py-2.5 text-xs font-bold flex items-center gap-1 transition ${
                  showFilters ? 'zenith-gold border-amber-400' : 'bg-[#121224] border-amber-500/40 text-amber-300'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" /> Filters
              </button>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {[
                { label: '🌍 All', action: () => { setCountryFilter('All Countries'); setVipOnly(false); setVerifiedOnly(false); }, active: countryFilter === 'All Countries' && !vipOnly && !verifiedOnly },
                { label: '👑 VIPs', action: () => setVipOnly(!vipOnly), active: vipOnly },
                { label: '✓ Verified', action: () => setVerifiedOnly(!verifiedOnly), active: verifiedOnly },
                { label: '🇳🇬 Nigeria', action: () => setCountryFilter(countryFilter === 'Nigeria' ? 'All Countries' : 'Nigeria'), active: countryFilter === 'Nigeria' },
                { label: '🇬🇧 UK', action: () => setCountryFilter(countryFilter === 'United Kingdom' ? 'All Countries' : 'United Kingdom'), active: countryFilter === 'United Kingdom' },
                { label: '🇺🇸 USA', action: () => setCountryFilter(countryFilter === 'United States' ? 'All Countries' : 'United States'), active: countryFilter === 'United States' },
                { label: '🇬🇭 Ghana', action: () => setCountryFilter(countryFilter === 'Ghana' ? 'All Countries' : 'Ghana'), active: countryFilter === 'Ghana' },
                { label: '🇿🇦 South Africa', action: () => setCountryFilter(countryFilter === 'South Africa' ? 'All Countries' : 'South Africa'), active: countryFilter === 'South Africa' },
              ].map((pill) => (
                <button
                  key={pill.label}
                  type="button"
                  onClick={pill.action}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-[10px] font-extrabold border transition ${
                    pill.active
                      ? 'zenith-gold border-amber-300 shadow'
                      : 'bg-[#121224] border-slate-800 text-slate-300 hover:border-amber-500/40'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {showFilters && (
              <div className="bg-[#121224] border border-slate-700 rounded-2xl p-3 space-y-2.5">
                <div className="flex gap-2">
                  <select value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)} className="flex-1 bg-[#06060c] border border-slate-700 rounded-xl px-2 py-2 text-xs font-bold text-amber-300">
                    {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select value={minAge} onChange={(e) => setMinAge(e.target.value)} className="bg-[#06060c] border border-slate-700 rounded-xl px-2 py-2 text-xs">
                    {[18,21,25,30,35,40].map(a => <option key={a} value={a}>Age {a}+</option>)}
                  </select>
                  <select value={maxAge} onChange={(e) => setMaxAge(e.target.value)} className="bg-[#06060c] border border-slate-700 rounded-xl px-2 py-2 text-xs">
                    {[25,30,35,40,50,60,99].map(a => <option key={a} value={a}>Up to {a}</option>)}
                  </select>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <button onClick={() => setVerifiedOnly(!verifiedOnly)} className={`px-3 py-1.5 rounded-full text-[10px] font-bold ${verifiedOnly ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'}`}>✓ Verified Only</button>
                  <button onClick={() => setVipOnly(!vipOnly)} className={`px-3 py-1.5 rounded-full text-[10px] font-bold ${vipOnly ? 'zenith-gold' : 'bg-slate-800 text-slate-300'}`}>👑 VIP Only</button>
                  <button onClick={() => setOnlineOnly(!onlineOnly)} className={`px-3 py-1.5 rounded-full text-[10px] font-bold ${onlineOnly ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-slate-300'}`}>● Online Only</button>
                  <button onClick={() => { setSearchQuery(''); setCountryFilter('All Countries'); setMinAge(18); setMaxAge(60); setVerifiedOnly(false); setVipOnly(false); setOnlineOnly(false); }} className="px-3 py-1.5 rounded-full text-[10px] font-bold bg-red-500/20 text-red-300">Clear All</button>
                </div>
              </div>
            )}

            <p className="text-[10px] text-slate-400">
              {searching ? '🔍 Searching globally...' : `🌍 ${filteredUsers.length} members found — Tap card for full profile`}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {filteredUsers.length === 0 && (
              <div className="col-span-2 text-center py-8 text-xs text-slate-400 bg-[#10101e] rounded-2xl border border-slate-800">
                No members found yet — Try clearing filters or another country / name.
              </div>
            )}
            {filteredUsers.map((u) => (
              <div
                key={u.id}
                onClick={() => setViewingUser(u)}
                className={`zenith-card rounded-3xl overflow-hidden cursor-pointer transition hover:scale-[1.01] border {
                  u.is_vip ? 'border-amber-400/50 shadow-[0_6px_20px_rgba(251,191,36,0.15)]' : 'border-white/10'
                }`}
              >
                <div className="relative h-28 bg-gradient-to-br from-purple-900/60 via-slate-900 to-amber-900/40">
                  {u.avatar_url ? (
                    <img src={u.avatar_url} alt={u.full_name} className="w-full h-full object-cover object-top" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-3xl font-black text-amber-400">
                      {(u.full_name || 'Z')[0]}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0d0d1a] via-transparent to-black/30" />

                  <div className="absolute top-2 left-2 right-2 flex items-center justify-between">
                    <span className="bg-black/70 backdrop-blur px-2 py-0.5 rounded-full text-[9px] font-bold text-emerald-400 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> {u.country}
                    </span>
                    {u.is_vip && (
                      <span className="zenith-gold px-1.5 py-0.5 rounded-full text-[9px] font-black flex items-center gap-0.5 shadow">
                        <Crown className="w-2.5 h-2.5" /> VIP
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-3 space-y-2">
                  <div>
                    <p className="font-extrabold text-sm flex items-center gap-1 truncate text-white">
                      {u.full_name}, {u.age}
                      {u.is_verified && <ShieldCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                    </p>
                    <p className="text-[11px] text-slate-300 line-clamp-2 mt-0.5 min-h-[30px]">
                      {u.bio || 'Ready to connect & play on Zenith Live!'}
                    </p>
                  </div>

                  <div className="flex gap-1.5 pt-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        requireVip(() => {
                          setSelectedChatUser(u);
                          setActiveTab('inbox');
                        });
                      }}
                      className="flex-1 bg-slate-800 hover:bg-slate-700 py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1"
                    >
                      {!isVip && <Lock className="w-3 h-3 text-amber-400" />} Chat
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStartCall(u, 'video');
                      }}
                      className="flex-1 zenith-royal py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1"
                    >
                      <Video className="w-3 h-3" /> Call
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>)}
        
                                                           {activeTab === 'feed' && <SocialHub currentUser={currentUser} myProfile={myProfile} requireVip={requireVip} onStartCall={handleStartCall} onOpenChat={handleOpenChat} onViewProfile={async (uid, name) => { const found = users.find((u) => u.id === uid); if (found) { setViewingUser(found); return; } const { data } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle(); setViewingUser(data || { id: uid, full_name: name || 'Zenith Member' }); }} />}

                {activeTab === 'play' && <PlayLounge currentUser={currentUser} myProfile={myProfile} refreshProfile={refreshProfile} requireVip={requireVip} onOpenWallet={() => setActiveTab('wallet')} />}

        {activeTab === 'live' && <LiveCallHub currentUser={currentUser} myProfile={myProfile} activeCallUser={activeCallUser} setActiveCallUser={setActiveCallUser} refreshProfile={refreshProfile} requireVip={requireVip} />}
        {activeTab === 'inbox' && <InboxHub currentUser={currentUser} myProfile={myProfile} users={users} selectedChatUser={selectedChatUser} setSelectedChatUser={setSelectedChatUser} requireVip={requireVip} onStartCall={handleStartCall} />}

        {activeTab === 'wallet' && <WalletHub currentUser={currentUser} myProfile={myProfile} users={users} refreshProfile={refreshProfile} />}
        {activeTab === 'admin' && <AdminHub currentUser={currentUser} users={users} refreshUsers={fetchUsers} />}
        {activeTab === 'profile' && (
          <div className="zenith-card rounded-3xl overflow-hidden">
            {currentUser && myProfile ? (<>
              {!isEditingProfile ? (<>
                <div className="relative h-56 bg-black">
                  {myProfile.cover_photo_url ? <img src={myProfile.cover_photo_url} alt="Cover - Full" className="w-full h-full object-contain bg-black" /> : <div className="w-full h-full bg-gradient-to-r from-amber-500/30 via-purple-600/30 to-slate-800 flex items-center justify-center text-xs text-slate-300">No Cover Yet — Tap Edit to Add Full Cover</div>}
                  <div className="absolute -bottom-8 left-5"><div className="relative">{myProfile.avatar_url ? <img src={myProfile.avatar_url} alt="avatar" className="w-24 h-24 rounded-full object-cover border-4 border-[#10101e]" /> : <div className="w-24 h-24 rounded-full bg-slate-800 flex items-center justify-center border-4 border-[#10101e]"><User className="w-10 h-10 text-amber-400" /></div>}<span className="absolute bottom-1 right-1 w-5 h-5 rounded-full border-2 border-[#10101e] bg-emerald-400" /></div></div>
                  <span className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-extrabold ${isVip ? 'zenith-gold' : 'bg-black/60 text-slate-200'}`}>{isVip ? 'ROYAL VIP' : 'FREE TIER'}</span>
                </div>
                <div className="p-5 pt-10 space-y-3">
                  <div><h2 className="font-black text-lg text-amber-400 flex items-center gap-1.5">{myProfile.full_name}, {myProfile.age} {myProfile.is_verified && <ShieldCheck className="w-4 h-4 text-sky-400" />}</h2><p className="text-xs text-slate-400">{myProfile.country} • {myProfile.coins} Zenith Coins • <span className="text-emerald-400 font-bold">● Online</span></p><p className="text-[11px] text-slate-500 truncate">{currentUser.email}</p></div>
                  <p className="text-xs text-slate-300 bg-[#06060c] p-3 rounded-xl border border-amber-500/15">{myProfile.bio || 'No bio yet — tap Edit Profile to add one.'}</p>
                  {showSettings && (
                    <div className="bg-[#06060c] p-3 rounded-xl border border-amber-500/20 space-y-2.5">
                      <h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1"><Settings className="w-3.5 h-3.5" /> Profile Settings</h3>
                      {[
                        ['notifications', '🔔 Notifications', 'Likes, messages, gifts alerts'],
                        ['showAge', '👀 Show My Age', 'Others can see your age'],
                        ['showCountry', '🌍 Show My Country', 'Others can see your country'],
                        ['privateProfile', '🔒 Private Profile', 'Only approved people see you'],
                        ['allowMessages', '💬 Allow Messages From Everyone', 'Off = only friends can message'],
                      ].map(([key, label, desc]) => (
                        <label key={key} className="flex items-center justify-between gap-2 cursor-pointer"><span><span className="text-xs font-bold block">{label}</span><span className="text-[10px] text-slate-400">{desc}</span></span><input type="checkbox" checked={settings[key]} onChange={() => setSettings(s => ({ ...s, [key]: !s[key] }))} className="w-4 h-4 accent-amber-400" /></label>
                      ))}
                      <button onClick={() => { setAuthMessage('Settings saved! ✅'); setShowSettings(false); }} className="w-full zenith-gold py-2 rounded-xl text-xs font-extrabold">Save Settings</button>
                      <button onClick={() => setShowPrivacy(true)} className="w-full text-left text-[11px] text-sky-300 underline">📄 Read Privacy Policy</button>
                      <button onClick={() => setShowTerms(true)} className="w-full text-left text-[11px] text-sky-300 underline">📄 Read Terms of Service</button>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => { syncEditForm(myProfile); setIsEditingProfile(true); }} className="flex-1 bg-amber-500 text-black py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1"><Pencil className="w-3.5 h-3.5" /> Edit Profile</button>
                    {!isVip && <button onClick={() => setShowPaywall(true)} className="flex-1 zenith-gold py-2.5 rounded-xl text-xs font-extrabold">Upgrade VIP</button>}
                    {!myProfile.is_verified && <button onClick={openVerify} className="px-3.5 py-2.5 rounded-xl zenith-royal text-xs font-extrabold flex items-center gap-1"><Camera className="w-3.5 h-3.5" /> Verify 18+ Live Camera</button>}
                    <button onClick={() => setShowSettings(!showSettings)} className="px-3.5 py-2.5 rounded-xl bg-slate-800 text-xs font-bold flex items-center gap-1"><SlidersHorizontal className="w-3.5 h-3.5" /> Settings</button>
                    {isFounder && (<button onClick={() => setActiveTab('admin')} className="px-3.5 py-2.5 rounded-xl bg-rose-600 text-xs font-extrabold">Admin Panel</button>)}
                    <button onClick={() => supabase.auth.signOut()} className="px-3.5 py-2.5 rounded-xl bg-slate-800 text-xs font-bold flex items-center gap-1"><LogOut className="w-3.5 h-3.5" /> Logout</button>
                  </div>
                </div>
              </>) : (
                <div className="p-5 space-y-3">
                  <h3 className="font-black text-amber-400 flex items-center gap-2"><Pencil className="w-4 h-4" /> Edit Your Profile</h3>
                  <div className="space-y-1.5"><p className="text-xs font-bold text-slate-300">Cover Photo — Full Picture, No Crop</p><div className="relative h-44 rounded-xl overflow-hidden bg-black">{editCover ? <img src={editCover} alt="cover preview full" className="w-full h-full object-contain bg-black" /> : <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">No cover yet</div>}<button type="button" onClick={() => setShowCoverPicker(!showCoverPicker)} className="absolute bottom-2 right-2 cursor-pointer bg-black/70 px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1"><Camera className="w-3.5 h-3.5" /> {uploadingCover ? 'Uploading...' : 'Upload Cover'}</button></div>{showCoverPicker && (<div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => coverGalleryRef.current?.click()} className="bg-[#121224] border border-slate-700 rounded-xl py-2.5 text-[11px] font-bold flex items-center justify-center gap-1"><Images className="w-4 h-4 text-amber-400" /> Gallery / Folders</button><button type="button" onClick={() => coverCameraRef.current?.click()} className="bg-[#121224] border border-slate-700 rounded-xl py-2.5 text-[11px] font-bold flex items-center justify-center gap-1"><Camera className="w-4 h-4 text-emerald-400" /> Camera</button></div>)}<input ref={coverGalleryRef} type="file" accept="image/*" className="hidden" onChange={handleCoverUpload} /><input ref={coverCameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleCoverUpload} /></div>
                  <div className="flex items-center gap-3">{editAvatar ? <img src={editAvatar} alt="preview" className="w-16 h-16 rounded-full object-cover border-2 border-amber-400" /> : <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center"><Camera className="w-6 h-6 text-slate-400" /></div>}<button type="button" onClick={() => setShowAvatarPicker(!showAvatarPicker)} className="flex-1 cursor-pointer bg-slate-800 py-2.5 rounded-xl text-xs font-bold text-center">{uploadingAvatar ? 'Uploading...' : 'Upload Photo'}</button></div>{showAvatarPicker && (<div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => avatarGalleryRef.current?.click()} className="bg-[#121224] border border-slate-700 rounded-xl py-2.5 text-[11px] font-bold flex items-center justify-center gap-1"><Images className="w-4 h-4 text-amber-400" /> Gallery / Folders</button><button type="button" onClick={() => avatarCameraRef.current?.click()} className="bg-[#121224] border border-slate-700 rounded-xl py-2.5 text-[11px] font-bold flex items-center justify-center gap-1"><Camera className="w-4 h-4 text-emerald-400" /> Camera</button></div>)}<input ref={avatarGalleryRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} /><input ref={avatarCameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleAvatarUpload} />
                  <input placeholder="Full Name" value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" />
                  <div className="flex gap-2"><input type="number" min="18" max="99" placeholder="Age" value={editAge} onChange={(e) => setEditAge(e.target.value)} className="w-24 bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" /><select value={editCountry} onChange={(e) => setEditCountry(e.target.value)} className="flex-1 bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm">{COUNTRIES.slice(1).map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
                  <textarea placeholder="Your Bio..." value={editBio} onChange={(e) => setEditBio(e.target.value)} rows={3} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" />
                  <div className="flex gap-2"><button onClick={handleSaveProfile} disabled={savingProfile} className="flex-1 zenith-gold py-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1"><Save className="w-4 h-4" /> {savingProfile ? 'Saving...' : 'Save Profile'}</button><button onClick={() => setIsEditingProfile(false)} className="px-5 py-3 rounded-xl bg-slate-800 text-xs font-bold">Cancel</button></div>
                  <p className="text-[10px] text-slate-500 text-center flex items-center justify-center gap-1"><Check className="w-3 h-3 text-emerald-400" /> Changes show instantly in Discover & Feed.</p>
                </div>
              )}
            </>) : (<div className="p-5 text-center space-y-3"><p className="text-sm font-bold">Please Sign Up / Login to see your Profile</p><button onClick={() => setShowAuth(true)} className="zenith-gold px-5 py-2.5 rounded-xl text-xs font-extrabold">Sign Up / Login</button></div>)}
          </div>
        )}
      </main>
                            <nav className="fixed bottom-0 left-0 w-full bg-[#0a0a16]/95 backdrop-blur border-t border-amber-500/20 px-2 py-2 z-30">
        <div className="grid grid-cols-6 gap-1">
          <button onClick={() => setActiveTab('feed')} className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl ${activeTab === 'feed' ? 'text-amber-400 bg-amber-500/10' : 'text-slate-400'}`}><Flame className="w-5 h-5" /><span className="text-[9px] font-bold">Feed</span></button>
          <button onClick={() => setActiveTab('discover')} className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl ${activeTab === 'discover' ? 'text-amber-400 bg-amber-500/10' : 'text-slate-400'}`}><Globe className="w-5 h-5" /><span className="text-[9px] font-bold">Discover</span></button>
          <button onClick={() => setActiveTab('play')} className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl ${activeTab === 'play' ? 'text-amber-400 bg-amber-500/10' : 'text-slate-400'}`}><Gamepad2 className="w-5 h-5" /><span className="text-[9px] font-bold">Play</span></button>
          <button onClick={() => setActiveTab('live')} className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl ${activeTab === 'live' ? 'text-amber-400 bg-amber-500/10' : 'text-slate-400'}`}><Video className="w-5 h-5" /><span className="text-[9px] font-bold">Live</span></button>
          <button onClick={() => setActiveTab('inbox')} className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl ${activeTab === 'inbox' ? 'text-amber-400 bg-amber-500/10' : 'text-slate-400'}`}><MessageCircle className="w-5 h-5" /><span className="text-[9px] font-bold">Inbox</span></button>
          <button onClick={() => setActiveTab('profile')} className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl ${activeTab === 'profile' ? 'text-amber-400 bg-amber-500/10' : 'text-slate-400'}`}><User className="w-5 h-5" /><span className="text-[9px] font-bold">Profile</span></button>
        </div>
      </nav>
      {showAuth && (<div className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-4" onClick={() => setShowAuth(false)}><div className="w-full max-w-md bg-[#10101e] rounded-3xl p-5 space-y-3 border border-amber-500/20" onClick={(e) => e.stopPropagation()}><div className="flex items-center justify-between"><h2 className="font-black text-amber-400">{isSignUp ? 'Create Your Zenith Profile' : 'Welcome Back'}</h2><button onClick={() => setShowAuth(false)}><X className="w-5 h-5" /></button></div>{authMessage && <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs p-2.5 rounded-xl">{authMessage}</div>}<form onSubmit={handleAuth} className="space-y-2.5">{isSignUp && (<><input required placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" /><div className="flex gap-2"><input type="number" min="18" max="99" value={age} onChange={(e) => setAge(e.target.value)} className="w-24 bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" /><select value={country} onChange={(e) => setCountry(e.target.value)} className="flex-1 bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm">{COUNTRIES.slice(1).map((c) => <option key={c} value={c}>{c}</option>)}</select></div><textarea placeholder="Short Bio..." value={bio} onChange={(e) => setBio(e.target.value)} rows={2} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" /></>)}<input required type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" /><input required type="password" placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" /><button disabled={loading} className="w-full zenith-gold py-3 rounded-xl text-sm font-extrabold">{loading ? 'Please wait...' : isSignUp ? 'Create Account + Get 50 Coins' : 'Sign In'}</button></form><button onClick={() => setIsSignUp(!isSignUp)} className="w-full text-xs text-amber-400 font-bold">{isSignUp ? 'Already have account? Sign In' : 'New here? Create Account'}</button><p className="text-[10px] text-slate-500 text-center">By joining, you confirm you are 18+. See <button onClick={() => setShowPrivacy(true)} className="underline text-sky-300">Privacy</button> & <button onClick={() => setShowTerms(true)} className="underline text-sky-300">Terms</button>.</p></div></div>)}
            {showPaywall && (<div className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-4" onClick={() => setShowPaywall(false)}><div className="w-full max-w-md bg-[#10101e] rounded-3xl p-5 space-y-3 border border-amber-500/30" onClick={(e) => e.stopPropagation()}><div className="flex items-center justify-between"><h2 className="font-black text-amber-400 flex items-center gap-1.5"><Crown className="w-5 h-5" /> Royal VIP</h2><button onClick={() => setShowPaywall(false)}><X className="w-5 h-5" /></button></div><p className="text-xs text-slate-300">Unlock Chat, Calls, Groups, Games & VIP Badge. Search is free — Chat & Call need VIP.</p><button onClick={() => { setShowPaywall(false); setActiveTab('wallet'); }} className="w-full zenith-gold py-3 rounded-xl text-sm font-extrabold">Activate VIP — ₦7,500 (Paystack / USDT)</button><button onClick={() => setShowPaywall(false)} className="w-full bg-slate-800 py-2.5 rounded-xl text-xs font-bold">Maybe Later</button></div></div>)}
            
      {showVerify && (
        <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#10101e] rounded-3xl p-5 space-y-3 border border-amber-500/30 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between"><h2 className="font-black text-amber-400 flex items-center gap-1.5"><ShieldCheck className="w-5 h-5" /> Live 18+ Verification</h2><button onClick={closeVerify}><X className="w-5 h-5" /></button></div>
            <div className="flex gap-1">{[1,2,3,4].map(n => <div key={n} className={`flex-1 h-2 rounded-full ${verifyStep >= n ? 'bg-amber-400' : 'bg-slate-700'}`} />)}</div>
            <div className="bg-[#06060c] p-3 rounded-xl space-y-1"><p className="text-xs text-amber-300 font-bold">{verifyStatus}</p><div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden"><div className="h-full bg-emerald-400 transition-all" style={{ width: verifyProgress + '%' }} /></div><p className="text-[10px] text-slate-400">Step {verifyStep} of 3 — Move as directed, bar fills automatically.</p></div>
            {verifyStep === 1 && <p className="text-xs text-slate-200 bg-[#06060c] p-3 rounded-xl"><b>Step 1 — Face Center:</b> Look straight, hold still. Good light.</p>}
            {verifyStep === 2 && <p className="text-xs text-slate-200 bg-[#06060c] p-3 rounded-xl"><b>Step 2 — Turn Left:</b> Slowly turn head LEFT. Hold 2 sec.</p>}
            {verifyStep === 3 && <p className="text-xs text-slate-200 bg-[#06060c] p-3 rounded-xl"><b>Step 3 — Turn Right + Capture:</b> Turn RIGHT, face center, auto capture.</p>}
            {verifyStep === 4 && <p className="text-xs text-slate-200 bg-[#06060c] p-3 rounded-xl"><b>Step 4 — Review & Submit:</b> Check selfie, tap Submit.</p>}
            <div className="relative rounded-2xl overflow-hidden bg-black aspect-[3/4]">{verifySelfie && verifyStep === 4 ? <img src={verifySelfie} alt="Live Selfie" className="w-full h-full object-contain" /> : <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />}<div className="absolute inset-0 pointer-events-none flex items-center justify-center"><div className="w-48 h-64 rounded-full border-2 border-dashed border-amber-400/80" /></div></div>
            <canvas ref={canvasRef} className="hidden" />
            {cameraError && <div className="text-xs text-red-300 bg-red-500/10 p-2.5 rounded-xl">{cameraError}<button onClick={startCamera} className="ml-2 underline font-bold">Retry Camera</button></div>}
            <div className="flex gap-2">
              {verifyStep > 1 && verifyStep < 4 && <button onClick={() => { setVerifyStep(verifyStep - 1); setVerifyProgress(0); }} className="px-4 py-3 rounded-xl bg-slate-800 text-xs font-bold">Back</button>}
              {verifyStep === 3 && <button onClick={captureSelfie} className="flex-1 bg-rose-600 py-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1"><Camera className="w-4 h-4" /> Capture Live Selfie (Backup)</button>}
              {verifyStep === 4 && <><button onClick={() => { setVerifySelfie(null); setVerifyStep(3); setVerifyProgress(0); startCamera(); }} className="flex-1 bg-slate-800 py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1"><RefreshCw className="w-4 h-4" /> Retake</button><button onClick={submitVerification} disabled={verifySubmitting} className="flex-1 zenith-gold py-3 rounded-xl text-xs font-extrabold">{verifySubmitting ? 'Submitting...' : 'Submit for Review'}</button></>}
            </div>
            <p className="text-[10px] text-slate-500 text-center">Live camera only. Selfie used only for 18+ verification, never shown on profile.</p>
          </div>
        </div>
      )}
      <div className="text-center text-xs text-gray-400 py-6 pb-24">
        <p>© 2026 ZENITH LIVE - Global Connect & Play | 18+ Only</p>
        <p className="text-[10px] text-slate-500 mt-1">Full documents also in repo: PRIVACY.md • TERMS.md</p>
        <button onClick={() => setShowPrivacy(true)} className="underline mx-2 text-sky-300">Privacy Policy</button>
        <button onClick={() => setShowTerms(true)} className="underline mx-2 text-sky-300">Terms of Service</button>
        <button onClick={() => { setActiveTab('profile'); setShowSettings(true); }} className="underline mx-2 text-amber-300">Settings</button>
      </div>
            {showPrivacy && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50" onClick={() => setShowPrivacy(false)}>
          <div className="bg-white text-black rounded-2xl p-5 max-w-md w-full max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-black text-lg">ZENITH LIVE — Privacy Policy</h2>
            <p className="text-[11px] text-slate-500">Last updated: Dec 2026 • 18+ Only • Contact: zenithlive2026@gmail.com</p>
            <div className="text-sm mt-3 space-y-2">
              <p><b>1. What we collect:</b> Name, Age, Country, Bio, Profile Photo, Cover, Email, Coins, VIP status. We never show your email, password or verification selfie to other users.</p>
              <p><b>2. Verification Selfie:</b> Used ONLY to check you are 18+ and a real person. Only platform administration can see it. Never shown on profile, never sold, never shared.</p>
              <p><b>3. How we use data:</b> To show your public profile, run Chat, Calls, Live Streams, Casual Games, and Wallet features, process creator gift payouts, and keep the community safe.</p>
              <p><b>4. Payments & Security:</b> All VIP upgrades and coin top-ups are processed securely via Paystack. Zenith Live does not collect or store card or bank login details.</p>
              <p><b>5. What we NEVER do:</b> We do not sell your data. We do not share your email, password, selfie, or private chats with third parties.</p>
              <p><b>6. Your controls:</b> In Profile → Settings you can hide Age/Country, make profile private, turn off messages, or edit/delete bio and photos anytime.</p>
              <p><b>7. Safety & Storage:</b> Fake, underage, scam or abusive accounts are banned. Data is stored securely in Supabase. Contact <b>zenithlive2026@gmail.com</b> for deletion or privacy requests.</p>
            </div>
            <button onClick={() => setShowPrivacy(false)} className="mt-4 w-full bg-amber-500 text-black px-4 py-2.5 rounded-xl font-bold text-sm">Close</button>
          </div>
        </div>
      )}
      {showTerms && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50" onClick={() => setShowTerms(false)}>
          <div className="bg-white text-black rounded-2xl p-5 max-w-md w-full max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-black text-lg">ZENITH LIVE — Terms of Service</h2>
            <p className="text-[11px] text-slate-500">Last updated: Dec 2026 • 18+ Only • Contact: zenithlive2026@gmail.com</p>
            <div className="text-sm mt-3 space-y-2">
              <p><b>1. 18+ Only:</b> You must be 18+. Underage accounts are banned immediately without refund.</p>
              <p><b>2. Real People:</b> One account per person. Fake photos, impersonation, and stolen photos are banned.</p>
              <p><b>3. Respect:</b> No nudity, sexually explicit content, harassment, hate, scams, or asking users for money.</p>
              <p><b>4. VIP & Virtual Coins (No Buyer Cash-Out):</b> Zenith Coins and VIP upgrades are non-refundable digital items used exclusively in-app for social features, casual games, and sending virtual gifts to live streamers. Purchased coins cannot be redeemed or cashed out by buyers.</p>
              <p><b>5. Creator Live-Stream Gifting:</b> Verified 18+ live-stream creators earn a creator share from virtual gifts sent by viewers. Creator gift payouts require identity verification and manual admin review.</p>
              <p><b>6. Content:</b> You own your photos/bio. You grant Zenith Live permission to display them in-app.</p>
              <p><b>7. Moderation & Contact:</b> Admin can remove content, revoke VIP, or ban accounts that violate Terms. For billing or support inquiries, contact <b>zenithlive2026@gmail.com</b>.</p>
            </div>
            <button onClick={() => setShowTerms(false)} className="mt-4 w-full bg-amber-500 text-black px-4 py-2.5 rounded-xl font-bold text-sm">Close</button>
          </div>
        </div>
      )}
            {viewingUser && (
        <UserProfileModal
          user={viewingUser}
          currentUser={currentUser}
          onClose={() => setViewingUser(null)}
          onOpenChat={(u) => { setSelectedChatUser(u); setActiveTab('inbox'); }}
          onStartCall={handleStartCall}
          onRequireAuth={() => setShowAuth(true)}
        />
      )}
      
    </div>
  );
}
