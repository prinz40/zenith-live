'use client';
import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Image as ImageIcon, Heart, Users, Plus, Send, Crown, MoreHorizontal, Bookmark, Flag, Trash2, X, Maximize2, Camera, FolderOpen, Video as VideoIcon, Images } from 'lucide-react';
export default function SocialHub({ currentUser, myProfile, requireVip }) {
  const [subTab, setSubTab] = useState('feed');
  const [posts, setPosts] = useState([]);
  const [groups, setGroups] = useState([]);
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [posting, setPosting] = useState(false);
  const [feedMessage, setFeedMessage] = useState('');
  const [likedIds, setLikedIds] = useState(new Set());
  const [savedIds, setSavedIds] = useState(new Set());
  const [openMenuId, setOpenMenuId] = useState(null);
  const [showReportFor, setShowReportFor] = useState(null);
  const [reportReason, setReportReason] = useState('Spam');
  const [fullscreenImg, setFullscreenImg] = useState(null);
  const [groupName, setGroupName] = useState('');
  const [groupCat, setGroupCat] = useState('Global Dating');
  const [groupDesc, setGroupDesc] = useState('');
  const [showGroupForm, setShowGroupForm] = useState(false);
  const [likingId, setLikingId] = useState(null);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const galleryRef = useRef(null); const videoRef2 = useRef(null); const cameraRef = useRef(null);
  useEffect(() => { fetchSocialData(); }, []);
  useEffect(() => { if (currentUser) fetchLikesAndSaves(); }, [currentUser]);
  useEffect(() => {
    const channel = supabase.channel('zenith-likes-live').on('postgres_changes', { event: '*', schema: 'public', table: 'post_likes' }, async (payload) => {
      const postId = payload.new?.post_id || payload.old?.post_id; if (!postId) return;
      const { count } = await supabase.from('post_likes').select('*', { count: 'exact', head: true }).eq('post_id', postId);
      if (count !== null) setPosts(prev => prev.map(p => p.id === postId ? { ...p, likes_count: count } : p));
    }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);
  const handleFilePick = (e) => { const f = e.target.files[0]; if (!f) return; setFile(f); if (previewUrl) URL.revokeObjectURL(previewUrl); setPreviewUrl(URL.createObjectURL(f)); setShowMediaPicker(false); };
  const fetchSocialData = async () => {
    const { data: postData, error: postError } = await supabase.from('posts').select('*').order('created_at', { ascending: false }).limit(50);
    if (postError) console.log('[ZENITH Feed] fetch posts failed:', postError.message);
    if (postData) {
      const { data: allLikes } = await supabase.from('post_likes').select('post_id');
      const counts = {}; (allLikes || []).forEach(l => { counts[l.post_id] = (counts[l.post_id] || 0) + 1; });
      const { data: profs } = await supabase.from('profiles').select('id,avatar_url,last_seen,is_online');
      const profMap = {}; (profs || []).forEach(p => profMap[p.id] = p);
      const synced = postData.map(p => ({ ...p, likes_count: counts[p.id] ?? p.likes_count ?? 0, author_avatar_url: p.author_avatar_url || profMap[p.user_id]?.avatar_url || null, author_online: profMap[p.user_id] ? (profMap[p.user_id].is_online !== false) : true }));
      setPosts(synced);
    }
    const { data: groupData } = await supabase.from('groups').select('*').order('created_at', { ascending: false }).limit(30);
    if (groupData) setGroups(groupData);
  };
  const fetchLikesAndSaves = async () => {
    const { data: likes } = await supabase.from('post_likes').select('post_id').eq('user_id', currentUser.id);
    if (likes) setLikedIds(new Set(likes.map(l => l.post_id)));
    const { data: saved } = await supabase.from('saved_posts').select('post_id').eq('user_id', currentUser.id);
    if (saved) setSavedIds(new Set(saved.map(s => s.post_id)));
  };
  const handleCreatePost = async (e) => {
    e.preventDefault(); setFeedMessage('');
    if (!currentUser) { setFeedMessage('Please Sign Up / Login first to post.'); return; }
    if (!caption.trim() && !file) { setFeedMessage('Write something or add a photo/video first.'); return; }
    setPosting(true);
    try {
      let mediaUrl = null; let mediaType = 'text';
      if (file) {
        if (file.size > 50 * 1024 * 1024) throw new Error('File too large. Max 50MB for photo/video.');
        const ext = file.name.split('.').pop(); const filePath = `${currentUser.id}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from('zenith-media').upload(filePath, file);
        if (upErr) throw new Error('Upload failed: ' + upErr.message);
        const { data: urlData } = supabase.storage.from('zenith-media').getPublicUrl(filePath);
        mediaUrl = urlData.publicUrl; mediaType = file.type.startsWith('video') ? 'video' : 'image';
      }
      const authorName = myProfile?.full_name || currentUser.user_metadata?.full_name || currentUser.email?.split('@')[0] || 'Zenith Member';
      const authorCountry = myProfile?.country || currentUser.user_metadata?.country || 'Global';
      const { error: insertError } = await supabase.from('posts').insert({ user_id: currentUser.id, author_name: authorName, author_country: authorCountry, author_avatar_url: myProfile?.avatar_url || null, is_vip: myProfile?.is_vip || false, caption, media_url: mediaUrl, media_type: mediaType, likes_count: 0 });
      if (insertError) throw new Error('Post could not be saved: ' + insertError.message);
      setCaption(''); setFile(null); setPreviewUrl(null); setFeedMessage('Posted! Your post is live on Global Feed.'); await fetchSocialData();
    } catch (err) { setFeedMessage(err.message); } finally { setPosting(false); }
  };
  const handleCreateGroup = async (e) => {
    e.preventDefault(); setFeedMessage('');
    if (!currentUser) { setFeedMessage('Please login first to create a group.'); return; }
    const { error } = await supabase.from('groups').insert({ creator_id: currentUser.id, name: groupName, category: groupCat, description: groupDesc });
    if (error) { setFeedMessage('Group could not be created: ' + error.message); return; }
    setGroupName(''); setGroupDesc(''); setShowGroupForm(false); setFeedMessage(`Group "${groupName}" launched!`); fetchSocialData();
  };
  const handleLike = async (post) => {
    if (!currentUser) { setFeedMessage('Login to like posts.'); return; }
    if (likingId === post.id) return; setLikingId(post.id);
    const isLiked = likedIds.has(post.id); const oldCount = post.likes_count || 0;
    const newLiked = new Set(likedIds); if (isLiked) newLiked.delete(post.id); else newLiked.add(post.id); setLikedIds(newLiked);
    setPosts(prev => prev.map(p => p.id === post.id ? { ...p, likes_count: Math.max(0, oldCount + (isLiked ? -1 : 1)) } : p));
    try {
      if (isLiked) { const { error } = await supabase.from('post_likes').delete().eq('post_id', post.id).eq('user_id', currentUser.id); if (error) throw error; }
      else { const { error } = await supabase.from('post_likes').insert({ post_id: post.id, user_id: currentUser.id }); if (error) throw error; }
      const { count } = await supabase.from('post_likes').select('*', { count: 'exact', head: true }).eq('post_id', post.id);
      if (count !== null) { setPosts(prev => prev.map(p => p.id === post.id ? { ...p, likes_count: count } : p)); await supabase.from('posts').update({ likes_count: count }).eq('id', post.id); }
    } catch (err) { setLikedIds(likedIds); setPosts(prev => prev.map(p => p.id === post.id ? { ...p, likes_count: oldCount } : p)); setFeedMessage('Like failed: ' + err.message); } finally { setLikingId(null); }
  };
  const handleDeletePost = async (post) => { if (!confirm('Delete this post?')) return; const { error } = await supabase.from('posts').delete().eq('id', post.id); if (error) { setFeedMessage('Delete failed: ' + error.message); return; } setPosts(prev => prev.filter(p => p.id !== post.id)); setOpenMenuId(null); setFeedMessage('Post deleted.'); };
  const handleSavePost = async (post) => {
    if (!currentUser) { setFeedMessage('Login to save posts.'); return; }
    const isSaved = savedIds.has(post.id); const newSaved = new Set(savedIds);
    if (isSaved) { newSaved.delete(post.id); await supabase.from('saved_posts').delete().eq('post_id', post.id).eq('user_id', currentUser.id); setFeedMessage('Removed from saved.'); }
    else { newSaved.add(post.id); const { error } = await supabase.from('saved_posts').insert({ post_id: post.id, user_id: currentUser.id }); if (error) { setFeedMessage('Save failed: ' + error.message); return; } setFeedMessage('Saved! Find it in your Saved Posts.'); }
    setSavedIds(newSaved); setOpenMenuId(null);
  };
  const handleReportPost = async (post) => {
    if (!currentUser) { setFeedMessage('Login to report.'); return; }
    const { error } = await supabase.from('post_reports').insert({ post_id: post.id, reporter_id: currentUser.id, reason: reportReason });
    if (error) { setFeedMessage('Report failed: ' + error.message); return; }
    setShowReportFor(null); setOpenMenuId(null); setFeedMessage('Thanks. We have received your report. Our team will review it.');
  };
    return (
    <div className="space-y-4">
      <div className="flex gap-2 bg-[#10101e] p-1 rounded-2xl border border-amber-500/20">
        <button onClick={() => setSubTab('feed')} className={`flex-1 py-2 rounded-xl text-xs font-extrabold ${subTab === 'feed' ? 'zenith-gold' : 'text-slate-400'}`}>Global Feed</button>
        <button onClick={() => setSubTab('groups')} className={`flex-1 py-2 rounded-xl text-xs font-extrabold ${subTab === 'groups' ? 'zenith-gold' : 'text-slate-400'}`}>Groups & Pages</button>
      </div>
      {feedMessage && <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs p-3 rounded-xl">{feedMessage}</div>}
      {subTab === 'feed' && (<>
        <form onSubmit={handleCreatePost} className="zenith-card rounded-2xl p-3.5 space-y-2.5">
          <textarea rows="2" placeholder="Share a status, dating vibe, or upload photo/video..." value={caption} onChange={(e) => setCaption(e.target.value)} className="w-full bg-[#06060c] border border-slate-800 rounded-xl p-2.5 text-xs focus:outline-none focus:border-amber-500" />
          {previewUrl && (<div className="relative">{file?.type.startsWith('video') ? (<video src={previewUrl} controls className="w-full max-h-96 rounded-xl bg-black object-contain" />) : (<img src={previewUrl} alt="Preview" className="w-full max-h-96 rounded-xl bg-black object-contain" />)}<button type="button" onClick={() => { setFile(null); setPreviewUrl(null); }} className="absolute top-2 right-2 bg-black/70 text-white rounded-full p-1.5"><X className="w-4 h-4" /></button><p className="text-[10px] text-slate-400 mt-1">Preview — this is exactly how it will look</p></div>)}
          <input ref={galleryRef} type="file" accept="image/*" onChange={handleFilePick} className="hidden" />
          <input ref={videoRef2} type="file" accept="video/*" onChange={handleFilePick} className="hidden" />
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" onChange={handleFilePick} className="hidden" />
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => setShowMediaPicker(!showMediaPicker)} className="flex items-center gap-1.5 text-xs text-amber-400 font-bold cursor-pointer bg-[#06060c] px-3 py-2 rounded-xl border border-amber-500/30"><ImageIcon className="w-3.5 h-3.5" /> {file ? 'Change Photo / Video' : 'Photo / Video'} ↓</button>
            <button disabled={posting} type="submit" className="zenith-gold px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1"><Send className="w-3.5 h-3.5" /> {posting ? 'Posting...' : 'Post'}</button>
          </div>
          {showMediaPicker && (
            <div className="bg-[#06060c] border border-amber-500/20 rounded-2xl p-3 space-y-2">
              <p className="text-[11px] font-bold text-slate-300">Choose where to pick from — Direct to Gallery / Folders:</p>
              <div className="grid grid-cols-3 gap-2">
                <button type="button" onClick={() => galleryRef.current?.click()} className="bg-[#121224] border border-slate-700 rounded-xl py-3 flex flex-col items-center gap-1"><Images className="w-5 h-5 text-amber-400" /><span className="text-[10px] font-bold">Gallery</span><span className="text-[9px] text-slate-400">Photos / Folders</span></button>
                <button type="button" onClick={() => videoRef2.current?.click()} className="bg-[#121224] border border-slate-700 rounded-xl py-3 flex flex-col items-center gap-1"><VideoIcon className="w-5 h-5 text-purple-400" /><span className="text-[10px] font-bold">Video</span><span className="text-[9px] text-slate-400">Videos Folder</span></button>
                <button type="button" onClick={() => cameraRef.current?.click()} className="bg-[#121224] border border-slate-700 rounded-xl py-3 flex flex-col items-center gap-1"><Camera className="w-5 h-5 text-emerald-400" /><span className="text-[10px] font-bold">Camera</span><span className="text-[9px] text-slate-400">Take Now</span></button>
              </div>
              <button type="button" onClick={() => setShowMediaPicker(false)} className="w-full text-[10px] text-slate-400">Close Picker</button>
            </div>
          )}
          {!currentUser && <p className="text-[11px] text-slate-400">You must be logged in to post. Your post will appear instantly after login.</p>}
        </form>
        <div className="space-y-3">
          {posts.length === 0 && <p className="text-center text-xs text-slate-400 py-6">No posts yet—be the first to post on Zenith Live!</p>}
          {posts.map((p) => (
            <div key={p.id} className="zenith-card rounded-2xl p-3.5 space-y-2.5 relative">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="relative shrink-0">{p.author_avatar_url ? <img src={p.author_avatar_url} alt={p.author_name} className="w-9 h-9 rounded-full object-cover border border-amber-500/40" /> : <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center font-black text-amber-400 text-xs">{(p.author_name || 'Z')[0]}</div>}<span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#10101e] bg-emerald-400" /></div>
                  <div><p className="font-bold text-xs flex items-center gap-1">{p.author_name} {p.is_vip && <Crown className="w-3.5 h-3.5 text-amber-400" />} <span className="text-[9px] text-emerald-400 font-bold">● Online</span></p><p className="text-[10px] text-slate-400">{p.author_country} • {new Date(p.created_at).toLocaleDateString()}</p></div>
                </div>
                <div className="relative"><button onClick={() => setOpenMenuId(openMenuId === p.id ? null : p.id)} className="p-1.5 rounded-full hover:bg-white/10"><MoreHorizontal className="w-4 h-4 text-slate-300" /></button>
                  {openMenuId === p.id && (<div className="absolute right-0 top-8 z-20 w-44 bg-[#1a1a2e] border border-slate-700 rounded-xl shadow-xl overflow-hidden">{p.user_id === currentUser?.id ? (<button onClick={() => handleDeletePost(p)} className="w-full text-left px-3 py-2.5 text-xs flex items-center gap-2 hover:bg-white/5 text-red-400"><Trash2 className="w-3.5 h-3.5" /> Delete Post</button>) : (<><button onClick={() => handleSavePost(p)} className="w-full text-left px-3 py-2.5 text-xs flex items-center gap-2 hover:bg-white/5"><Bookmark className="w-3.5 h-3.5 text-amber-400" /> {savedIds.has(p.id) ? 'Unsave Post' : 'Save Post'}</button><button onClick={() => { setShowReportFor(p.id); setOpenMenuId(null); }} className="w-full text-left px-3 py-2.5 text-xs flex items-center gap-2 hover:bg-white/5"><Flag className="w-3.5 h-3.5 text-red-400" /> Report Post</button><button onClick={() => { setPosts(prev => prev.filter(x => x.id !== p.id)); setOpenMenuId(null); }} className="w-full text-left px-3 py-2.5 text-xs flex items-center gap-2 hover:bg-white/5"><X className="w-3.5 h-3.5" /> Hide Post</button></>)}<button onClick={() => setOpenMenuId(null)} className="w-full text-left px-3 py-2.5 text-xs text-slate-400 border-t border-slate-700">Cancel</button></div>)}
                </div></div>
              {showReportFor === p.id && (<div className="bg-[#06060c] border border-red-500/30 rounded-xl p-3 space-y-2"><p className="text-xs font-bold">Why are you reporting this post?</p><select value={reportReason} onChange={(e) => setReportReason(e.target.value)} className="w-full bg-[#10101e] border border-slate-700 rounded-lg px-2 py-2 text-xs"><option>Spam</option><option>Nudity / Explicit</option><option>Harassment / Bullying</option><option>Fake / Scam</option><option>Underage</option><option>Other</option></select><div className="flex gap-2"><button onClick={() => handleReportPost(p)} className="flex-1 bg-red-500 py-2 rounded-lg text-xs font-bold">Submit Report</button><button onClick={() => setShowReportFor(null)} className="flex-1 bg-slate-700 py-2 rounded-lg text-xs">Cancel</button></div></div>)}
              {p.caption && <p className="text-xs text-slate-200 whitespace-pre-wrap">{p.caption}</p>}
              {p.media_url && p.media_type === 'image' && (<div className="relative group cursor-pointer" onClick={() => setFullscreenImg(p.media_url)}><img src={p.media_url} alt="Post" className="w-full max-h-[500px] object-contain rounded-xl bg-black" /><div className="absolute top-2 right-2 bg-black/60 p-1.5 rounded-full opacity-0 group-hover:opacity-100"><Maximize2 className="w-3.5 h-3.5 text-white" /></div><p className="text-[10px] text-slate-500 text-center mt-1">Tap photo to view full</p></div>)}
              {p.media_url && p.media_type === 'video' && <video src={p.media_url} controls className="w-full max-h-[500px] rounded-xl bg-black" />}
              <div className="flex items-center gap-4 pt-1">
                <button onClick={() => handleLike(p)} className={`flex items-center gap-1 text-xs font-bold ${likedIds.has(p.id) ? 'text-rose-500' : 'text-rose-400'}`}><Heart className={`w-4 h-4 ${likedIds.has(p.id) ? 'fill-rose-500' : ''}`} /> {p.likes_count || 0} {p.likes_count === 1 ? 'Like' : 'Likes'}</button>
                {savedIds.has(p.id) && <span className="text-[10px] text-amber-400 flex items-center gap-1"><Bookmark className="w-3 h-3 fill-amber-400" /> Saved</span>}
                {likingId === p.id && <span className="text-[10px] text-slate-400">Saving...</span>}
              </div>
            </div>
          ))}
        </div>
        {fullscreenImg && (<div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4" onClick={() => setFullscreenImg(null)}><button className="absolute top-4 right-4 bg-white/10 p-2 rounded-full"><X className="w-5 h-5 text-white" /></button><img src={fullscreenImg} alt="Full" className="max-w-full max-h-full object-contain rounded-xl" onClick={(e) => e.stopPropagation()} /><p className="absolute bottom-4 text-xs text-slate-400">Tap outside to close</p></div>)}
      </>)}
      {subTab === 'groups' && (
        <div className="space-y-3">
          <button onClick={() => requireVip(() => setShowGroupForm(!showGroupForm))} className="w-full zenith-royal py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1"><Plus className="w-4 h-4" /> Create New Group or Page (VIP)</button>
          {showGroupForm && (<form onSubmit={handleCreateGroup} className="zenith-card rounded-2xl p-3.5 space-y-2.5"><input required placeholder="Group / Page Name" value={groupName} onChange={(e) => setGroupName(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs" /><select value={groupCat} onChange={(e) => setGroupCat(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs"><option>Global Dating</option><option>Live Party & Games</option><option>VIP Creators Page</option><option>VIP Late-Night Lounge (18+, Clean, Moderated)</option></select><input required placeholder="Short Description" value={groupDesc} onChange={(e) => setGroupDesc(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs" /><button type="submit" className="w-full zenith-gold py-2 rounded-xl text-xs font-extrabold">Launch Group / Page</button><p className="text-[10px] text-slate-400 text-center">Clean, moderated community. No explicit content allowed.</p></form>)}
          {groups.map((g) => (<div key={g.id} className="zenith-card rounded-2xl p-3.5 flex items-center justify-between"><div><span className="text-[10px] text-amber-400 font-bold">{g.category}</span><h4 className="font-bold text-sm">{g.name}</h4><p className="text-xs text-slate-400">{g.description}</p></div><button onClick={() => requireVip(() => setFeedMessage(`Joined ${g.name}! Welcome to the group.`))} className="zenith-gold px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1"><Users className="w-3.5 h-3.5" /> Join</button></div>))}
        </div>
      )}
    </div>
  );
        }
