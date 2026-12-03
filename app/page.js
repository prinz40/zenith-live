'use client';
import { useState, useEffect } from 'react';
import { supabase, getCurrentProfile } from '../lib/supabase';
import SocialHub from '../components/SocialHub';
import InboxHub from '../components/InboxHub';
import WalletHub from '../components/WalletHub';
import LiveCallHub from '../components/LiveCallHub';
import PlayLounge from '../components/PlayLounge';
import AdminHub, { FOUNDER_EMAIL } from '../components/AdminHub';

import {
  Flame, Globe, Compass, Gamepad2, Video, MessageCircle,
  Crown, Lock, Coins, Search, ShieldCheck, Sparkles, X, User, LogOut, Pencil, Camera, Save, Check
} from 'lucide-react';

const COUNTRIES = ['All Countries', 'Nigeria', 'Ghana', 'Kenya', 'South Africa', 'USA', 'UK', 'Canada', 'Brazil', 'Germany', 'France', 'Italy', 'Spain', 'Netherlands', 'UAE', 'India', 'Philippines', 'Japan', 'Australia', 'Mexico', 'Colombia'];

export default function ZenithLiveApp() {
  const [activeTab, setActiveTab] = useState('discover');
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

  // --- PROFILE EDIT STATE (NEW - ProfileHub built-in) ---
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editAge, setEditAge] = useState('22');
  const [editCountry, setEditCountry] = useState('Nigeria');
  const [editBio, setEditBio] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setCurrentUser(session.user);
        await fetchProfile(session.user.id);
      }
      await fetchUsers();
    };
    init();
    const { data: listener } = supabase.auth.onAuthStateChange(async (_ev, session) => {
      setCurrentUser(session?.user || null);
      if (session?.user) await fetchProfile(session.user.id);
      else setMyProfile(null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const fetchProfile = async (uid) => {
    const profile = await getCurrentProfile();
    if (profile) {
      setMyProfile(profile);
      syncEditForm(profile);
      return;
    }
    const { data, error } = await supabase.from('profiles').select('*').eq('id', uid).single();
    if (data) {
      setMyProfile(data);
      syncEditForm(data);
    } else console.log('[ZENITH] fetchProfile failed:', error?.message);
  };

  const syncEditForm = (p) => {
    setEditName(p.full_name || '');
    setEditAge(String(p.age || 22));
    setEditCountry(p.country || 'Nigeria');
    setEditBio(p.bio || '');
    setEditAvatar(p.avatar_url || '');
  };

  const refreshProfile = async () => {
    if (currentUser) await fetchProfile(currentUser.id);
    await fetchUsers();
  };

  const fetchUsers = async () => {
    const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(40);
    if (error) console.log('[ZENITH] fetchUsers failed - Check RLS:', error.message);
    if (data) setUsers(data);
  };

  // --- SAVE EDITED PROFILE (NEW) ---
  const handleSaveProfile = async () => {
    if (!currentUser) return;
    if (!editName.trim()) { setAuthMessage('Please enter your full name.'); return; }
    const ageNum = Number(editAge);
    if (ageNum < 18) { setAuthMessage('You must be 18+ to join Zenith Live.'); return; }
    setSavingProfile(true);
    try {
      const { data, error } = await supabase.from('profiles').update({
        full_name: editName.trim(),
        age: ageNum,
        country: editCountry,
        bio: editBio.trim(),
        avatar_url: editAvatar.trim() || null,
        updated_at: new Date().toISOString(),
      }).eq('id', currentUser.id).select().single();
      if (error) throw error;
      setMyProfile(data);
      setIsEditingProfile(false);
      setAuthMessage('Profile updated successfully! ✅');
      await fetchUsers();
    } catch (err) {
      setAuthMessage('Could not save profile: ' + err.message);
    } finally { setSavingProfile(false); }
  };

  // --- AVATAR UPLOAD (NEW) ---
  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) return;
    setUploadingAvatar(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `${currentUser.id}-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      setEditAvatar(data.publicUrl);
      setAuthMessage('Photo uploaded! Tap Save Profile to apply it.');
    } catch (err) {
      setAuthMessage('Upload failed: ' + err.message + ' — You can paste an image link in Avatar URL instead.');
    } finally { setUploadingAvatar(false); }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setAuthMessage('');
    try {
      const ageNum = Number(age);
      if (isSignUp && ageNum < 18) throw new Error('You must be 18+ to join Zenith Live.');
      if (isSignUp && !fullName.trim()) throw new Error('Please enter your full name.');
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: { data: { full_name: fullName, age: ageNum, country, bio } }
        });
        if (error) throw error;
        if (data.user) {
          const { error: profileError } = await supabase.from('profiles').upsert({
            id: data.user.id,
            full_name: fullName,
            email: email.trim().toLowerCase(),
            age: ageNum,
            country,
            bio,
            coins: 50,
            is_vip: false,
            is_verified: false
          });
          if (profileError) throw new Error('Profile could not be saved. Check Supabase RLS for profiles table: ' + profileError.message);
        }
        if (!data.session) {
          setAuthMessage('Account created! Check your email to confirm, then Sign In. +50 Coins will appear after you sign in.');
          setIsSignUp(false);
        } else {
          setCurrentUser(data.user);
          await fetchProfile(data.user.id);
          await fetchUsers();
          setShowAuth(false);
          setAuthMessage('Welcome to Zenith Live! +50 Coins credited.');
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
        if (error) throw error;
        setCurrentUser(data.user);
        await fetchProfile(data.user.id);
        await fetchUsers();
        setShowAuth(false);
        setAuthMessage('Welcome back to Zenith Live!');
      }
    } catch (err) {
      setAuthMessage(err.message || 'Authentication failed.');
    } finally { setLoading(false); }
  };

  const isVip = myProfile?.is_vip || false;

  const requireVip = (action) => {
    if (!currentUser) { setShowAuth(true); return; }
    if (!isVip) { setShowPaywall(true); return; }
    action();
  };

  const activateVip = async () => {
    setShowPaywall(false);
    setAuthMessage('VIP payment coming soon. Please contact Founder to activate VIP manually for now.');
  };

  const verifyAge18 = async () => {
    if (!currentUser) return;
    const ageNum = myProfile?.age || Number(age);
    if (ageNum < 18) { setAuthMessage('You must be 18+ to verify.'); return; }
    setAuthMessage('Age verification request sent. Founder will verify your ID / selfie before Verified Badge is given.');
  };

  const filteredUsers = users.filter((u) => {
    const matchCountry = countryFilter === 'All Countries' || u.country === countryFilter;
    const matchText = (u.full_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.bio || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchCountry && matchText;
  });

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#06060c] text-white max-w-md mx-auto border-x border-amber-500/20">
      <header className="sticky top-0 z-30 bg-[#06060c]/95 backdrop-blur border-b border-amber-500/20 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl zenith-gold flex items-center justify-center font-black text-lg">Z</div>
          <div>
            <h1 className="font-black text-sm tracking-wide text-amber-400 leading-none">ZENITH LIVE</h1>
            <span className="text-[9px] text-slate-400 font-bold">GLOBAL CONNECT & PLAY</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setActiveTab('wallet')} className="flex items-center gap-1 bg-[#121224] border border-amber-500/40 px-2.5 py-1 rounded-full text-xs font-extrabold text-amber-400">
            <Coins className="w-3.5 h-3.5" /> {myProfile?.coins ?? 50}
          </button>
          <button onClick={() => setShowPaywall(true)} className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold ${isVip ? 'zenith-gold' : 'zenith-royal'}`}>
            <Crown className="w-3.5 h-3.5" /> {isVip ? 'VIP' : 'Upgrade'}
          </button>
        </div>
      </header>

      {authMessage && <div className="mx-4 mt-3 bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs p-3 rounded-xl">{authMessage}</div>}

      <main className="flex-1 p-4 space-y-4 pb-24">
        {activeTab === 'discover' && (
          <>
            {!currentUser && (
              <div className="zenith-card rounded-2xl p-3.5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-extrabold text-amber-400">Welcome to Zenith Live</p>
                  <p className="text-[11px] text-slate-300">Create your profile & claim 50 free coins</p>
                </div>
                <button onClick={() => setShowAuth(true)} className="zenith-gold px-3.5 py-2 rounded-xl text-xs font-extrabold">Sign Up / Login</button>
              </div>
            )}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input type="text" placeholder="Search partners, vibes..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-[#121224] border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-amber-500" />
              </div>
              <select value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)} className="bg-[#121224] border border-slate-800 rounded-xl px-2.5 py-2 text-xs font-bold text-amber-300">
                {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {filteredUsers.length === 0 && (
                <div className="col-span-2 text-center py-8 text-xs text-slate-400">No members found yet—sign up to appear first on Global Discover!</div>
              )}
              {filteredUsers.map((u) => (
                <div key={u.id} className="zenith-card rounded-2xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-emerald-400">● {u.country}</span>
                    {u.is_vip && <Crown className="w-3.5 h-3.5 text-amber-400" />}
                  </div>
                  {u.avatar_url && <img src={u.avatar_url} alt={u.full_name} className="w-12 h-12 rounded-full object-cover border border-amber-500/40" />}
                  <div>
                    <p className="font-extrabold text-sm flex items-center gap-1 truncate">{u.full_name}, {u.age} {u.is_verified && <ShieldCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />}</p>
                    <p className="text-[11px] text-slate-300 line-clamp-2 mt-0.5">{u.bio}</p>
                  </div>
                  <div className="flex gap-1.5 pt-1">
                    <button onClick={() => requireVip(() => { setSelectedChatUser(u); setActiveTab('inbox'); })} className="flex-1 bg-slate-800 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1">{!isVip && <Lock className="w-3 h-3 text-amber-400" />} Chat</button>
                    <button onClick={() => requireVip(() => { setActiveCallUser(u); setActiveTab('live'); })} className="flex-1 zenith-royal py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1"><Video className="w-3 h-3" /> Call</button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
        {activeTab === 'feed' && <SocialHub currentUser={currentUser} myProfile={myProfile} requireVip={requireVip} />}
        {activeTab === 'play' && <PlayLounge currentUser={currentUser} myProfile={myProfile} refreshProfile={refreshProfile} requireVip={requireVip} />}
        {activeTab === 'live' && <LiveCallHub currentUser={currentUser} myProfile={myProfile} activeCallUser={activeCallUser} setActiveCallUser={setActiveCallUser} refreshProfile={refreshProfile} requireVip={requireVip} />}
        {activeTab === 'inbox' && <InboxHub currentUser={currentUser} myProfile={myProfile} users={users} selectedChatUser={selectedChatUser} setSelectedChatUser={setSelectedChatUser} requireVip={requireVip} />}
        {activeTab === 'wallet' && <WalletHub currentUser={currentUser} myProfile={myProfile} users={users} refreshProfile={refreshProfile} />}
        {activeTab === 'admin' && <AdminHub currentUser={currentUser} users={users} refreshUsers={fetchUsers} />}

        {activeTab === 'profile' && (
          <div className="zenith-card rounded-3xl p-5 space-y-4">
            {currentUser && myProfile ? (
              <>
                {!isEditingProfile ? (
                  <>
                    <div className="flex items-center gap-3">
                      {myProfile.avatar_url ? (
                        <img src={myProfile.avatar_url} alt="avatar" className="w-16 h-16 rounded-full object-cover border-2 border-amber-400" />
                      ) : (
                        <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center"><User className="w-7 h-7 text-amber-400" /></div>
                      )}
                      <div className="flex-1">
                        <h2 className="font-black text-lg text-amber-400 flex items-center gap-1.5">{myProfile.full_name}, {myProfile.age} {myProfile.is_verified && <ShieldCheck className="w-4 h-4 text-sky-400" />}</h2>
                        <p className="text-xs text-slate-400">{myProfile.country} • {myProfile.coins} Zenith Coins</p>
                        <p className="text-[11px] text-slate-500 truncate">{currentUser.email}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${isVip ? 'zenith-gold' : 'bg-slate-800 text-slate-300'}`}>{isVip ? 'ROYAL VIP' : 'FREE TIER'}</span>
                    </div>
                    <p className="text-xs text-slate-300 bg-[#06060c] p-3 rounded-xl border border-amber-500/15">{myProfile.bio || 'No bio yet — tap Edit Profile to add one.'}</p>
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => { syncEditForm(myProfile); setIsEditingProfile(true); }} className="flex-1 bg-amber-500 text-black py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1"><Pencil className="w-3.5 h-3.5" /> Edit Profile</button>
                      {!isVip && <button onClick={() => setShowPaywall(true)} className="flex-1 zenith-gold py-2.5 rounded-xl text-xs font-extrabold">Upgrade VIP</button>}
                      {!myProfile.is_verified && <button onClick={verifyAge18} className="px-3.5 py-2.5 rounded-xl zenith-royal text-xs font-extrabold">Verify 18+</button>}
                      {currentUser?.email === FOUNDER_EMAIL && (<button onClick={() => setActiveTab('admin')} className="px-3.5 py-2.5 rounded-xl bg-rose-600 text-xs font-extrabold">Admin Panel</button>)}
                      <button onClick={() => supabase.auth.signOut()} className="px-3.5 py-2.5 rounded-xl bg-slate-800 text-xs font-bold flex items-center gap-1"><LogOut className="w-3.5 h-3.5" /> Logout</button>
                    </div>
                  </>
                ) : (
                  <div className="space-y-3">
                    <h3 className="font-black text-amber-400 flex items-center gap-2"><Pencil className="w-4 h-4" /> Edit Your Profile</h3>
                    <div className="flex items-center gap-3">
                      {editAvatar ? <img src={editAvatar} alt="preview" className="w-16 h-16 rounded-full object-cover border-2 border-amber-400" /> : <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center"><Camera className="w-6 h-6 text-slate-400" /></div>}
                      <label className="flex-1 cursor-pointer bg-slate-800 py-2.5 rounded-xl text-xs font-bold text-center">
                        {uploadingAvatar ? 'Uploading...' : 'Upload Photo'}
                        <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
                      </label>
                    </div>
                    <input placeholder="Avatar Image URL (optional)" value={editAvatar} onChange={(e) => setEditAvatar(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" />
                    <input placeholder="Full Name" value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" />
                    <div className="flex gap-2">
                      <input type="number" min="18" max="99" placeholder="Age" value={editAge} onChange={(e) => setEditAge(e.target.value)} className="w-24 bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" />
                      <select value={editCountry} onChange={(e) => setEditCountry(e.target.value)} className="flex-1 bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm">{COUNTRIES.slice(1).map((c) => <option key={c} value={c}>{c}</option>)}</select>
                    </div>
                    <textarea placeholder="Your Bio..." value={editBio} onChange={(e) => setEditBio(e.target.value)} rows={3} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" />
                    <div className="flex gap-2">
                      <button onClick={handleSaveProfile} disabled={savingProfile} className="flex-1 zenith-gold py-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1"><Save className="w-4 h-4" /> {savingProfile ? 'Saving...' : ' 'Save Profile'}</button>
                      <button onClick={() => setIsEditingProfile(false)} className="px-5 py-3 rounded-xl bg-slate-800 text-xs font-bold">Cancel</button>
                    </div>
                                        <p className="text-[10px] text-slate-500 text-center flex items-center justify-center gap-1"><Check className="w-3 h-3 text-emerald-400" /> Changes show instantly in Discover & Feed.</p>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-6 space-y-3">
                <User className="w-10 h-10 text-amber-400 mx-auto" />
                <h3 className="font-bold">Create Your Zenith Profile</h3>
                <p className="text-xs text-slate-400">Sign up to claim 50 welcome coins and unlock global connections.</p>
                <button onClick={() => setShowAuth(true)} className="zenith-gold px-6 py-2.5 rounded-xl text-xs font-extrabold">Create Account / Login</button>
              </div>
            )}
          </div>
        )}
      </main>

      {showAuth && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <form onSubmit={handleAuth} className="zenith-card rounded-3xl p-5 w-full max-w-sm space-y-3 relative">
            <button type="button" onClick={() => setShowAuth(false)} className="absolute top-4 right-4 text-slate-400"><X className="w-5 h-5" /></button>
            <h2 className="font-black text-lg text-amber-400">{isSignUp ? 'Join Zenith Live' : 'Welcome Back'}</h2>
            {authMessage && <p className="text-xs text-amber-200 bg-amber-500/10 p-2 rounded-lg">{authMessage}</p>}
            {isSignUp && (
              <>
                <input required placeholder="Full Name or Stage Name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" />
                <div className="flex gap-2">
                  <div className="w-28"><label className="text-[10px] text-amber-400 font-bold block mb-1">Your Age (18+)</label><input required type="number" min="18" max="99" placeholder="Age" value={age} onChange={(e) => setAge(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-sm" /></div>
                  <div className="flex-1"><label className="text-[10px] text-amber-400 font-bold block mb-1">Your Country</label><select value={country} onChange={(e) => setCountry(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-sm">{COUNTRIES.slice(1).map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
                </div>
                <input placeholder="Short Bio (Dating, Games, Live...)" value={bio} onChange={(e) => setBio(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" />
              </>
            )}
            <input required type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" />
            <input required type="password" placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-sm" />
            <button disabled={loading} type="submit" className="w-full zenith-gold py-3 rounded-2xl font-extrabold text-sm">{loading ? 'Please wait...' : isSignUp ? 'Create Account & Get 50 Coins' : 'Sign In'}</button>
            <button type="button" onClick={() => setIsSignUp(!isSignUp)} className="w-full text-xs text-amber-400 underline">{isSignUp ? 'Already have an account? Sign In' : 'New to Zenith Live? Create Account'}</button>
          </form>
        </div>
      )}

      {showPaywall && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="zenith-card rounded-3xl p-5 w-full max-w-sm space-y-4 relative">
            <button onClick={() => setShowPaywall(false)} className="absolute top-4 right-4 text-slate-400"><X className="w-5 h-5" /></button>
            <div className="flex items-center gap-2 text-amber-400 font-black text-lg"><Crown className="w-6 h-6" /> Zenith Royal VIP</div>
            <ul className="text-xs space-y-2 text-slate-200">
              <li className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-amber-400" /> Global Country Filter, Inbox & HD Calls</li>
              <li className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-fuchsia-400" /> Live Multiplayer Games & VIP Late-Night Lounge (18+, Clean, Moderated)</li>
              <li className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-emerald-400" /> Verified Badge Priority + Extra Coins</li>
            </ul>
            <button onClick={activateVip} className="w-full py-3 rounded-2xl zenith-gold font-extrabold text-sm">Activate Royal VIP Now</button>
            <p className="text-[10px] text-slate-400 text-center">18+ only. Clean, moderated community. No explicit content allowed.</p>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-[#06060c]/95 border-t border-amber-500/20 px-1 py-2 flex justify-around z-30">
        {[
          { id: 'discover', label: 'Discover', icon: Globe },
          { id: 'feed', label: 'Feed', icon: Compass },
          { id: 'play', label: 'Play', icon: Gamepad2 },
          { id: 'live', label: 'Live', icon: Flame },
          { id: 'inbox', label: 'Inbox', icon: MessageCircle },
          { id: 'profile', label: 'Profile', icon: User },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.id} onClick={() => setActiveTab(t.id)} className={`flex flex-col items-center gap-1 px-2 py-1 rounded-xl ${activeTab === t.id ? 'text-amber-400' : 'text-slate-400'}`}>
              <Icon className="w-4 h-4" />
              <span className="text-[9px] font-bold">{t.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
                        }
                                              
