'use client';
import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { User, ShieldCheck, Crown, Coins, Camera, LogOut, Loader2, BadgeCheck } from 'lucide-react';

export default function ProfileHub({ currentUser, myProfile, setMyProfile, refreshProfile }) {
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
          options: { data: { full_name: fullName.trim() } }
        });
        if (error) throw error;
        // Profile will be created by app/page.js on first login - with +50 welcome coins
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
    if (file.size > 2 * 1024 * 1024) { setProfileMessage('Photo too large. Max 2MB.'); return; }
    setLoading(true);
    try {
      const path = `avatars/${currentUser.id}_${Date.now()}.${file.name.split('.').pop()}`;
      const { error: upError } = await supabase.storage.from('zenith-media').upload(path, file);
      if (upError) throw new Error('Avatar upload failed. Check Storage bucket zenith-media is public: ' + upError.message);
      const { data } = supabase.storage.from('zenith-media').getPublicUrl(path);
      const { error: profError } = await supabase.from('profiles').update({ avatar_url: data.publicUrl }).eq('id', currentUser.id);
      if (profError) throw profError;
      await refreshProfile?.();
      setProfileMessage('Profile photo updated!');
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
      const { error } = await supabase.from('profiles').update({
        full_name: editName.trim(),
        bio: editBio.trim(),
        country: editCountry.trim()
      }).eq('id', currentUser.id);
      if (error) throw error;
      setEditing(false);
      await refreshProfile?.();
      setProfileMessage('Profile updated!');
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
          <input required type="password" placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs" />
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
      <div className="zenith-card rounded-3xl p-4 text-center space-y-2">
        <div className="relative w-20 h-20 mx-auto">
          {myProfile?.avatar_url ? (
            <img src={myProfile.avatar_url} alt="Avatar" className="w-20 h-20 rounded-full object-cover border-2 border-amber-400" />
          ) : (
            <div className="w-20 h-20 rounded-full bg-slate-800 flex items-center justify-center text-2xl font-black text-amber-400 border-2 border-amber-400">{myProfile?.full_name?.[0] || 'Z'}</div>
          )}
          <label className="absolute bottom-0 right-0 bg-amber-400 text-black p-1.5 rounded-full cursor-pointer"><Camera className="w-3 h-3" /><input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" /></label>
        </div>
        <h2 className="font-black text-lg flex items-center justify-center gap-1">
          {myProfile?.full_name || 'Zenith Member'}
          {myProfile?.is_verified && <BadgeCheck className="w-4 h-4 text-sky-400" />}
          {myProfile?.is_vip && <Crown className="w-4 h-4 text-amber-400" />}
        </h2>
        <p className="text-xs text-slate-400">{myProfile?.country} • {myProfile?.age} yrs • {myProfile?.is_vip ? '👑 ROYAL VIP' : 'Free Member'}</p>
        <p className="text-xs text-slate-300">{myProfile?.bio || 'No bio yet. Tap Edit to add your vibe!'}</p>
        <div className="flex justify-center gap-2">
          <span className="bg-amber-500/10 border border-amber-500/30 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1"><Coins className="w-3 h-3 text-amber-400" /> {myProfile?.coins ?? 0} Coins</span>
          {myProfile?.is_verified ? <span className="bg-sky-500/10 border border-sky-500/30 px-3 py-1 rounded-full text-xs font-bold text-sky-300 flex items-center gap-1"><ShieldCheck className="w-3 h-3" /> Verified</span> : <span className="bg-slate-800 px-3 py-1 rounded-full text-xs text-slate-400">Not Verified</span>}
        </div>
        {profileMessage && <p className="text-xs bg-amber-500/10 border border-amber-500/30 text-amber-200 p-2.5 rounded-xl">{profileMessage}</p>}
        <div className="flex gap-2 justify-center">
          <button onClick={() => { setEditing(!editing); setEditName(myProfile?.full_name || ''); setEditBio(myProfile?.bio || ''); setEditCountry(myProfile?.country || ''); }} className="zenith-gold px-4 py-2 rounded-xl text-xs font-extrabold">Edit Profile</button>
          <button onClick={handleSignOut} className="bg-rose-600/20 border border-rose-500/30 text-rose-300 px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1"><LogOut className="w-3 h-3" /> Sign Out</button>
        </div>
      </div>

      {editing && (
        <form onSubmit={handleSaveEdit} className="zenith-card rounded-2xl p-4 space-y-2.5">
          <h3 className="text-xs font-extrabold text-amber-400">Edit Your Profile</h3>
          <input placeholder="Full Name" value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs" />
          <input placeholder="Country" value={editCountry} onChange={(e) => setEditCountry(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs" />
          <textarea placeholder="Bio — Tell people your vibe (clean, no explicit content)" value={editBio} onChange={(e) => setEditBio(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs h-20" />
          <button disabled={loading} type="submit" className="w-full zenith-gold py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1">{loading && <Loader2 className="w-3 h-3 animate-spin" />} Save Changes</button>
        </form>
      )}

      <div className="zenith-card rounded-2xl p-4 space-y-1.5">
        <h3 className="text-xs font-extrabold text-amber-400">How To Get Verified ✅</h3>
        <p className="text-[11px] text-slate-400">1. Add a clear profile photo (your face) • 2. Complete your bio • 3. Be active in Social / Live / Games • 4. Founder verifies you manually. Verified members get more trust, more gifts, more matches.</p>
      </div>
    </div>
  );
  }
