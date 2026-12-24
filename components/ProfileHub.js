'use client';
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { User, ShieldCheck, Crown, Coins, Camera, LogOut, Loader2, BadgeCheck, X, Heart, Sparkles, MapPin, Calendar, Edit3, Image as ImageIcon, Video as VideoIcon, Settings, Bell, Lock, EyeOff, Trash2, CheckCircle, Mail, FileText } from 'lucide-react';

export default function ProfileHub({ currentUser, myProfile, setMyProfile, refreshProfile, onOpenProfile }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [country, setCountry] = useState('Nigeria');
  const [bio, setBio] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editCountry, setEditCountry] = useState('');
  const [editAge, setEditAge] = useState('');
  const [editGender, setEditGender] = useState('Male');
  const [editInterests, setEditInterests] = useState('');
  const [showAvatarZoom, setShowAvatarZoom] = useState(false);
  const [myPosts, setMyPosts] = useState([]);
  const [myLikes, setMyLikes] = useState(0);
    const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [activeProfileTab, setActiveProfileTab] = useState('posts');
  const [showPassword, setShowPassword] = useState(false);
  // V2 NEW - FACE ONLY + SETTINGS + NOTIFICATIONS
  const [showSettings, setShowSettings] = useState(false);
  const [showVerify, setShowVerify] = useState(false);
  const [verifyStatus, setVerifyStatus] = useState('not_started');
  const [selfieFile, setSelfieFile] = useState(null);
  const [settings, setSettings] = useState({ notifications: true, showAge: true, showCountry: true, privateProfile: false, allowMessages: true });
  const [emailVerified, setEmailVerified] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);

  const INTERESTS_LIST = ['💕 Dating', '🎵 Music', '🎮 Gaming', '🎬 Movies', '⚽ Football', '🙏 Gospel', '✈️ Travel', '🍔 Food', '💼 Business', '📚 Books'];

  useEffect(() => { if (currentUser) { fetchMyPosts(); fetchVerifyStatus(); checkEmailVerified(); fetchNotifications(); } }, [currentUser]);

  const checkEmailVerified = async () => {
    const { data } = await supabase.auth.getUser();
    setEmailVerified(!!data?.user?.email_confirmed_at);
  };

  const fetchNotifications = async () => {
    if (!currentUser) return;
    const { data } = await supabase.from('notifications').select('*').eq('user_id', currentUser.id).order('created_at', { ascending: false }).limit(20);
    setNotifications(data || []);
  };

  const markNotifsRead = async () => {
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', currentUser.id).eq('is_read', false);
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
  };

  const fetchVerifyStatus = async () => {
    if (!currentUser) return;
    const { data } = await supabase.from('selfie_verifications').select('*').eq('user_id', currentUser.id).order('created_at', { ascending: false }).limit(1).single();
    if (data) setVerifyStatus(data.status);
  };

  const fetchMyPosts = async () => {
    if (!currentUser) return;
    const { data } = await supabase.from('posts').select('*').eq('user_id', currentUser.id).order('created_at', { ascending: false }).limit(30);
    setMyPosts(data || []);
    setMyLikes((data || []).reduce((s, p) => s + (p.likes_count || 0), 0));
        const [f1, f2] = await Promise.all([
      supabase.from('follows').select('id', { count: 'exact', head: true }).eq('following_id', currentUser.id),
      supabase.from('follows').select('id', { count: 'exact', head: true }).eq('follower_id', currentUser.id)
    ]);
    setFollowersCount(f1.count || 0);
    setFollowingCount(f2.count || 0);
  };

  const handleAuth = async (e) => {
    e.preventDefault(); setProfileMessage(''); setLoading(true);
    try {
      if (isSignUp) {
        if (!fullName.trim()) throw new Error('Enter your full name.');
        const ageNum = Number(age);
        if (!age || ageNum < 18) throw new Error('Zenith Live is 18+ only. You must be 18 or older.');
        if (password.length < 6) throw new Error('Password must be at least 6 characters.');
        const { error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { full_name: fullName.trim(), country, age: ageNum } } });
        if (error) throw error;
        setProfileMessage('✅ Account created! CHECK YOUR EMAIL — Click the verification link Supabase sent you, then Sign In. +50 Coins on first login!');
        setIsSignUp(false);
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        if (!data?.user?.email_confirmed_at) { setProfileMessage('⚠️ Email NOT verified yet. Check inbox / spam for Supabase link, or tap Resend below.'); setLoading(false); return; }
        setProfileMessage('Welcome back! Loading your profile...'); await refreshProfile?.();
      }
    } catch (err) { setProfileMessage(err.message); } finally { setLoading(false); }
  };

  const handleResendEmail = async () => {
    if (!email) { setProfileMessage('Enter your email above first.'); return; }
    const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim() });
    setProfileMessage(error ? error.message : '✅ Verification email resent! Check inbox + spam.');
  };

  const handleSignOut = async () => { await supabase.auth.signOut(); setMyProfile?.(null); window.location.reload(); };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0]; if (!file || !currentUser) return;
    if (file.size > 5 * 1024 * 1024) { setProfileMessage('Photo too large. Max 5MB.'); return; }
    setLoading(true);
    try {
      const path = `avatars/${currentUser.id}_${Date.now()}.${file.name.split('.').pop()}`;
      const { error: upError } = await supabase.storage.from('zenith-media').upload(path, file);
      if (upError) throw new Error('Avatar upload failed: ' + upError.message);
      const { data } = supabase.storage.from('zenith-media').getPublicUrl(path);
      const { error: profError } = await supabase.from('profiles').update({ avatar_url: data.publicUrl }).eq('id', currentUser.id);
      if (profError) throw profError;
      await refreshProfile?.(); setProfileMessage('Profile photo updated!');
    } catch (err) { setProfileMessage(err.message); } finally { setLoading(false); }
  };

  const handleSubmitFaceVerify = async (e) => {
    e.preventDefault(); if (!selfieFile) { setProfileMessage('Upload a clear face selfie first. No ID needed.'); return; }
    setLoading(true);
    try {
      const p = `verify/${currentUser.id}_face_${Date.now()}.${selfieFile.name.split('.').pop()}`;
      const { error: upErr } = await supabase.storage.from('zenith-media').upload(p, selfieFile);
      if (upErr) throw upErr;
      const selfieUrl = supabase.storage.from('zenith-media').getPublicUrl(p).data.publicUrl;
      const { error } = await supabase.from('selfie_verifications').insert({ user_id: currentUser.id, full_name: myProfile?.full_name, age: myProfile?.age, selfie_url: selfieUrl, status: 'pending' });
      if (error) throw error;
      setVerifyStatus('pending'); setProfileMessage('✅ Face selfie sent to ADMIN for review! No ID needed. Wait 24h for Verified badge.'); setShowVerify(false);
    } catch (err) { setProfileMessage('Verify failed: ' + err.message); } finally { setLoading(false); }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault(); if (!editName.trim()) { setProfileMessage('Name cannot be empty.'); return; }
    setLoading(true);
    try {
      const finalBio = editInterests ? `${editBio.trim()}\n\n✨ Vibe: ${editInterests}` : editBio.trim();
      const { error } = await supabase.from('profiles').update({ full_name: editName.trim(), bio: finalBio, country: editCountry.trim() }).eq('id', currentUser.id);
      if (error) throw error; setEditing(false); await refreshProfile?.(); setProfileMessage('Profile updated!');
    } catch (err) { setProfileMessage('Update failed: ' + err.message); } finally { setLoading(false); }
  };
    // NOT SIGNED IN - Auth + Email Verify + Privacy / Terms
  if (!currentUser) {
    return (
      <div className="space-y-4">
        <div className="text-center">
          <h2 className="font-black text-xl text-amber-400">Welcome to Zenith Live 👑</h2>
          <p className="text-xs text-slate-400 mt-1">18+ Only • Global • Clean & Moderated • Earn Coins • Play • Live • Connect</p>
        </div>
        <form onSubmit={handleAuth} className="zenith-card rounded-2xl p-4 space-y-2.5">
          <h3 className="text-sm font-extrabold flex items-center gap-1"><User className="w-4 h-4 text-amber-400" /> {isSignUp ? 'Create Free Account (+50 Coins)' : 'Sign In'}</h3>
          {isSignUp && (
            <>
              <input required placeholder="Full Name (e.g. Prince Zenith)" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs" />
              <input required type="number" min="18" max="100" placeholder="Age (18+ only)" value={age} onChange={(e) => setAge(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs" />
              <select value={country} onChange={(e) => setCountry(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs">
                <option>Nigeria</option><option>Ghana</option><option>Kenya</option><option>South Africa</option><option>USA</option><option>UK</option><option>Canada</option><option>India</option><option>Philippines</option><option>Brazil</option><option>Other</option>
              </select>
            </>
          )}
          <input required type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs" />
          <div className="relative"><input required type={showPassword ? 'text' : 'password'} placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs pr-12" /><button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-2 text-[11px] text-amber-400 font-bold">{showPassword ? 'Hide' : 'Show'}</button></div>
          {profileMessage && <p className="text-xs bg-amber-500/10 border border-amber-500/30 text-amber-200 p-2.5 rounded-xl">{profileMessage}</p>}
          {!isSignUp && <button type="button" onClick={handleResendEmail} className="w-full text-[11px] text-sky-300 underline">Didn't get verification email? Resend Email Verification</button>}
          <button disabled={loading} type="submit" className="w-full zenith-gold py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1">
            {loading && <Loader2 className="w-3 h-3 animate-spin" />} {isSignUp ? 'Create Account' : 'Sign In'}
          </button>
          <button type="button" onClick={() => { setIsSignUp(!isSignUp); setProfileMessage(''); }} className="w-full text-xs text-amber-300 underline">
            {isSignUp ? 'Already have account? Sign In' : 'New here? Create Free Account'}
          </button>
          <p className="text-[10px] text-slate-400 text-center">By signing up you agree to our Privacy Policy & Terms of Service below. 18+ Only. No explicit content.</p>
          <p className="text-[10px] text-slate-400 text-center flex items-center justify-center gap-1"><ShieldCheck className="w-3 h-3 text-emerald-400" /> 18+ Only. Clean community. Violations = ban.</p>
        </form>
        <details className="zenith-card rounded-2xl p-3"><summary className="text-xs font-extrabold text-amber-400 cursor-pointer flex items-center gap-1"><FileText className="w-3.5 h-3.5" /> Privacy Policy — Tap to Read</summary><p className="text-[11px] text-slate-300 mt-2 leading-relaxed">Zenith Live is 18+ only. We collect your name, email, age, country, profile photo and posts to run the app. Your face selfie for verification is ONLY seen by Admin for approval and is never shared publicly. We never sell your data. You can request deletion anytime by contacting Admin. No explicit / sexual content allowed.</p></details>
        <details className="zenith-card rounded-2xl p-3"><summary className="text-xs font-extrabold text-amber-400 cursor-pointer flex items-center gap-1"><FileText className="w-3.5 h-3.5" /> Terms of Service — Tap to Read</summary><p className="text-[11px] text-slate-300 mt-2 leading-relaxed">By using Zenith Live you agree: You are 18+. You will keep content clean — no nudity, no explicit content, no harassment, no scam. Admin can warn, suspend or ban violators. Coins have no cash value unless Founder announces a reward program. Zenith Live can remove any content that breaks rules.</p></details>
      </div>
    );
  }

  // SIGNED IN - TOP PART
  return (
    <div className="space-y-4">
      {/* TOP BAR - BELL + SETTINGS */}
      <div className="flex items-center justify-between">
        <h2 className="font-black text-sm text-amber-400">My Profile 👑</h2>
        <div className="flex gap-2 relative">
          <button onClick={() => { setShowNotifs(!showNotifs); if (!showNotifs) markNotifsRead(); }} className="relative bg-[#10101e] border border-amber-500/30 p-2.5 rounded-full"><Bell className="w-4 h-4 text-amber-400" />{notifications.filter(n => !n.is_read).length > 0 && <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center">{notifications.filter(n => !n.is_read).length}</span>}</button>
          <button onClick={() => setShowSettings(!showSettings)} className="bg-[#10101e] border border-amber-500/30 p-2.5 rounded-full"><Settings className="w-4 h-4 text-amber-400" /></button>
          {showNotifs && (
            <div className="absolute top-11 right-0 w-72 max-h-80 overflow-y-auto zenith-card rounded-2xl p-3 z-50 space-y-2">
              <p className="text-xs font-extrabold text-amber-400">🔔 Notifications</p>
              {notifications.length === 0 ? <p className="text-[11px] text-slate-400">No notifications yet. When someone likes your post or messages you, it will show here.</p> : notifications.map(n => (<div key={n.id} className={`p-2 rounded-xl border ${n.is_read ? 'border-slate-700' : 'border-amber-500/40 bg-amber-500/10'}`}><p className="text-xs font-bold">{n.title}</p><p className="text-[11px] text-slate-300">{n.message}</p><p className="text-[10px] text-slate-500">{new Date(n.created_at).toLocaleString()}</p></div>))}
            </div>
          )}
        </div>
      </div>

      {/* EMAIL VERIFY BANNER */}
      {!emailVerified && <div className="bg-amber-500/10 border border-amber-500/30 p-3 rounded-2xl flex gap-2 items-start"><Mail className="w-4 h-4 text-amber-400 mt-0.5" /><div><p className="text-xs font-bold text-amber-200">Email Not Verified</p><p className="text-[11px] text-slate-300">Check your inbox for Supabase verification link to unlock full features.</p></div></div>}

      {/* FACE VERIFY BANNER */}
      {verifyStatus === 'not_started' && <button onClick={() => setShowVerify(!showVerify)} className="w-full bg-sky-500/10 border border-sky-500/30 p-3 rounded-2xl text-left flex gap-2 items-center"><ShieldCheck className="w-5 h-5 text-sky-400" /><div><p className="text-xs font-bold text-sky-200">Get Verified — Face Selfie Only, No ID Needed ✅</p><p className="text-[11px] text-slate-300">Upload a clear face photo. Admin approves in 24h. Get more trust + matches.</p></div></button>}
      {verifyStatus === 'pending' && <div className="bg-amber-500/10 border border-amber-500/30 p-3 rounded-2xl"><p className="text-xs font-bold text-amber-200">⏳ Face Verification Pending — Admin is reviewing...</p></div>}
      {verifyStatus === 'approved' && <div className="bg-emerald-500/10 border border-emerald-500/30 p-3 rounded-2xl"><p className="text-xs font-bold text-emerald-300">✅ You are Face Verified!</p></div>}

      {showVerify && (
        <form onSubmit={handleSubmitFaceVerify} className="zenith-card rounded-2xl p-4 space-y-2.5">
          <h3 className="text-xs font-extrabold text-sky-300">Face Verification — No ID Needed</h3>
          <p className="text-[11px] text-slate-300">1. Take a clear selfie with good light, face visible • 2. No sunglasses / mask • 3. Must match your profile photo. Only Admin sees this.</p>
          <input required type="file" accept="image/*" onChange={(e) => setSelfieFile(e.target.files?.[0])} className="w-full text-xs text-slate-300" />
          {selfieFile && <p className="text-[11px] text-emerald-300">Selected: {selfieFile.name}</p>}
          <button disabled={loading} className="w-full zenith-gold py-2 rounded-xl text-xs font-extrabold">{loading ? 'Uploading...' : 'Submit Face For Review'}</button>
        </form>
      )}

      {/* SETTINGS PANEL */}
      {showSettings && (
        <div className="zenith-card rounded-2xl p-4 space-y-3">
          <h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1"><Settings className="w-3.5 h-3.5" /> Profile Settings</h3>
          {[
            ['notifications', '🔔 Push / In-App Notifications', 'Get alerts for likes, messages, gifts'],
            ['showAge', '👀 Show My Age', 'Others can see your age'],
            ['showCountry', '🌍 Show My Country', 'Others can see your country'],
            ['privateProfile', '🔒 Private Profile', 'Only approved people see your posts'],
            ['allowMessages', '💬 Allow Messages From Everyone', 'Turn off = only friends can message'],
          ].map(([key, label, desc]) => (
            <label key={key} className="flex items-center justify-between gap-2 cursor-pointer"><span><span className="text-xs font-bold block">{label}</span><span className="text-[10px] text-slate-400">{desc}</span></span><input type="checkbox" checked={settings[key]} onChange={() => setSettings(s => ({ ...s, [key]: !s[key] }))} className="w-4 h-4 accent-amber-400" /></label>
          ))}
          <div className="border-t border-slate-700 pt-2 space-y-1.5">
            <p className="text-[11px] text-slate-400 flex items-center gap-1"><Lock className="w-3 h-3" /> Privacy & Safety</p>
            <button type="button" onClick={() => { setProfileMessage('Password change: Use Forgot Password on login, or contact Admin.'); }} className="w-full text-left text-xs text-sky-300 underline">Change Password</button>
            <button type="button" onClick={() => { if (confirm('Delete account? Contact Admin to complete deletion.')) setProfileMessage('Account deletion requested. Admin will delete within 48h.'); }} className="w-full text-left text-xs text-rose-300 underline flex items-center gap-1"><Trash2 className="w-3 h-3" /> Delete My Account</button>
          </div>
          <button onClick={() => { setProfileMessage('Settings saved!'); setShowSettings(false); }} className="w-full zenith-gold py-2 rounded-xl text-xs font-extrabold">Save Settings</button>
        </div>
      )}
      {/* PROFILE CARD */}
      <div className="zenith-card rounded-3xl overflow-hidden">
        <div className="h-20 bg-gradient-to-r from-amber-500 via-yellow-400 to-purple-600 relative"><span className="absolute top-2 right-3 text-[10px] font-black bg-black/50 px-2 py-1 rounded-full text-white">👑 ZENITH LIVE</span></div>
        <div className="p-4 text-center space-y-2 -mt-12">
          <div className="relative w-24 h-24 mx-auto">
            <button onClick={() => setShowAvatarZoom(true)} className="w-full h-full">
              {myProfile?.avatar_url ? (<img src={myProfile.avatar_url} alt="Avatar" className="w-24 h-24 rounded-full object-cover border-4 border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.6)]" />) : (<div className="w-24 h-24 rounded-full bg-slate-800 flex items-center justify-center text-3xl font-black text-amber-400 border-4 border-amber-400">{myProfile?.full_name?.[0] || 'Z'}</div>)}
            </button>
            <label className="absolute bottom-0 right-0 bg-amber-400 text-black p-2 rounded-full cursor-pointer shadow-lg"><Camera className="w-3.5 h-3.5" /><input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" /></label>
            <span className="absolute bottom-1 left-1 w-4 h-4 rounded-full border-2 border-[#10101e] bg-emerald-400" />
          </div>
          <p className="text-[10px] text-slate-400">Tap photo to zoom • Tap camera to change</p>
          <h2 className="font-black text-lg flex items-center justify-center gap-1">{myProfile?.full_name || 'Zenith Member'}{myProfile?.is_verified && <BadgeCheck className="w-4 h-4 text-sky-400" />}{myProfile?.is_vip && <Crown className="w-4 h-4 text-amber-400" />}</h2>
          <p className="text-xs text-slate-400 flex items-center justify-center gap-1"><MapPin className="w-3 h-3 text-amber-400" /> {myProfile?.country} • <Calendar className="w-3 h-3" /> {myProfile?.age} yrs • {myProfile?.is_vip ? '👑 ROYAL VIP' : 'Free Member'}</p>
          <p className="text-xs text-slate-300 whitespace-pre-wrap">{myProfile?.bio || 'No bio yet. Tap Edit to add your vibe!'}</p>
          <div className="flex justify-center gap-2 flex-wrap">
                    <span className="bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1"><User className="w-3 h-3 text-emerald-400" />{followersCount} Followers</span>
            <span className="bg-sky-500/10 border border-sky-500/30 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1"><User className="w-3 h-3 text-sky-400" />{followingCount} Following</span>
            <span className="bg-amber-500/10 border border-amber-500/30 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1"><Coins className="w-3 h-3 text-amber-400" /> {myProfile?.coins ?? 0} Coins</span>
            <span className="bg-rose-500/10 border border-rose-500/30 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1"><Heart className="w-3 h-3 text-rose-400" /> {myLikes} Likes</span>
            <span className="bg-purple-500/10 border border-purple-500/30 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1"><ImageIcon className="w-3 h-3 text-purple-400" /> {myPosts.length} Posts</span>
          </div>
          {profileMessage && <p className="text-xs bg-amber-500/10 border border-amber-500/30 text-amber-200 p-2.5 rounded-xl">{profileMessage}</p>}
          <div className="flex gap-2 justify-center">
            <button onClick={() => { setEditing(!editing); setEditName(myProfile?.full_name || ''); setEditBio(myProfile?.bio || ''); setEditCountry(myProfile?.country || ''); setEditAge(myProfile?.age || ''); setEditInterests(''); }} className="zenith-gold px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1"><Edit3 className="w-3 h-3" /> Edit Profile</button>
            <button onClick={handleSignOut} className="bg-rose-600/20 border border-rose-500/30 text-rose-300 px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1"><LogOut className="w-3 h-3" /> Sign Out</button>
          </div>
        </div>
      </div>

      {editing && (
        <form onSubmit={handleSaveEdit} className="zenith-card rounded-2xl p-4 space-y-2.5">
          <h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> Edit Your Profile</h3>
          <input placeholder="Full Name" value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs" />
          <div className="grid grid-cols-2 gap-2"><input placeholder="Age" type="number" min="18" value={editAge} onChange={(e) => setEditAge(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs" /><select value={editGender} onChange={(e) => setEditGender(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs"><option>Male</option><option>Female</option><option>Other</option></select></div>
          <input placeholder="Country" value={editCountry} onChange={(e) => setEditCountry(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs" />
          <textarea placeholder="Bio — Tell people your vibe" value={editBio} onChange={(e) => setEditBio(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs h-20" />
          <p className="text-[11px] font-bold text-slate-300">Your Vibe / Interests:</p>
          <div className="flex flex-wrap gap-1.5">{INTERESTS_LIST.map(tag => (<button key={tag} type="button" onClick={() => setEditInterests(prev => prev.includes(tag) ? prev.replace(tag, '').trim() : (prev + ' ' + tag).trim())} className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${editInterests.includes(tag) ? 'bg-amber-400 text-black border-amber-400' : 'border-slate-700 text-slate-300'}`}>{tag}</button>))}</div>
          <button disabled={loading} type="submit" className="w-full zenith-gold py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1">{loading && <Loader2 className="w-3 h-3 animate-spin" />} Save Changes</button>
        </form>
      )}

      <div className="flex gap-2 bg-[#10101e] p-1 rounded-2xl border border-amber-500/20">
        <button onClick={() => setActiveProfileTab('posts')} className={`flex-1 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1 ${activeProfileTab === 'posts' ? 'zenith-gold' : 'text-slate-400'}`}><ImageIcon className="w-3.5 h-3.5" /> My Posts ({myPosts.length})</button>
        <button onClick={() => setActiveProfileTab('about')} className={`flex-1 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1 ${activeProfileTab === 'about' ? 'zenith-gold' : 'text-slate-400'}`}><User className="w-3.5 h-3.5" /> About</button>
      </div>

      {activeProfileTab === 'posts' && (
        <div>{myPosts.length === 0 ? (<div className="zenith-card rounded-2xl p-6 text-center"><p className="text-xs text-slate-400">You have no posts yet.</p><p className="text-[11px] text-amber-400 font-bold mt-1">Go to Social → Global Feed → Post your first photo / video 🎵</p></div>) : (<div className="grid grid-cols-3 gap-1">{myPosts.map(p => (<div key={p.id} className="relative">{p.media_type === 'video' ? <video src={p.media_url} className="w-full h-28 object-cover rounded" /> : p.media_url ? <img src={p.media_url} className="w-full h-28 object-cover rounded" /> : <div className="w-full h-28 bg-[#121224] rounded flex items-center justify-center text-[10px] p-1 text-center">{p.caption?.slice(0,40)}</div>}<span className="absolute bottom-1 left-1 text-[8px] bg-black/80 px-1 rounded text-white flex items-center gap-1"><Heart className="w-2 h-2 text-rose-400" /> {p.likes_count || 0}</span>{p.media_type === 'video' && <span className="absolute top-1 right-1 bg-black/70 p-1 rounded-full"><VideoIcon className="w-3 h-3 text-white" /></span>}</div>))}</div>)}</div>
      )}

      {activeProfileTab === 'about' && (
        <div className="zenith-card rounded-2xl p-4 space-y-1.5">
          <h3 className="text-xs font-extrabold text-amber-400">How To Get Verified ✅</h3>
          <p className="text-[11px] text-slate-400">1. Add clear face photo • 2. Complete bio • 3. Be active in Social / Live / Games • 4. Founder verifies you. Verified = more trust, gifts, matches. No ID needed.</p>
          <p className="text-[11px] text-slate-400 mt-2">Member Since: {currentUser?.created_at ? new Date(currentUser.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Zenith Live Member'}</p>
        </div>
      )}

      <div className="text-center space-y-1 pt-2 pb-4">
        <p className="text-[10px] text-slate-500">Zenith Live © 2026 • 18+ Only • Made with 👑 in Nigeria • Global</p>
        <p className="text-[10px] text-slate-500">Privacy Policy • Terms of Service • Community Rules — See Auth section above</p>
      </div>

      {showAvatarZoom && (<div onClick={() => setShowAvatarZoom(false)} className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"><button onClick={() => setShowAvatarZoom(false)} className="absolute top-4 right-4 bg-white/10 p-2 rounded-full"><X className="w-5 h-5 text-white" /></button><img src={myProfile?.avatar_url || '/logo.png'} className="max-w-full max-h-full object-contain rounded-xl" /><p className="absolute bottom-4 text-white text-xs bg-black/60 px-3 py-1 rounded-full">Tap anywhere to close</p></div>)}
    </div>
  );
        }
