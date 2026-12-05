'use client';
import { useState, useEffect, useRef } from 'react';
import { supabase, getCurrentProfile } from '../lib/supabase';
import SocialHub from '../components/SocialHub';
import InboxHub from '../components/InboxHub';
import WalletHub from '../components/WalletHub';
import LiveCallHub from '../components/LiveCallHub';
import PlayLounge from '../components/PlayLounge';
import AdminHub, { FOUNDER_EMAIL } from '../components/AdminHub';
import { Flame, Globe, Compass, Gamepad2, Video, MessageCircle, Crown, Lock, Coins, Search, ShieldCheck, Sparkles, X, User, LogOut, Pencil, Camera, Save, Check, ArrowLeft, RefreshCw } from 'lucide-react';
const COUNTRIES = ['All Countries', 'Nigeria', 'Ghana', 'Kenya', 'South Africa', 'USA', 'UK', 'Canada', 'Brazil', 'Germany', 'France', 'Italy', 'Spain', 'Netherlands', 'UAE', 'India', 'Philippines', 'Japan', 'Australia', 'Mexico', 'Colombia'];
export default function ZenithLiveApp() {
  const [activeTab, setActiveTab] = useState('feed');
  const [currentUser, setCurrentUser] = useState(null);
  const [myProfile, setMyProfile] = useState(null);
  const [users, setUsers] = useState([]);
  const [countryFilter, setCountryFilter] = useState('All Countries');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChatUser, setSelectedChatUser] = useState(null);
  const [activeCallUser, setActiveCallUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [isSignUp, setIsSignUp] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('22');
  const [country, setCountry] = useState('Nigeria');
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editAge, setEditAge] = useState('22');
  const [editCountry, setEditCountry] = useState('Nigeria');
  const [editBio, setEditBio] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [editCover, setEditCover] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [showVerify, setShowVerify] = useState(false);
  const [verifyStep, setVerifyStep] = useState(1);
  const [verifySelfie, setVerifySelfie] = useState(null);
  const [verifySubmitting, setVerifySubmitting] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  useEffect(() => {
    const init = async () => { const { data: { session } } = await supabase.auth.getSession(); if (session?.user) { setCurrentUser(session.user); await fetchProfile(session.user.id); } await fetchUsers(); };
    init();
    const { data: listener } = supabase.auth.onAuthStateChange(async (_ev, session) => { setCurrentUser(session?.user || null); if (session?.user) await fetchProfile(session.user.id); else setMyProfile(null); });
    return () => listener.subscription.unsubscribe();
  }, []);
  const fetchProfile = async (uid) => { const profile = await getCurrentProfile(); if (profile) { setMyProfile(profile); syncEditForm(profile); return; } const { data } = await supabase.from('profiles').select('*').eq('id', uid).single(); if (data) { setMyProfile(data); syncEditForm(data); } };
  const syncEditForm = (p) => { setEditName(p.full_name || ''); setEditAge(String(p.age || 22)); setEditCountry(p.country || 'Nigeria'); setEditBio(p.bio || ''); setEditAvatar(p.avatar_url || ''); setEditCover(p.cover_photo_url || ''); };
  const refreshProfile = async () => { if (currentUser) await fetchProfile(currentUser.id); await fetchUsers(); };
  const fetchUsers = async () => { const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(40); if (data) setUsers(data); };
  const handleSaveProfile = async () => {
    if (!currentUser) return; if (!editName.trim()) { setAuthMessage('Please enter your full name.'); return; } const ageNum = Number(editAge); if (ageNum < 18) { setAuthMessage('You must be 18+ to join Zenith Live.'); return; } setSavingProfile(true);
    try { const { data, error } = await supabase.from('profiles').update({ full_name: editName.trim(), age: ageNum, country: editCountry, bio: editBio.trim(), avatar_url: editAvatar.trim() || null, cover_photo_url: editCover.trim() || null, updated_at: new Date().toISOString() }).eq('id', currentUser.id).select().single(); if (error) throw error; setMyProfile(data); setIsEditingProfile(false); setAuthMessage('Profile updated successfully! ✅'); await fetchUsers(); } catch (err) { setAuthMessage('Could not save profile: ' + err.message); } finally { setSavingProfile(false); }
  };
  const handleAvatarUpload = async (e) => { const file = e.target.files?.[0]; if (!file || !currentUser) return; setUploadingAvatar(true); try { const ext = file.name.split('.').pop(); const path = `${currentUser.id}/avatar-${Date.now()}.${ext}`; const { error } = await supabase.storage.from('zenith-media').upload(path, file, { upsert: true }); if (error) throw error; const { data } = supabase.storage.from('zenith-media').getPublicUrl(path); setEditAvatar(data.publicUrl); setAuthMessage('Photo uploaded! Tap Save Profile to apply it.'); } catch (err) { setAuthMessage('Upload failed: ' + err.message); } finally { setUploadingAvatar(false); } };
  const handleCoverUpload = async (e) => { const file = e.target.files?.[0]; if (!file || !currentUser) return; setUploadingCover(true); try { const ext = file.name.split('.').pop(); const path = `${currentUser.id}/cover-${Date.now()}.${ext}`; const { error } = await supabase.storage.from('zenith-media').upload(path, file, { upsert: true }); if (error) throw error; const { data } = supabase.storage.from('zenith-media').getPublicUrl(path); setEditCover(data.publicUrl); setAuthMessage('Cover uploaded! Tap Save Profile to apply it.'); } catch (err) { setAuthMessage('Cover upload failed: ' + err.message); } finally { setUploadingCover(false); } };
  const handleAuth = async (e) => {
    e.preventDefault(); setLoading(true); setAuthMessage('');
    try { const ageNum = Number(age); if (isSignUp && ageNum < 18) throw new Error('You must be 18+ to join Zenith Live.'); if (isSignUp && !fullName.trim()) throw new Error('Please enter your full name.'); if (isSignUp) { const { data, error } = await supabase.auth.signUp({ email: email.trim().toLowerCase(), password, options: { data: { full_name: fullName, age: ageNum, country, bio } } }); if (error) throw error; if (data.user) { const { error: pe } = await supabase.from('profiles').upsert({ id: data.user.id, full_name: fullName, email: email.trim().toLowerCase(), age: ageNum, country, bio, coins: 50, is_vip: false, is_verified: false }); if (pe) throw new Error(pe.message); } if (!data.session) { setAuthMessage('Account created! Check your email to confirm, then Sign In.'); setIsSignUp(false); } else { setCurrentUser(data.user); await fetchProfile(data.user.id); await fetchUsers(); setShowAuth(false); setAuthMessage('Welcome to Zenith Live! +50 Coins credited.'); } } else { const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password }); if (error) throw error; setCurrentUser(data.user); await fetchProfile(data.user.id); await fetchUsers(); setShowAuth(false); setAuthMessage('Welcome back to Zenith Live!'); } } catch (err) { setAuthMessage(err.message || 'Authentication failed.'); } finally { setLoading(false); }
  };
  const isVip = myProfile?.is_vip || false;
  const requireVip = (action) => { if (!currentUser) { setShowAuth(true); return; } if (!isVip) { setShowPaywall(true); return; } action(); };
  const activateVip = async () => { setShowPaywall(false); setAuthMessage('VIP payment coming soon. Please contact Founder to activate VIP manually for now.'); };
  const goHome = () => setActiveTab('feed');
  const startCamera = async () => { setCameraError(''); try { const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false }); streamRef.current = stream; if (videoRef.current) videoRef.current.srcObject = stream; } catch (e) { setCameraError('Camera blocked. Please Allow Camera in your browser / WhatsApp browser settings, then tap Retry.'); } };
  const stopCamera = () => { if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; } };
  const openVerify = () => { if (!currentUser) { setShowAuth(true); return; } if ((myProfile?.age || 18) < 18) { setAuthMessage('You must be 18+ to verify.'); return; } setVerifyStep(1); setVerifySelfie(null); setShowVerify(true); setTimeout(() => startCamera(), 300); };
  const closeVerify = () => { stopCamera(); setShowVerify(false); };
  const captureSelfie = () => { const v = videoRef.current; const c = canvasRef.current; if (!v || !c) return; c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); setVerifySelfie(c.toDataURL('image/jpeg', 0.85)); setVerifyStep(4); };
  const submitVerification = async () => {
    if (!verifySelfie) return; setVerifySubmitting(true);
    try { const blob = await (await fetch(verifySelfie)).blob(); const path = `${currentUser.id}/verify-${Date.now()}.jpg`; const { error: upErr } = await supabase.storage.from('zenith-media').upload(path, blob, { upsert: true }); if (upErr) throw upErr; const { data } = supabase.storage.from('zenith-media').getPublicUrl(path); const { error } = await supabase.from('verification_requests').insert({ user_id: currentUser.id, full_name: myProfile?.full_name || fullName, selfie_url: data.publicUrl, status: 'pending' }); if (error) throw error; closeVerify(); setAuthMessage('✅ Live Selfie submitted! Founder will review it and give you Verified Badge.'); } catch (e) { setAuthMessage('Verification failed: ' + e.message); } finally { setVerifySubmitting(false); }
  };
  const filteredUsers = users.filter((u) => { const mc = countryFilter === 'All Countries' || u.country === countryFilter; const mt = (u.full_name || '').toLowerCase().includes(searchQuery.toLowerCase()) || (u.bio || '').toLowerCase().includes(searchQuery.toLowerCase()); return mc && mt; });
  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#06060c] text-white max-w-md mx-auto border-x border-amber-500/20">
      <header className="sticky top-0 z-30 bg-[#06060c]/95 backdrop-blur border-b border-amber-500/20 px-4 py-3 flex items-center justify-between">
        <button onClick={goHome} className="flex items-center gap-2"><div className="w-8 h-8 rounded-xl zenith-gold flex items-center justify-center font-black text-lg">Z</div><div className="text-left"><h1 className="font-black text-sm tracking-wide text-amber-400 leading-none">ZENITH LIVE</h1><span className="text-[9px] text-slate-400 font-bold">GLOBAL CONNECT & PLAY • Tap Z for Home</span></div></button>
        <div className="flex items-center gap-2"><button onClick={() => setActiveTab('wallet')} className="flex items-center gap-1 bg-[#121224] border border-amber-500/40 px-2.5 py-1 rounded-full text-xs font-extrabold text-amber-400"><Coins className="w-3.5 h-3.5" /> {myProfile?.coins ?? 50}</button><button onClick={() => setShowPaywall(true)} className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold ${isVip ? 'zenith-gold' : 'zenith-royal'}`}><Crown className="w-3.5 h-3.5" /> {isVip ? 'VIP' : 'Upgrade'}</button></div>
      </header>
      {authMessage && <div className="mx-4 mt-3 bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs p-3 rounded-xl">{authMessage}</div>}
      {activeTab !== 'feed' && (<button onClick={goHome} className="mx-4 mt-3 flex items-center gap-1 text-xs font-bold text-amber-400 bg-[#121224] border border-amber-500/20 px-3 py-2 rounded-xl w-fit"><ArrowLeft className="w-3.5 h-3.5" /> Back to Home / Feed</button>)}
      <main className="flex-1 p-4 space-y-4 pb-24">
        {activeTab === 'discover' && (<><div className="flex gap-2"><div className="relative flex-1"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" /><input type="text" placeholder="Search partners, vibes..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-[#121224] border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-amber-500" /></div><select value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)} className="bg-[#121224] border border-slate-800 rounded-xl px-2.5 py-2 text-xs font-bold text-amber-300">{COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></div><div className="grid grid-cols-2 gap-3">{filteredUsers.length === 0 && (<div className="col-span-2 text-center py-8 text-xs text-slate-400">No members found yet—sign up to appear first!</div>)}{filteredUsers.map((u) => (<div key={u.id} className="zenith-card rounded-2xl p-3 space-y-2"><div className="flex items-center justify-between"><span className="text-[10px] font-bold text-emerald-400">● {u.country}</span>{u.is_vip && <Crown className="w-3.5 h-3.5 text-amber-400" />}</div>{u.avatar_url && <img src={u.avatar_url} alt={u.full_name} className="w-12 h-12 rounded-full object-cover border border-amber-500/40" />}<div><p className="font-extrabold text-sm flex items-center gap-1 truncate">{u.full_name}, {u.age} {u.is_verified && <ShieldCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />}</p><p className="text-[11px] text-slate-300 line-clamp-2 mt-0.5">{u.bio}</p></div><div className="flex gap-1.5 pt-1"><button onClick={() => requireVip(() => { setSelectedChatUser(u); setActiveTab('inbox'); })} className="flex-1 bg-slate-800 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1">{!isVip && <Lock className="w-3 h-3 text-amber-400" />} Chat</button><button onClick={() => requireVip(() => { setActiveCallUser(u); setActiveTab('live'); })} className="flex-1 zenith-royal py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1"><Video className="w-3 h-3" /> Call</button></div></div>))}</div></>)}
        {activeTab === 'feed' && <SocialHub currentUser={currentUser} myProfile={myProfile} requireVip={requireVip} />}
        {activeTab === 'play' && <PlayLounge currentUser={currentUser} myProfile={myProfile} refreshProfile={refreshProfile} requireVip={requireVip} />}
        {activeTab === 'live' && <LiveCallHub currentUser={currentUser} myProfile={myProfile} activeCallUser={activeCallUser} setActiveCallUser={setActiveCallUser} refreshProfile={refreshProfile} requireVip={requireVip} />}
        {activeTab === 'inbox' && <InboxHub currentUser={currentUser} myProfile={myProfile} users={users} selectedChatUser={selectedChatUser} setSelectedChatUser={setSelectedChatUser} requireVip={requireVip} />}
        {activeTab === 'wallet' && <WalletHub currentUser={currentUser} myProfile={myProfile} users={users} refreshProfile={refreshProfile} />}
        {activeTab === 'admin' && <AdminHub currentUser={currentUser} users={users} refreshUsers={fetchUsers} />}
               {activeTab === 'profile' && (
          <div className="zenith-card rounded-3xl overflow-hidden">
            {currentUser && myProfile ? (<>
              {!isEditingProfile ? (<>
                <div className="relative h-56 bg-black">
                  {myProfile.cover_photo_url ? <img src={myProfile.cover_photo_url} alt="Cover - Full" className="w-full h-full object-contain bg-black" /> : <div className="w-full h-full bg-gradient-to-r from-amber-500/30 via-purple-600/30 to-slate-800 flex items-center justify-center text-xs text-slate-300">No Cover Yet — Tap Edit to Add Full Cover</div>}
                  <div className="absolute -bottom-8 left-5">{myProfile.avatar_url ? <img src={myProfile.avatar_url} alt="avatar" className="w-24 h-24 rounded-full object-cover border-4 border-[#10101e]" /> : <div className="w-24 h-24 rounded-full bg-slate-800 flex items-center justify-center border-4 border-[#10101e]"><User className="w-10 h-10 text-amber-400" /></div>}</div>
                  <span className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-extrabold ${isVip ? 'zenith-gold' : 'bg-black/60 text-slate-200'}`}>{isVip ? 'ROYAL VIP' : 'FREE TIER'}</span>
                </div>
                <div className="p-5 pt-10 space-y-3">
                  <div><h2 className="font-black text-lg text-amber-400 flex items-center gap-1.5">{myProfile.full_name}, {myProfile.age} {myProfile.is_verified && <ShieldCheck className="w-4 h-4 text-sky-400" />}</h2><p className="text-xs text-slate-400">{myProfile.country} • {myProfile.coins} Zenith Coins</p><p className="text-[11px] text-slate-500 truncate">{currentUser.email}</p></div>
                  <p className="text-xs text-slate-300 bg-[#06060c] p-3 rounded-xl border border-amber-500/15">{myProfile.bio || 'No bio yet — tap Edit Profile to add one.'}</p>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => { syncEditForm(myProfile); setIsEditingProfile(true); }} className="flex-1 bg-amber-500 text-black py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1"><Pencil className="w-3.5 h-3.5" /> Edit Profile</button>
                    {!isVip && <button onClick={() => setShowPaywall(true)} className="flex-1 zenith-gold py-2.5 rounded-xl text-xs font-extrabold">Upgrade VIP</button>}
                    {!myProfile.is_verified && <button onClick={openVerify} className="px-3.5 py-2.5 rounded-xl zenith-royal text-xs font-extrabold flex items-center gap-1"><Camera className="w-3.5 h-3.5" /> Verify 18+ Live Camera</button>}
                    {currentUser?.email === FOUNDER_EMAIL && (<button onClick={() => setActiveTab('admin')} className="px-3.5 py-2.5 rounded-xl bg-rose-600 text-xs font-extrabold">Admin Panel</button>)}
                    <button onClick={() => supabase.auth.signOut()} className="px-3.5 py-2.5 rounded-xl bg-slate-800 text-xs font-bold flex items-center gap-1"><LogOut className="w-3.5 h-3.5" /> Logout</button>
                  </div>
                </div>
              </>) : (
                <div className="p-5 space-y-3">
                  <h3 className="font-black text-amber-400 flex items-center gap-2"><Pencil className="w-4 h-4" /> Edit Your Profile</h3>
                  <div className="space-y-1.5"><p className="text-xs font-bold text-slate-300">Cover Photo — Full Picture, No Crop</p><div className="relative h-44 rounded-xl overflow-hidden bg-black">{editCover ? <img src={editCover} alt="cover preview full" className="w-full h-full object-contain bg-black" /> : <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">No cover yet</div>}<label className="absolute bottom-2 right-2 cursor-pointer bg-black/70 px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1"><Camera className="w-3.5 h-3.5" /> {uploadingCover ? 'Uploading...' : 'Upload Cover'}<input type="file" accept="image/*" className="hidden" onChange={handleCoverUpload} /></label></div></div>
                  <div className="flex items-center gap-3">{editAvatar ? <img src={editAvatar} alt="preview" className="w-16 h-16 rounded-full object-cover border-2 border-amber-400" /> : <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center"><Camera className="w-6 h-6 text-slate-400" /></div>}<label className="flex-1 cursor-pointer bg-slate-800 py-2.5 rounded-xl text-xs font-bold text-center">{uploadingAvatar ? 'Uploading...' : 'Upload Photo'}<input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} /></label></div>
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
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-[#0a0a16]/95 backdrop-blur border-t border-amber-500/20 px-2 py-2 z-30">
        <div className="grid grid-cols-6 gap-1">
          <button onClick={() => setActiveTab('feed')} className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl ${activeTab === 'feed' ? 'text-amber-400 bg-amber-500/10' : 'text-slate-400'}`}><Flame className="w-5 h-5" /><span className="text-[9px] font-bold">Feed</span></button>
          <button onClick={() => setActiveTab('discover')} className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl ${activeTab === 'discover' ? 'text-amber-400 bg-amber-500/10' : 'text-slate-400'}`}><Globe className="w-5 h-5" /><span className="text-[9px] font-bold">Discover</span></button>
          <button onClick={() => setActiveTab('play')} className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl ${activeTab === 'play' ? 'text-amber-400 bg-amber-500/10' : 'text-slate-400'}`}><Gamepad2 className="w-5 h-5" /><span className="text-[9px] font-bold">Play</span></button>
          <button onClick={() => setActiveTab('live')} className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl ${activeTab === 'live' ? 'text-amber-400 bg-amber-500/10' : 'text-slate-400'}`}><Video className="w-5 h-5" /><span className="text-[9px] font-bold">Live</span></button>
          <button onClick={() => setActiveTab('inbox')} className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl ${activeTab === 'inbox' ? 'text-amber-400 bg-amber-500/10' : 'text-slate-400'}`}><MessageCircle className="w-5 h-5" /><span className="text-[9px] font-bold">Inbox</span></button>
          <button onClick={() => setActiveTab('profile')} className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl ${activeTab === 'profile' ? 'text-amber-400 bg-amber-500/10' : 'text-slate-400'}`}><User className="w-5 h-5" /><span className="text-[9px] font-bold">Profile</span></button>
        </div>
      </nav>
      {showAuth && (<div className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-4" onClick={() => setShowAuth(false)}><div className="w-full max-w-md bg-[#10101e] rounded-3xl p-5 space-y-3 border border-amber-500/20" onClick={(e) => e.stopPropagation()}><div className="flex items-center justify-between"><h2 className="font-black text-amber-400">{isSignUp ? 'Create Your Zenith Profile' : 'Welcome Back'}</h2><button onClick={() => setShowAuth(false)}><X className="w-5 h-5" /></button></div>{authMessage && <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs p-2.5 rounded-xl">{authMessage}</div>}<form onSubmit={handleAuth} className="space-y-2.5">{isSignUp && (<><input required placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" /><div className="flex gap-2"><input type="number" min="18" max="99" value={age} onChange={(e) => setAge(e.target.value)} className="w-24 bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" /><select value={country} onChange={(e) => setCountry(e.target.value)} className="flex-1 bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm">{COUNTRIES.slice(1).map((c) => <option key={c} value={c}>{c}</option>)}</select></div><textarea placeholder="Short Bio..." value={bio} onChange={(e) => setBio(e.target.value)} rows={2} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" /></>)}<input required type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" /><input required type="password" placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" /><button disabled={loading} className="w-full zenith-gold py-3 rounded-xl text-sm font-extrabold">{loading ? 'Please wait...' : isSignUp ? 'Create Account + Get 50 Coins' : 'Sign In'}</button></form><button onClick={() => setIsSignUp(!isSignUp)} className="w-full text-xs text-amber-400 font-bold">{isSignUp ? 'Already have account? Sign In' : 'New here? Create Account'}</button><p className="text-[10px] text-slate-500 text-center">By joining, you confirm you are 18+. Clean, moderated community.</p></div></div>)}
      {showPaywall && (<div className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-4" onClick={() => setShowPaywall(false)}><div className="w-full max-w-md bg-[#10101e] rounded-3xl p-5 space-y-3 border border-amber-500/30" onClick={(e) => e.stopPropagation()}><div className="flex items-center justify-between"><h2 className="font-black text-amber-400 flex items-center gap-1.5"><Crown className="w-5 h-5" /> Royal VIP</h2><button onClick={() => setShowPaywall(false)}><X className="w-5 h-5" /></button></div><p className="text-xs text-slate-300">Unlock Chat, Calls, Groups, Games & VIP Badge.</p><button onClick={activateVip} className="w-full zenith-gold py-3 rounded-xl text-sm font-extrabold">Activate VIP — Contact Founder</button><button onClick={() => setShowPaywall(false)} className="w-full bg-slate-800 py-2.5 rounded-xl text-xs font-bold">Maybe Later</button></div></div>)}
      {showVerify && (
        <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#10101e] rounded-3xl p-5 space-y-3 border border-amber-500/30 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between"><h2 className="font-black text-amber-400 flex items-center gap-1.5"><ShieldCheck className="w-5 h-5" /> Live 18+ Verification</h2><button onClick={closeVerify}><X className="w-5 h-5" /></button></div>
            <div className="flex gap-1">{[1,2,3,4].map(n => <div key={n} className={`flex-1 h-2 rounded-full ${verifyStep >= n ? 'bg-amber-400' : 'bg-slate-700'}`} />)}</div>
            {verifyStep === 1 && <p className="text-xs text-slate-200 bg-[#06060c] p-3 rounded-xl"><b>Step 1 — Face Center:</b> Look straight at camera. Good light on your face. No sunglasses, no mask. Tap Next when ready.</p>}
            {verifyStep === 2 && <p className="text-xs text-slate-200 bg-[#06060c] p-3 rounded-xl"><b>Step 2 — Turn Left:</b> Slowly turn your head to your LEFT. Hold 2 seconds. This proves you are a real live person, not a photo.</p>}
            {verifyStep === 3 && <p className="text-xs text-slate-200 bg-[#06060c] p-3 rounded-xl"><b>Step 3 — Turn Right + Capture:</b> Now turn to your RIGHT, then face center again and tap <b>Capture Live Selfie</b>. We take the photo directly from camera — no gallery upload.</p>}
            {verifyStep === 4 && <p className="text-xs text-slate-200 bg-[#06060c] p-3 rounded-xl"><b>Step 4 — Review & Submit:</b> Check your live selfie below. If clear, tap Submit. Founder will review and give Verified Badge.</p>}
            <div className="relative rounded-2xl overflow-hidden bg-black aspect-[3/4]">
              {verifySelfie && verifyStep === 4 ? <img src={verifySelfie} alt="Live Selfie" className="w-full h-full object-contain" /> : <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />}
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center"><div className="w-48 h-64 rounded-full border-2 border-dashed border-amber-400/80" /></div>
            </div>
            <canvas ref={canvasRef} className="hidden" />
            {cameraError && <div className="text-xs text-red-300 bg-red-500/10 p-2.5 rounded-xl">{cameraError}<button onClick={startCamera} className="ml-2 underline font-bold">Retry Camera</button></div>}
            <div className="flex gap-2">
              {verifyStep > 1 && verifyStep < 4 && <button onClick={() => setVerifyStep(verifyStep - 1)} className="px-4 py-3 rounded-xl bg-slate-800 text-xs font-bold">Back</button>}
              {verifyStep < 3 && <button onClick={() => setVerifyStep(verifyStep + 1)} className="flex-1 zenith-gold py-3 rounded-xl text-xs font-extrabold">Next: {verifyStep === 1 ? 'Turn Left →' : 'Turn Right →'}</button>}
              {verifyStep === 3 && <button onClick={captureSelfie} className="flex-1 bg-rose-600 py-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1"><Camera className="w-4 h-4" /> Capture Live Selfie</button>}
              {verifyStep === 4 && <><button onClick={() => { setVerifySelfie(null); setVerifyStep(3); startCamera(); }} className="flex-1 bg-slate-800 py-3 rounded-xl text-xs font-bold flex items-center gap-1 justify-center"><RefreshCw className="w-4 h-4" /> Retake</button><button onClick={submitVerification} disabled={verifySubmitting} className="flex-1 zenith-gold py-3 rounded-xl text-xs font-extrabold">{verifySubmitting ? 'Submitting...' : 'Submit for Review'}</button></>}
            </div>
            <p className="text-[10px] text-slate-500 text-center">Live camera only. Your selfie is used only for 18+ verification and is never shown on your profile.</p>
          </div>
        </div>
      )}
    </div>
  );
          }
