'use client';
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { User, ShieldCheck, Crown, Coins, Camera, LogOut, Loader2, BadgeCheck, X, Eye, Heart, Sparkles, MapPin, Calendar, Edit3, Image as ImageIcon, Video as VideoIcon } from 'lucide-react';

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
  const [activeProfileTab, setActiveProfileTab] = useState('posts');
  const [showPassword, setShowPassword] = useState(false);

  const INTERESTS_LIST = ['💕 Dating', '🎵 Music', '🎮 Gaming', '🎬 Movies', '⚽ Football', '🙏 Gospel', '✈️ Travel', '🍔 Food', '💼 Business', '📚 Books'];

  useEffect(() => { if (currentUser) fetchMyPosts(); }, [currentUser]);

  const fetchMyPosts = async () => {
    if (!currentUser) return;
    const { data } = await supabase.from('posts').select('*').eq('user_id', currentUser.id).order('created_at', { ascending: false }).limit(30);
    setMyPosts(data || []);
    const totalLikes = (data || []).reduce((s, p) => s + (p.likes_count || 0), 0);
    setMyLikes(totalLikes);
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setProfileMessage('');
    setLoading(true);
    try {
      if (isSignUp) {
        if (!fullName.trim()) throw new Error('Enter your full name.');
        const ageNum = Number(age);
        if (!age || ageNum < 18) throw new Error('Zenith Live is 18+ only. You must be 18 or older to join.');
        if (password.length < 6) throw new Error('Password must be at least 6 characters.');
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: fullName.trim(), country, age: ageNum } }
        });
        if (error) throw error;
        setProfileMessage('Account created! Check your email to confirm, then sign in. Welcome to Zenith Live — you get +50 Coins on first login!');
        setIsSignUp(false);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        setProfileMessage('Welcome back! Loading your profile...');
        await refreshProfile?.();
      }
    } catch (err) {
      setProfileMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setMyProfile?.(null);
    window.location.reload();
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) return;
    if (file.size > 5 * 1024 * 1024) { setProfileMessage('Photo too large. Max 5MB.'); return; }
    setLoading(true);
    try {
      const path = `avatars/${currentUser.id}_${Date.now()}.${file.name.split('.').pop()}`;
      const { error: upError } = await supabase.storage.from('zenith-media').upload(path, file);
      if (upError) throw new Error('Avatar upload failed. Check Storage bucket zenith-media is public: ' + upError.message);
      const { data } = supabase.storage.from('zenith-media').getPublicUrl(path);
      const { error: profError } = await supabase.from('profiles').update({ avatar_url: data.publicUrl }).eq('id', currentUser.id);
      if (profError) throw profError;
      await refreshProfile?.();
      setProfileMessage('Profile photo updated! Tap it to zoom and check how it looks.');
    } catch (err) {
      setProfileMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editName.trim()) { setProfileMessage('Name cannot be empty.'); return; }
    setLoading(true);
    try {
      const finalBio = editInterests ? `${editBio.trim()}\n\n✨ Vibe: ${editInterests}` : editBio.trim();
      const { error } = await supabase.from('profiles').update({
        full_name: editName.trim(),
        bio: finalBio,
        country: editCountry.trim()
      }).eq('id', currentUser.id);
      if (error) throw error;
      setEditing(false);
      await refreshProfile?.();
      setProfileMessage('Profile updated! Your new profile is live.');
    } catch (err) {
      setProfileMessage('Update failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };
    // NOT SIGNED IN - Show Auth Form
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
          <button disabled={loading} type="submit" className="w-full zenith-gold py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1">
            {loading && <Loader2 className="w-3 h-3 animate-spin" />} {isSignUp ? 'Create Account' : 'Sign In'}
          </button>
          <button type="button" onClick={() => { setIsSignUp(!isSignUp); setProfileMessage(''); }} className="w-full text-xs text-amber-300 underline">
            {isSignUp ? 'Already have account? Sign In' : 'New here? Create Free Account'}
          </button>
          <p className="text-[10px] text-slate-400 text-center flex items-center justify-center gap-1"><ShieldCheck className="w-3 h-3 text-emerald-400" /> 18+ Only. Clean community. No explicit content. Violations = ban.</p>
        </form>
      </div>
    );
  }

  // SIGNED IN - Show Profile
  return (
    <div className="space-y-4">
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
          <h2 className="font-black text-lg flex items-center justify-center gap-1">
            {myProfile?.full_name || 'Zenith Member'}
            {myProfile?.is_verified && <BadgeCheck className="w-4 h-4 text-sky-400" />}
            {myProfile?.is_vip && <Crown className="w-4 h-4 text-amber-400" />}
          </h2>
          <p className="text-xs text-slate-400 flex items-center justify-center gap-1"><MapPin className="w-3 h-3 text-amber-400" /> {myProfile?.country} • <Calendar className="w-3 h-3" /> {myProfile?.age} yrs • {myProfile?.is_vip ? '👑 ROYAL VIP' : 'Free Member'}</p>
          <p className="text-xs text-slate-300 whitespace-pre-wrap">{myProfile?.bio || 'No bio yet. Tap Edit to add your vibe!'}</p>
          <div className="flex justify-center gap-2 flex-wrap">
            <span className="bg-amber-500/10 border border-amber-500/30 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1"><Coins className="w-3 h-3 text-amber-400" /> {myProfile?.coins ?? 0} Coins</span>
            <span className="bg-rose-500/10 border border-rose-500/30 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1"><Heart className="w-3 h-3 text-rose-400" /> {myLikes} Likes</span>
            <span className="bg-purple-500/10 border border-purple-500/30 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1"><ImageIcon className="w-3 h-3 text-purple-400" /> {myPosts.length} Posts</span>
            {myProfile?.is_verified ? <span className="bg-sky-500/10 border border-sky-500/30 px-3 py-1 rounded-full text-xs font-bold text-sky-300 flex items-center gap-1"><ShieldCheck className="w-3 h-3" /> Verified</span> : <span className="bg-slate-800 px-3 py-1 rounded-full text-xs text-slate-400">Not Verified</span>}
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
          <h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> Edit Your Profile — Make It Stand Out</h3>
          <input placeholder="Full Name" value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs" />
          <div className="grid grid-cols-2 gap-2"><input placeholder="Age" type="number" min="18" value={editAge} onChange={(e) => setEditAge(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs" /><select value={editGender} onChange={(e) => setEditGender(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs"><option>Male</option><option>Female</option><option>Other</option></select></div>
          <input placeholder="Country" value={editCountry} onChange={(e) => setEditCountry(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs" />
          <textarea placeholder="Bio — Tell people your vibe (clean, no explicit content)" value={editBio} onChange={(e) => setEditBio(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs h-20" />
          <p className="text-[11px] font-bold text-slate-300">Your Vibe / Interests — Tap to add:</p>
          <div className="flex flex-wrap gap-1.5">{INTERESTS_LIST.map(tag => (<button key={tag} type="button" onClick={() => setEditInterests(prev => prev.includes(tag) ? prev.replace(tag, '').trim() : (prev + ' ' + tag).trim())} className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${editInterests.includes(tag) ? 'bg-amber-400 text-black border-amber-400' : 'border-slate-700 text-slate-300'}`}>{tag}</button>))}</div>
          <button disabled={loading} type="submit" className="w-full zenith-gold py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1">{loading && <Loader2 className="w-3 h-3 animate-spin" />} Save Changes</button>
        </form>
      )}

      <div className="flex gap-2 bg-[#10101e] p-1 rounded-2xl border border-amber-500/20">
        <button onClick={() => setActiveProfileTab('posts')} className={`flex-1 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1 ${activeProfileTab === 'posts' ? 'zenith-gold' : 'text-slate-400'}`}><ImageIcon className="w-3.5 h-3.5" /> My Posts ({myPosts.length})</button>
        <button onClick={() => setActiveProfileTab('about')} className={`flex-1 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1 ${activeProfileTab === 'about' ? 'zenith-gold' : 'text-slate-400'}`}><User className="w-3.5 h-3.5" /> About</button>
      </div>

      {activeProfileTab === 'posts' && (
        <div>
          {myPosts.length === 0 ? (<div className="zenith-card rounded-2xl p-6 text-center"><p className="text-xs text-slate-400">You have no posts yet.</p><p className="text-[11px] text-amber-400 font-bold mt-1">Go to Social → Global Feed → Post your first photo / video with Music 🎵</p></div>) : (<div className="grid grid-cols-3 gap-1">{myPosts.map(p => (<div key={p.id} className="relative">{p.media_type === 'video' ? <video src={p.media_url} className="w-full h-28 object-cover rounded" /> : p.media_url ? <img src={p.media_url} className="w-full h-28 object-cover rounded" /> : <div className="w-full h-28 bg-[#121224] rounded flex items-center justify-center text-[10px] p-1 text-center">{p.caption?.slice(0,40)}</div>}<span className="absolute bottom-1 left-1 text-[8px] bg-black/80 px-1 rounded text-white flex items-center gap-1"><Heart className="w-2 h-2 text-rose-400" /> {p.likes_count || 0} • {new Date(p.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>{p.media_type === 'video' && <span className="absolute top-1 right-1 bg-black/70 p-1 rounded-full"><VideoIcon className="w-3 h-3 text-white" /></span>}</div>))}</div>)}
        </div>
      )}

      {activeProfileTab === 'about' && (
        <div className="zenith-card rounded-2xl p-4 space-y-1.5">
          <h3 className="text-xs font-extrabold text-amber-400">How To Get Verified ✅</h3>
          <p className="text-[11px] text-slate-400">1. Add a clear profile photo (your face) • 2. Complete your bio • 3. Be active in Social / Live / Games • 4. Founder verifies you manually. Verified members get more trust, more gifts, more matches.</p>
          <p className="text-[11px] text-slate-400 mt-2">Member Since: {currentUser?.created_at ? new Date(currentUser.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Zenith Live Member'}</p>
        </div>
      )}

      {showAvatarZoom && (<div onClick={() => setShowAvatarZoom(false)} className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"><button onClick={() => setShowAvatarZoom(false)} className="absolute top-4 right-4 bg-white/10 p-2 rounded-full"><X className="w-5 h-5 text-white" /></button><img src={myProfile?.avatar_url || '/logo.png'} className="max-w-full max-h-full object-contain rounded-xl" /><p className="absolute bottom-4 text-white text-xs bg-black/60 px-3 py-1 rounded-full">Tap anywhere to close • Pinch to zoom • This is how others see you</p></div>)}
    </div>
  );
      }
