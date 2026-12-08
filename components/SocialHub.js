'use client';
import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Image as ImageIcon, Heart, Users, Plus, Send, Crown, MoreHorizontal, Bookmark, Flag, Trash2, X, Maximize2, Camera, FolderOpen, Video as VideoIcon, Images, Music, SlidersHorizontal, Type, Phone, Video, MessageCircle, Eye, Sparkles, Search, Play, Pause } from 'lucide-react';

const FILTERS = [
  { id: 'none', name: 'Original', css: 'none' },
  { id: 'gold', name: 'Zenith Gold', css: 'sepia(0.4) saturate(1.6) contrast(1.1) brightness(1.05)' },
  { id: 'royal', name: 'Royal Blue', css: 'hue-rotate(200deg) saturate(1.3) contrast(1.1)' },
  { id: 'vintage', name: 'Vintage', css: 'sepia(0.6) contrast(0.95) brightness(0.95)' },
  { id: 'bright', name: 'Bright', css: 'brightness(1.3) saturate(1.2) contrast(1.05)' },
  { id: 'bw', name: 'Black & White', css: 'grayscale(1) contrast(1.1)' },
];

const MUSIC_GENRES = ['All','Gospel','Hip-Hop','Afrobeats','Amapiano','Blues','R&B','Pop','Jazz'];
const TEXT_COLORS = ['#FFFFFF','#F5C518','#FF3B30','#3B82F6','#22C55E','#000000','#FF69B4'];
const EMOJIS = ['😀','😂','❤️','🔥','😮','😢','😡','👍','🎉','😍'];

export default function SocialHub({ currentUser, myProfile, requireVip, onOpenProfile, onStartCall, onOpenChat }) {
  const [subTab, setSubTab] = useState('feed');
  const [posts, setPosts] = useState([]);
  const [commentsMap, setCommentsMap] = useState({});
  const [showCommentsFor, setShowCommentsFor] = useState(null);
  const [commentText, setCommentText] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [followingIds, setFollowingIds] = useState([]);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingPostId, setEditingPostId] = useState(null);
  const [editingPostText, setEditingPostText] = useState("");
  const [musicGenre, setMusicGenre] = useState('All');
  const [textColor, setTextColor] = useState('#FFFFFF');
  const [textBold, setTextBold] = useState(true);
  const [textSize, setTextSize] = useState('text-2xl');
  const [textPosition, setTextPosition] = useState('center');
  const [showEmojiFor, setShowEmojiFor] = useState(null);

  async function loadComments(postId){
    const { data } = await supabase.from('post_comments').select('*').eq('post_id', postId).order('created_at', {ascending:true});
    setCommentsMap(m => ({...m, [postId]: data || []}));
  }
  async function sendComment(postId){
    if(!commentText.trim()) return;
    if(!currentUser){ alert('Login to comment'); return; }
    if(editingCommentId){
      await supabase.from('post_comments').update({content: commentText, is_edited: true}).eq('id', editingCommentId);
      setEditingCommentId(null); setCommentText(""); loadComments(postId); return;
    }
    const { data } = await supabase.from('post_comments').insert({
      post_id: postId, user_id: currentUser.id,
      user_name: myProfile?.full_name || currentUser.user_metadata?.full_name || 'Member',
      user_avatar: myProfile?.avatar_url || '',
      content: commentText, parent_id: replyTo?.id || null
    }).select().single();
    if(data){ setCommentsMap(m => ({...m, [postId]: [...(m[postId]||[]), data]})); }
    setCommentText(""); setReplyTo(null);
  }
  async function deleteComment(postId, commentId){
    if(!confirm('Delete this comment?')) return;
    await supabase.from('post_comments').delete().eq('id', commentId);
    setCommentsMap(m => ({...m, [postId]: (m[postId]||[]).filter(c=>c.id!==commentId)}));
  }
  async function toggleFollow(targetId){
    if(!currentUser){ alert('Login to follow'); return; }
    if(currentUser.id===targetId) return;
    const isFollowing = followingIds.includes(targetId);
    if(isFollowing){
      await supabase.from('follows').delete().eq('follower_id', currentUser.id).eq('following_id', targetId);
      setFollowingIds(f => f.filter(id=>id!==targetId));
    } else {
      await supabase.from('follows').insert({follower_id: currentUser.id, following_id: targetId});
      setFollowingIds(f => [...f, targetId]);
    }
  }
  async function loadFollowing(){
    if(!currentUser) return;
    const { data } = await supabase.from('follows').select('following_id').eq('follower_id', currentUser.id);
    setFollowingIds((data||[]).map(r=>r.following_id));
  }
  async function saveEditedPost(post){
    const { meta } = parsePostMeta(post.caption);
    const finalCaption = `ZENITH_META:${JSON.stringify(meta)}|CAPTION:${editingPostText}`;
    await supabase.from('posts').update({caption: finalCaption, is_edited: true}).eq('id', post.id);
    setPosts(prev => prev.map(x => x.id===post.id ? {...x, caption: finalCaption} : x));
    setEditingPostId(null); setEditingPostText("");
  }
  async function toggleHidePost(post){
    const newHidden = !post.is_hidden;
    await supabase.from('posts').update({is_hidden: newHidden}).eq('id', post.id);
    setPosts(prev => prev.map(x => x.id===post.id ? {...x, is_hidden: newHidden} : x));
      }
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
  const [viewingProfile, setViewingProfile] = useState(null);
  const [profilePosts, setProfilePosts] = useState([]);
  const [showAvatarZoom, setShowAvatarZoom] = useState(false);
  const [showEditTools, setShowEditTools] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('none');
  const [brightness, setBrightness] = useState(100);
  const [overlayText, setOverlayText] = useState('');
  const [showMusicPicker, setShowMusicPicker] = useState(false);
  const [musicQuery, setMusicQuery] = useState('');
  const [musicResults, setMusicResults] = useState([]);
  const [searchingMusic, setSearchingMusic] = useState(false);
  const [selectedMusic, setSelectedMusic] = useState(null);
  const [playingPreviewId, setPlayingPreviewId] = useState(null);
  const audioRef = useRef(null);
  const searchRealMusic = async () => {
    if (!musicQuery.trim()) return;
    setSearchingMusic(true);
    try {
      const genreTerm = musicGenre !== 'All' ? ` ${musicGenre}` : '';
      const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(musicQuery + genreTerm)}&media=music&limit=15`);
      const data = await res.json();
      setMusicResults((data.results || []).map(t => ({ id: t.trackId, trackName: t.trackName, artistName: t.artistName, artwork: t.artworkUrl100?.replace('100x100', '200x200'), previewUrl: t.previewUrl, collectionName: t.collectionName, genre: t.primaryGenreName })));
    } catch (e) { setFeedMessage('Music search failed. Check internet and try again.'); }
    finally { setSearchingMusic(false); }
  };
  const playPreview = (track) => {
    if (playingPreviewId === track.id) { audioRef.current?.pause(); setPlayingPreviewId(null); return; }
    if (audioRef.current) { audioRef.current.src = track.previewUrl; audioRef.current.play(); setPlayingPreviewId(track.id); }
  };
  useEffect(() => { fetchSocialData(); }, []);
  useEffect(() => { if (currentUser){ fetchLikesAndSaves(); loadFollowing(); } }, [currentUser]);
  useEffect(() => {
    const channel = supabase.channel('zenith-likes-live').on('postgres_changes', { event: '*', schema: 'public', table: 'post_likes' }, async (payload) => {
      const postId = payload.new?.post_id || payload.old?.post_id; if (!postId) return;
      const { count } = await supabase.from('post_likes').select('*', { count: 'exact', head: true }).eq('post_id', postId);
      if (count !== null) setPosts(prev => prev.map(p => p.id === postId ? { ...p, likes_count: count } : p));
    }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);
  const getFilterCss = (id) => (FILTERS.find(f => f.id === id)?.css || 'none');
  const parsePostMeta = (cap) => {
    try { if (cap && cap.startsWith('ZENITH_META:')) { const end = cap.indexOf('|CAPTION:'); return { meta: JSON.parse(cap.slice(12, end)), text: cap.slice(end + 9) }; } } catch(e) {}
    return { meta: {}, text: cap || '' };
  };
  const getTextPositionClass = (pos) => pos==='top' ? 'items-start pt-4' : pos==='bottom' ? 'items-end pb-4' : 'items-center';
  const openUserProfile = async (post) => {
    const user = { id: post.user_id, name: post.author_name, country: post.author_country, avatar_url: post.author_avatar_url, is_vip: post.is_vip, is_online: post.author_online };
    if (onOpenProfile) { onOpenProfile(user); return; }
    setViewingProfile(user);
    const { data } = await supabase.from('posts').select('*').eq('user_id', post.user_id).order('created_at', { ascending: false }).limit(30);
    setProfilePosts(data || []);
  };
  const handleFilePick = (e) => { const f = e.target.files[0]; if (!f) return; setFile(f); if (previewUrl) URL.revokeObjectURL(previewUrl); setPreviewUrl(URL.createObjectURL(f)); setShowMediaPicker(false); setShowEditTools(true); };
  const fetchSocialData = async () => {
    const { data: postData } = await supabase.from('posts').select('*').order('created_at', { ascending: false }).limit(50);
    if (postData) {
      const { data: allLikes } = await supabase.from('post_likes').select('post_id');
      const counts = {}; (allLikes || []).forEach(l => { counts[l.post_id] = (counts[l.post_id] || 0) + 1; });
      const { data: profs } = await supabase.from('profiles').select('id,avatar_url,last_seen,is_online');
      const profMap = {}; (profs || []).forEach(p => profMap[p.id] = p);
      const synced = postData.map(p => ({ ...p, likes_count: counts[p.id] ?? p.likes_count ?? 0, author_avatar_url: p.author_avatar_url || profMap[p.user_id]?.avatar_url || null, author_online: profMap[p.user_id] ? (profMap[p.user_id].is_online !== false) : true }));
      setPosts(synced.filter(p => !p.is_hidden || p.user_id === currentUser?.id));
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
      const meta = { filter: selectedFilter, brightness, overlayText, textColor, textBold, textSize, textPosition, music: selectedMusic };
      const finalCaption = `ZENITH_META:${JSON.stringify(meta)}|CAPTION:${caption}`;
      const { error: insertError } = await supabase.from('posts').insert({ user_id: currentUser.id, author_name: authorName, author_country: authorCountry, author_avatar_url: myProfile?.avatar_url || null, is_vip: myProfile?.is_vip || false, caption: finalCaption, media_url: mediaUrl, media_type: mediaType, likes_count: 0 });
      if (insertError) throw new Error('Post could not be saved: ' + insertError.message);
      setCaption(''); setFile(null); setPreviewUrl(null); setOverlayText(''); setSelectedFilter('none'); setBrightness(100); setSelectedMusic(null); setMusicResults([]); setMusicQuery(''); setShowEditTools(false); setFeedMessage('Posted! Your post is live with REAL music 🎵'); await fetchSocialData();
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
          <textarea rows="2" placeholder="Share a status, dating vibe, or upload photo/video... Add REAL music 🎵" value={caption} onChange={(e) => setCaption(e.target.value)} className="w-full bg-[#06060c] border border-slate-800 rounded-xl p-2.5 text-xs focus:outline-none focus:border-amber-500" />
          {showEmojiFor==='post' && <div className="flex gap-1 flex-wrap bg-[#121224] rounded-xl p-2">{EMOJIS.map(em=>(<button key={em} type="button" onClick={()=>setCaption(c=>c+em)} className="text-xl">{em}</button>))}</div>}
          <button type="button" onClick={()=>setShowEmojiFor(showEmojiFor==='post'?null:'post')} className="text-xs bg-[#121224] border border-slate-700 px-3 py-1.5 rounded-full">😀 Add Emoji</button>
          {selectedMusic && <div className="flex items-center gap-2 bg-purple-600/20 border border-purple-500/30 rounded-xl p-2"><img src={selectedMusic.artwork} className="w-10 h-10 rounded-lg" /><div className="flex-1"><p className="text-xs font-bold">{selectedMusic.trackName}</p><p className="text-[10px] text-slate-400">{selectedMusic.artistName}</p></div><button type="button" onClick={() => setSelectedMusic(null)} className="text-xs bg-red-500 px-2 py-1 rounded-lg font-bold">Remove</button></div>}
          {previewUrl && (<div className="relative">
            {file?.type.startsWith('video') ? (<video src={previewUrl} controls className="w-full max-h-96 rounded-xl bg-black object-contain" style={{ filter: `${getFilterCss(selectedFilter)} brightness(${brightness}%)` }} />) : (<img src={previewUrl} alt="Preview" className="w-full max-h-96 rounded-xl bg-black object-contain" style={{ filter: `${getFilterCss(selectedFilter)} brightness(${brightness}%)` }} />)}
            {overlayText && <div className={`absolute inset-0 flex justify-center pointer-events-none ${getTextPositionClass(textPosition)}`}><span className={`${textSize} text-center px-4 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]`} style={{ color: textColor, fontWeight: textBold ? 900 : 400 }}>{overlayText}</span></div>}
            <button type="button" onClick={() => { setFile(null); setPreviewUrl(null); setShowEditTools(false); }} className="absolute top-2 right-2 bg-black/70 text-white rounded-full p-1.5"><X className="w-4 h-4" /></button>
          </div>)}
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
      const meta = { filter: selectedFilter, brightness, overlayText, textColor, textBold, textSize, textPosition, music: selectedMusic };
      const finalCaption = `ZENITH_META:${JSON.stringify(meta)}|CAPTION:${caption}`;
      const { error: insertError } = await supabase.from('posts').insert({ user_id: currentUser.id, author_name: authorName, author_country: authorCountry, author_avatar_url: myProfile?.avatar_url || null, is_vip: myProfile?.is_vip || false, caption: finalCaption, media_url: mediaUrl, media_type: mediaType, likes_count: 0 });
      if (insertError) throw new Error('Post could not be saved: ' + insertError.message);
            setCaption(''); setFile(null); setPreviewUrl(null); setOverlayText('');
      setSelectedFilter('none'); setBrightness(100); setSelectedMusic(null);
      setMusicResults([]); setMusicQuery(''); setShowEditTools(false);
      setFeedMessage('Posted! Your post is live');
      await fetchSocialData();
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
          <textarea rows="2" placeholder="Share a status, dating vibe, or upload photo/video... Add REAL music 🎵" value={caption} onChange={(e) => setCaption(e.target.value)} className="w-full bg-[#06060c] border border-slate-800 rounded-xl p-2.5 text-xs focus:outline-none focus:border-amber-500" />
          {showEmojiFor==='post' && <div className="flex gap-1 flex-wrap bg-[#121224] rounded-xl p-2">{EMOJIS.map(em=>(<button key={em} type="button" onClick={()=>setCaption(c=>c+em)} className="text-xl">{em}</button>))}</div>}
          <button type="button" onClick={()=>setShowEmojiFor(showEmojiFor==='post'?null:'post')} className="text-xs bg-[#121224] border border-slate-700 px-3 py-1.5 rounded-full">😀 Add Emoji</button>
          {selectedMusic && <div className="flex items-center gap-2 bg-purple-600/20 border border-purple-500/30 rounded-xl p-2"><img src={selectedMusic.artwork} className="w-10 h-10 rounded-lg" /><div className="flex-1"><p className="text-xs font-bold">{selectedMusic.trackName}</p><p className="text-[10px] text-slate-400">{selectedMusic.artistName}</p></div><button type="button" onClick={() => setSelectedMusic(null)} className="text-xs bg-red-500 px-2 py-1 rounded-lg font-bold">Remove</button></div>}
          {previewUrl && (<div className="relative">
            {file?.type.startsWith('video') ? (<video src={previewUrl} controls className="w-full max-h-96 rounded-xl bg-black object-contain" style={{ filter: `${getFilterCss(selectedFilter)} brightness(${brightness}%)` }} />) : (<img src={previewUrl} alt="Preview" className="w-full max-h-96 rounded-xl bg-black object-contain" style={{ filter: `${getFilterCss(selectedFilter)} brightness(${brightness}%)` }} />)}
            {overlayText && <div className={`absolute inset-0 flex justify-center pointer-events-none ${getTextPositionClass(textPosition)}`}><span className={`${textSize} text-center px-4 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]`} style={{ color: textColor, fontWeight: textBold ? 900 : 400 }}>{overlayText}</span></div>}
            <button type="button" onClick={() => { setFile(null); setPreviewUrl(null); setShowEditTools(false); }} className="absolute top-2 right-2 bg-black/70 text-white rounded-full p-1.5"><X className="w-4 h-4" /></button>
          </div>)}
                    {showEditTools && (<div className="bg-[#06060c] border border-amber-500/30 rounded-2xl p-3 space-y-3">
            <p className="text-xs font-black text-amber-400">ZENITH CREATOR STUDIO — Edit, Filter, REAL Music</p>
            <div className="flex gap-1.5 overflow-x-auto pb-1">{FILTERS.map(f => (<button key={f.id} type="button" onClick={() => setSelectedFilter(f.id)} className={`shrink-0 px-3 py-1.5 rounded-full text-[10px] font-bold border ${selectedFilter===f.id ? 'bg-amber-400 text-black border-amber-400' : 'border-slate-700 text-slate-300'}`}>{f.name}</button>))}</div>
            <div><label className="text-[10px] text-slate-400 font-bold">Brightness: {brightness}%</label><input type="range" min="50" max="150" value={brightness} onChange={(e)=>setBrightness(Number(e.target.value))} className="w-full accent-amber-400" /></div>
            <div className="space-y-2 bg-[#121224] border border-slate-700 rounded-xl p-2">
              <p className="text-[10px] font-bold text-amber-300">TEXT STUDIO — Color • Bold • Size • Position</p>
              <div className="flex gap-2"><div className="flex-1 flex items-center gap-1 bg-[#06060c] border border-slate-700 rounded-xl px-2"><Type className="w-3.5 h-3.5 text-amber-400" /><input value={overlayText} onChange={(e)=>setOverlayText(e.target.value)} placeholder="Text on photo..." className="w-full bg-transparent py-2 text-xs outline-none" /></div><button type="button" onClick={()=>setShowMusicPicker(!showMusicPicker)} className="bg-purple-600 px-3 rounded-xl text-xs font-bold">Music</button></div>
              <div className="flex items-center gap-1.5 flex-wrap"><span className="text-[10px] text-slate-400">Color:</span>{TEXT_COLORS.map(c=>(<button key={c} type="button" onClick={()=>setTextColor(c)} className={`w-6 h-6 rounded-full border-2 ${textColor===c?'border-amber-400':'border-white/20'}`} style={{background:c}} />))}<button type="button" onClick={()=>setTextBold(!textBold)} className={`px-2 py-1 rounded text-[10px] font-black ${textBold?'bg-amber-400 text-black':'bg-slate-700'}`}>B Bold</button></div>
              <div className="flex gap-1.5"><button type="button" onClick={()=>setTextSize('text-base')} className={`px-2 py-1 rounded text-[10px] ${textSize==='text-base'?'bg-amber-400 text-black':'bg-slate-700'}`}>Small</button><button type="button" onClick={()=>setTextSize('text-2xl')} className={`px-2 py-1 rounded text-[10px] ${textSize==='text-2xl'?'bg-amber-400 text-black':'bg-slate-700'}`}>Medium</button><button type="button" onClick={()=>setTextSize('text-4xl')} className={`px-2 py-1 rounded text-[10px] ${textSize==='text-4xl'?'bg-amber-400 text-black':'bg-slate-700'}`}>Big</button><button type="button" onClick={()=>setTextPosition('top')} className={`px-2 py-1 rounded text-[10px] ${textPosition==='top'?'bg-amber-400 text-black':'bg-slate-700'}`}>Top</button><button type="button" onClick={()=>setTextPosition('center')} className={`px-2 py-1 rounded text-[10px] ${textPosition==='center'?'bg-amber-400 text-black':'bg-slate-700'}`}>Middle</button><button type="button" onClick={()=>setTextPosition('bottom')} className={`px-2 py-1 rounded text-[10px] ${textPosition==='bottom'?'bg-amber-400 text-black':'bg-slate-700'}`}>Bottom</button></div>
            </div>
            {showMusicPicker && (<div className="space-y-2 bg-[#121224] border border-purple-500/30 rounded-xl p-3">
              <p className="text-[11px] font-bold text-purple-300">Search REAL Music — By Title, Artist OR Genre</p>
              <div className="flex gap-1 overflow-x-auto pb-1">{MUSIC_GENRES.map(g=>(<button key={g} type="button" onClick={()=>setMusicGenre(g)} className={`shrink-0 px-3 py-1 rounded-full text-[10px] font-bold ${musicGenre===g?'bg-purple-600':'bg-slate-700'}`}>{g}</button>))}</div>
              <div className="flex gap-2"><input value={musicQuery} onChange={(e)=>setMusicQuery(e.target.value)} onKeyDown={(e)=>{ if(e.key==='Enter'){ e.preventDefault(); searchRealMusic(); } }} placeholder="Search artist or song... e.g. Burna Boy" className="flex-1 bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs" /><button type="button" onClick={searchRealMusic} disabled={searchingMusic} className="bg-purple-600 px-3 rounded-xl text-xs font-bold">{searchingMusic ? '...' : 'Search'}</button></div>
              <div className="space-y-1.5 max-h-72 overflow-y-auto">{musicResults.map(t => (<div key={t.id} className={`flex items-center gap-2 p-2 rounded-xl ${selectedMusic?.id===t.id ? 'bg-purple-600' : 'bg-[#06060c]'}`}><img src={t.artwork} className="w-10 h-10 rounded-lg" /><div className="flex-1 min-w-0"><p className="text-xs font-bold truncate">{t.trackName}</p><p className="text-[10px] text-slate-400 truncate">{t.artistName} • {t.genre||''}</p></div><button type="button" onClick={()=>playPreview(t)} className="bg-white/20 p-2 rounded-full">{playingPreviewId===t.id ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}</button><button type="button" onClick={()=>{ setSelectedMusic(t); setShowMusicPicker(false); if(audioRef.current) audioRef.current.pause(); setPlayingPreviewId(null); }} className="bg-amber-400 text-black px-2 py-1.5 rounded-lg text-[10px] font-black">Use Song</button></div>))}</div>
              {musicResults.length===0 && !searchingMusic && <p className="text-[10px] text-slate-500">Try: Asake, Burna Boy, Gospel — or tap a Genre above + Search</p>}
              <audio ref={audioRef} controls className="w-full h-8" />
            </div>)}
          </div>)}
          <input ref={galleryRef} type="file" accept="image/*" onChange={handleFilePick} className="hidden" />
          <input ref={videoRef2} type="file" accept="video/*" onChange={handleFilePick} className="hidden" />
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" onChange={handleFilePick} className="hidden" />
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => setShowMediaPicker(!showMediaPicker)} className="flex items-center gap-1.5 text-xs text-amber-400 font-bold bg-[#06060c] px-3 py-2 rounded-xl border border-amber-500/30"><ImageIcon className="w-3.5 h-3.5" /> {file ? 'Change Photo / Video' : 'Photo / Video'}</button>
            <button type="button" onClick={()=>setShowEditTools(!showEditTools)} className="flex items-center gap-1 text-xs font-bold bg-[#121224] border border-slate-700 px-3 py-2 rounded-xl"><SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" /> Edit</button>
            <button disabled={posting} type="submit" className="zenith-gold px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1"><Send className="w-3.5 h-3.5" /> {posting ? 'Posting...' : 'Post'}</button>
          </div>
          {showMediaPicker && (
            <div className="bg-[#06060c] border border-amber-500/20 rounded-2xl p-3 space-y-2">
              <p className="text-[11px] font-bold text-slate-300">Choose where to pick from:</p>
              <div className="grid grid-cols-3 gap-2">
                <button type="button" onClick={() => galleryRef.current?.click()} className="bg-[#121224] border border-slate-700 rounded-xl py-3 flex flex-col items-center gap-1"><Images className="w-5 h-5 text-amber-400" /><span className="text-[10px] font-bold">Gallery</span></button>
                <button type="button" onClick={() => videoRef2.current?.click()} className="bg-[#121224] border border-slate-700 rounded-xl py-3 flex flex-col items-center gap-1"><VideoIcon className="w-5 h-5 text-purple-400" /><span className="text-[10px] font-bold">Video</span></button>
                <button type="button" onClick={() => cameraRef.current?.click()} className="bg-[#121224] border border-slate-700 rounded-xl py-3 flex flex-col items-center gap-1"><Camera className="w-5 h-5 text-emerald-400" /><span className="text-[10px] font-bold">Camera</span></button>
              </div>
              <button type="button" onClick={() => setShowMediaPicker(false)} className="w-full text-[10px] text-slate-400">Close Picker</button>
            </div>
          )}
          {!currentUser && <p className="text-[11px] text-slate-400">You must be logged in to post. Your post will appear instantly after login.</p>}
        </form>
                <div className="space-y-3">
          {posts.length === 0 && <p className="text-center text-xs text-slate-400 py-6">No posts yet—be the first to post on Zenith Live!</p>}
          {posts.map((p) => { const { meta, text } = parsePostMeta(p.caption); const song = meta.music; return (
            <div key={p.id} className="zenith-card rounded-2xl p-3.5 space-y-2.5 relative">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button onClick={() => openUserProfile(p)} className="relative shrink-0"><span className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center font-black text-amber-400 text-xs border-2 border-amber-400">{(p.author_name || 'Z')[0]}</span></button>
                  <div><button onClick={() => openUserProfile(p)} className="font-bold text-xs flex items-center gap-1">{p.author_name} {p.is_vip && <Crown className="w-3.5 h-3.5 text-amber-400" />} <span className="text-[9px] text-emerald-400 font-bold">● Online</span></button><p className="text-[10px] text-slate-400">{p.author_country} • {new Date(p.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}{p.is_edited ? ' • Edited' : ''}{p.is_hidden ? ' • Hidden (only you)' : ''}</p></div>
                </div>
                <div className="relative"><button onClick={() => setOpenMenuId(openMenuId === p.id ? null : p.id)} className="p-1.5 rounded-full hover:bg-white/10"><MoreHorizontal className="w-4 h-4 text-slate-300" /></button>
                  {openMenuId === p.id && (<div className="absolute right-0 top-8 z-20 w-44 bg-[#1a1a2e] border border-slate-700 rounded-xl shadow-xl overflow-hidden">{p.user_id === currentUser?.id ? (<><button onClick={() => { setEditingPostId(p.id); setEditingPostText(text); setOpenMenuId(null); }} className="w-full text-left px-3 py-2.5 text-xs">Edit Post</button><button onClick={() => { toggleHidePost(p); setOpenMenuId(null); }} className="w-full text-left px-3 py-2.5 text-xs">{p.is_hidden ? 'Unhide Post' : 'Hide Post'}</button><button onClick={() => handleDeletePost(p)} className="w-full text-left px-3 py-2.5 text-xs text-red-400">Delete Post</button></>) : (<><button onClick={() => handleSavePost(p)} className="w-full text-left px-3 py-2.5 text-xs">{savedIds.has(p.id) ? 'Unsave Post' : 'Save Post'}</button><button onClick={() => { toggleFollow(p.user_id); setOpenMenuId(null); }} className="w-full text-left px-3 py-2.5 text-xs">{followingIds.includes(p.user_id) ? 'Unfollow' : 'Follow'}</button><button onClick={() => { setShowReportFor(p.id); setOpenMenuId(null); }} className="w-full text-left px-3 py-2.5 text-xs">Report Post</button></>)}<button onClick={() => setOpenMenuId(null)} className="w-full text-left px-3 py-2.5 text-xs text-slate-400 border-t border-slate-700">Cancel</button></div>)}
                </div></div>
              {editingPostId===p.id && (<div className="bg-[#06060c] border border-amber-500/30 rounded-xl p-2 space-y-2"><textarea value={editingPostText} onChange={e=>setEditingPostText(e.target.value)} className="w-full bg-[#10101e] rounded-lg p-2 text-xs" rows="3" /><div className="flex gap-2"><button onClick={()=>saveEditedPost(p)} className="flex-1 bg-amber-400 text-black py-2 rounded-lg text-xs font-bold">Save Edit</button><button onClick={()=>setEditingPostId(null)} className="flex-1 bg-slate-700 py-2 rounded-lg text-xs">Cancel</button></div></div>)}
              {showReportFor === p.id && (<div className="bg-[#06060c] border border-red-500/30 rounded-xl p-3 space-y-2"><p className="text-xs font-bold">Why are you reporting this post?</p><select value={reportReason} onChange={(e) => setReportReason(e.target.value)} className="w-full bg-[#10101e] border border-slate-700 rounded-lg px-2 py-2 text-xs"><option>Spam</option><option>Nudity / Explicit</option><option>Harassment / Bullying</option><option>Fake / Scam</option><option>Underage</option><option>Other</option></select><div className="flex gap-2"><button onClick={() => handleReportPost(p)} className="flex-1 bg-red-500 py-2 rounded-lg text-xs font-bold">Submit Report</button><button onClick={() => setShowReportFor(null)} className="flex-1 bg-slate-700 py-2 rounded-lg text-xs">Cancel</button></div></div>)}
              {text && <p className="text-xs text-slate-200 whitespace-pre-wrap">{text}</p>}
              {song && song.previewUrl && <div className="flex items-center gap-2 bg-purple-600/20 border border-purple-500/30 rounded-xl p-2"><img src={song.artwork} className="w-10 h-10 rounded-lg" /><div className="flex-1 min-w-0"><p className="text-xs font-bold truncate">{song.trackName}</p><p className="text-[10px] text-slate-400 truncate">{song.artistName}</p></div><audio src={song.previewUrl} controls className="h-8 w-32" /></div>}
              {p.media_url && p.media_type === 'image' && (<div className="relative cursor-pointer" onClick={() => setFullscreenImg(p.media_url)}><img src={p.media_url} alt="Post" className="w-full max-h-[500px] object-contain rounded-xl bg-black" style={{ filter: `${getFilterCss(meta.filter)} brightness(${meta.brightness || 100}%)` }} />{meta.overlayText && <div className={`absolute inset-0 flex justify-center pointer-events-none ${getTextPositionClass(meta.textPosition||'center')}`}><span className={`${meta.textSize||'text-2xl'} text-center px-4`} style={{ color: meta.textColor||'#FFFFFF', fontWeight: meta.textBold===false?400:900 }}>{meta.overlayText}</span></div>}</div>)}
              {p.media_url && p.media_type === 'video' && <video src={p.media_url} controls className="w-full max-h-[500px] rounded-xl bg-black" style={{ filter: `${getFilterCss(meta.filter)} brightness(${meta.brightness || 100}%)` }} />}
              <div className="flex items-center gap-4 pt-1">
                <button onClick={() => handleLike(p)} className="flex items-center gap-1 text-xs font-bold text-rose-400"><Heart className={`w-4 h-4 ${likedIds.has(p.id) ? 'fill-rose-500' : ''}`} /> {p.likes_count || 0}</button>
                <button onClick={() => { setShowCommentsFor(showCommentsFor===p.id?null:p.id); if(showCommentsFor!==p.id) loadComments(p.id); }} className="flex items-center gap-1 text-xs font-bold text-slate-300"><MessageCircle className="w-4 h-4" /> {(commentsMap[p.id]||[]).length} Comments</button>
                <button onClick={() => openUserProfile(p)} className="text-[11px] font-bold text-amber-400">View Profile</button>
                {p.user_id!==currentUser?.id && <button onClick={()=>toggleFollow(p.user_id)} className="text-[11px] font-bold text-purple-300">{followingIds.includes(p.user_id)?'Following':'Follow'}</button>}
              </div>
              {showCommentsFor===p.id && (
                <div className="mt-2 space-y-2 border-t border-white/10 pt-3">
                  {(commentsMap[p.id]||[]).filter(c=>!c.parent_id).map(c=>(
                    <div key={c.id} className="bg-white/5 rounded-lg p-2 text-sm">
                      <div className="flex justify-between"><b className="text-xs">{c.user_name}</b><span className="text-[10px] opacity-60">{c.is_edited?'Edited • ':''}{new Date(c.created_at).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span></div>
                      <p className="text-xs mt-1">{c.content}</p>
                      <div className="flex gap-3 text-[11px] mt-1 text-amber-300"><button onClick={()=>setReplyTo(c)}>Reply</button><button onClick={()=>{ setEditingCommentId(c.id); setCommentText(c.content); }}>Edit</button><button onClick={()=>deleteComment(p.id,c.id)} className="text-red-400">Delete</button></div>
                      {(commentsMap[p.id]||[]).filter(r=>r.parent_id===c.id).map(r=>(
                        <div key={r.id} className="ml-4 mt-2 bg-black/30 rounded p-2"><b className="text-xs">{r.user_name}:</b> <span className="text-xs">{r.content}</span></div>
                      ))}
                    </div>
                  ))}
                  {(commentsMap[p.id]||[]).length===0 && <p className="text-[11px] text-slate-400">No comments yet — be the first!</p>}
                  <div className="flex gap-2"><input value={commentText} onChange={e=>setCommentText(e.target.value)} placeholder={replyTo?`Reply to ${replyTo.user_name}...`:'Write a comment...'} className="flex-1 bg-white/10 rounded-full px-3 py-2 text-xs outline-none" /><button onClick={()=>sendComment(p.id)} className="bg-[#F5C518] text-black px-4 rounded-full text-xs font-bold">Send</button></div>
                </div>
              )}
            </div>
          ); })}
        </div>
        {fullscreenImg && (<div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4" onClick={() => setFullscreenImg(null)}><button className="absolute top-4 right-4 bg-white/10 p-2 rounded-full"><X className="w-5 h-5 text-white" /></button><img src={fullscreenImg} alt="Full" className="max-w-full max-h-full object-contain rounded-xl" /><p className="absolute bottom-4 text-xs text-slate-400">Tap outside to close</p></div>)}
      </>)}
      {subTab === 'groups' && (
        <div className="space-y-3">
          <button onClick={() => requireVip(() => setShowGroupForm(!showGroupForm))} className="w-full zenith-royal py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1"><Plus className="w-4 h-4" /> Create New Group or Page (VIP)</button>
          {showGroupForm && (<form onSubmit={handleCreateGroup} className="zenith-card rounded-2xl p-3.5 space-y-2.5"><input required placeholder="Group / Page Name" value={groupName} onChange={(e) => setGroupName(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs" /><select value={groupCat} onChange={(e) => setGroupCat(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs"><option>Global Dating</option><option>Live Party & Games</option><option>VIP Creators Page</option><option>VIP Late-Night Lounge (18+, Clean, Moderated)</option></select><input required placeholder="Short Description" value={groupDesc} onChange={(e) => setGroupDesc(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs" /><button type="submit" className="w-full zenith-gold py-2 rounded-xl text-xs font-extrabold">Launch Group / Page</button></form>)}
          {groups.map((g) => (<div key={g.id} className="zenith-card rounded-2xl p-3.5 flex items-center justify-between"><div><span className="text-[10px] text-amber-400 font-bold">{g.category}</span><h4 className="font-bold text-sm">{g.name}</h4><p className="text-xs text-slate-400">{g.description}</p></div><button onClick={() => requireVip(() => setFeedMessage(`Joined ${g.name}! Welcome to the group.`))} className="zenith-gold px-3 py-1.5 rounded-xl text-xs font-extrabold">Join</button></div>))}
        </div>
      )}
      {viewingProfile && (
        <div className="fixed inset-0 z-50 bg-[#06060c] overflow-y-auto max-w-md mx-auto">
          <div className="sticky top-0 z-10 flex justify-between p-3 bg-[#06060c]/95"><button onClick={() => setViewingProfile(null)} className="text-amber-400 font-bold text-sm">Back to Feed</button><button onClick={() => setShowAvatarZoom(true)} className="text-xs bg-amber-400 text-black px-3 py-1 rounded-full font-extrabold">View Photo</button></div>
          <div className="pt-4 px-4 pb-10">
            <h2 className="text-xl font-black text-amber-400">{viewingProfile.name}</h2>
            <p className="text-xs text-slate-400">{viewingProfile.country} • {viewingProfile.is_online ? 'Online' : 'Offline'}</p>
            <div className="flex gap-2 mt-4"><button onClick={() => { if (onStartCall) onStartCall(viewingProfile, 'voice'); }} className="flex-1 bg-emerald-500 text-white py-2.5 rounded-full font-extrabold text-xs">Voice Call (VIP)</button><button onClick={() => { if (onStartCall) onStartCall(viewingProfile, 'video'); }} className="flex-1 bg-blue-600 text-white py-2.5 rounded-full font-extrabold text-xs">Video Call (VIP)</button></div>
            <div className="flex gap-2 mt-2"><button onClick={() => { if (onOpenChat) onOpenChat(viewingProfile); setViewingProfile(null); }} className="flex-1 bg-amber-400 text-black py-2.5 rounded-full font-extrabold text-xs">Message FREE</button><button onClick={() => toggleFollow(viewingProfile.id)} className="flex-1 border border-amber-400 text-amber-400 py-2.5 rounded-full font-extrabold text-xs">{followingIds.includes(viewingProfile.id) ? 'Following' : 'Follow'}</button></div>
            <h3 className="font-black mt-6 mb-2 text-amber-400 text-sm">Posts • {profilePosts.length}</h3>
            {profilePosts.length === 0 && <p className="text-xs text-slate-400">No posts yet from this user.</p>}
            <div className="grid grid-cols-3 gap-1">{profilePosts.map(pp => (<div key={pp.id} className="relative">{pp.media_type === 'video' ? <video src={pp.media_url} className="w-full h-28 object-cover rounded" /> : pp.media_url ? <img src={pp.media_url} className="w-full h-28 object-cover rounded" /> : <div className="w-full h-28 bg-[#121224] rounded flex items-center justify-center text-[10px] p-1 text-center">{parsePostMeta(pp.caption).text?.slice(0,40)}</div>}</div>))}</div>
          </div>
          {showAvatarZoom && (<div onClick={() => setShowAvatarZoom(false)} className="fixed inset-0 z-[60] bg-black/95 flex items-center justify-center p-4"><img src={viewingProfile.avatar_url || '/logo.png'} className="max-w-full max-h-full object-contain rounded-xl" /><p className="absolute bottom-4 text-white text-xs">Tap anywhere to close</p></div>)}
        </div>
      )}
    </div>
  );
            }
