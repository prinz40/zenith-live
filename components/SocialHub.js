'use client';
import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Search, Bell, LogOut, Users, MessageCircle, Camera, Music, Plus, X, Heart, ThumbsUp, Share2, Copy, Flag, EyeOff, Edit3, Trash2, History, Reply, Sparkles, Volume2, VolumeX, Move } from 'lucide-react';
const getFilterCss = (filterName = 'Original', brightness = 100) => {
  const b = (brightness || 100) / 100;
  if (filterName === 'Zenith Gold') return `brightness(${1.05 * b}) contrast(1.1) saturate(1.25) sepia(0.25)`;
  if (filterName === 'Lagos Glow') return `brightness(${1.15 * b}) contrast(1.08) saturate(1.35) sepia(0.15)`;
  if (filterName === 'Golden Hour') return `brightness(${1.05 * b}) contrast(1.1) saturate(1.4) sepia(0.18) hue-rotate(-10deg)`;
  if (filterName === 'Royal Blue') return `brightness(${0.95 * b}) contrast(1.15) saturate(1.2) hue-rotate(15deg)`;
  if (filterName === 'Afro Pop') return `brightness(${1.1 * b}) contrast(1.25) saturate(1.6)`;
  if (filterName === 'Cinematic') return `brightness(${1.05 * b}) contrast(1.25) saturate(1.1) sepia(0.15) hue-rotate(-5deg)`;
  if (filterName === 'Vintage') return `brightness(${1.05 * b}) contrast(0.9) saturate(0.7) sepia(0.5)`;
  if (filterName === 'Noir') return `brightness(${1.05 * b}) contrast(1.3) grayscale(1)`;
  if (filterName === 'Bright') return `brightness(${1.25 * b}) contrast(1.05) saturate(1.1)`;
  return `brightness(${b})`;
};

const FeedMusicAutoPlayer = ({ src, muted, onToggleMute }) => {
  const containerRef = useRef(null);
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!src) return;
    const audio = new Audio(src);
    audio.loop = true;
    audio.muted = muted;
    audioRef.current = audio;

    const tryPlay = () => {
      audio.muted = muted;
      audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
            tryPlay();
          } else {
            audio.pause();
            setIsPlaying(false);
          }
        });
      },
      { threshold: [0.55] }
    );

    if (containerRef.current) observer.observe(containerRef.current);
    const unlock = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.75 && rect.bottom > window.innerHeight * 0.25) {
          tryPlay();
        }
      }
    };
    window.addEventListener('pointerdown', unlock, { once: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('pointerdown', unlock);
      audio.pause();
      audioRef.current = null;
    };
  }, [src]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = muted;
      if (!muted && audioRef.current.paused) {
        audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      }
    }
  }, [muted]);

  if (!src) return null;

  return (
    <div ref={containerRef} className="inline-flex items-center">
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onToggleMute(); }}
        title={muted ? 'Unmute music' : 'Mute music'}
        className="w-8 h-8 rounded-full bg-black/75 border border-white/20 text-white flex items-center justify-center shadow-lg hover:bg-black"
      >
        {muted || !isPlaying ? <VolumeX className="w-4 h-4 text-amber-300" /> : <Volume2 className="w-4 h-4 text-emerald-400 animate-pulse" />}
      </button>
    </div>
  );
};

export default function SocialHub({ onViewProfile }) {
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [groups, setGroups] = useState([]);
  const [activeView, setActiveView] = useState('feed');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [newPost, setNewPost] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaType, setMediaType] = useState('image');
  const [songLink, setSongLink] = useState('');
  const [showComposer, setShowComposer] = useState(false);
  const [toast, setToast] = useState('');
  const [commentText, setCommentText] = useState({});
  const [showComments, setShowComments] = useState({});
  const [openMenu, setOpenMenu] = useState(null);
  const [viewPhoto, setViewPhoto] = useState(null);
  const [viewerMenu, setViewerMenu] = useState(false);
  const [viewerHideMenu, setViewerHideMenu] = useState(false);
const [viewerReport, setViewerReport] = useState(false);
  const [commentMenu, setCommentMenu] = useState(null);
  const [showReactions, setShowReactions] = useState(null);
  const [editPostId, setEditPostId] = useState(null);
  const [editText, setEditText] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [showGroupForm, setShowGroupForm] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [messages, setMessages] = useState([{ id: '1', from: 'Zenith Team', text: 'Welcome to Zenith Live!', time: 'Now' }]);
  const fileRef = useRef(null);

  // FIX 1: NOTIFICATIONS
  const [notifications, setNotifications] = useState([
    { id: '1', text: 'Welcome to Zenith Live!', time: 'Just now', read: false },
    { id: '2', text: 'Your post got a new like', time: '5m ago', read: false },
  ]);

  // ===== PASTE 1A - ZENITH V5 PROFESSIONAL MUSIC + TEXT STUDIO =====
const [musicQuery, setMusicQuery] = useState('');
const [musicResults, setMusicResults] = useState([]);
const [musicLoading, setMusicLoading] = useState(false);
const [selectedMusic, setSelectedMusic] = useState(null);
const [previewAudio, setPreviewAudio] = useState(null);
const [playingId, setPlayingId] = useState(null);
const [previewProgress, setPreviewProgress] = useState(0);

// Text Studio + Filter State
const [postTextStyle, setPostTextStyle] = useState({ color: '#FFFFFF', size: 'Medium', align: 'Center', bold: true, shadow: true, font: 'Bold' });
const [postFilter, setPostFilter] = useState('Original');
const [postBrightness, setPostBrightness] = useState(100);
    const [overlayText, setOverlayText] = useState('');
  const [overlayPos, setOverlayPos] = useState({ x: 50, y: 50 });
  const [draggingText, setDraggingText] = useState(false);
  const [feedMusicMuted, setFeedMusicMuted] = useState(false);
  
  const getPhotoFilter = () => {
  const b = postBrightness / 100;
  if (postFilter === 'Zenith Gold') return `brightness(${1.05 * b}) contrast(1.1) saturate(1.25) sepia(0.25)`;
  if (postFilter === 'Lagos Glow') return `brightness(${1.15 * b}) contrast(1.08) saturate(1.35) sepia(0.15)`;
  if (postFilter === 'Golden Hour') return `brightness(${1.05 * b}) contrast(1.1) saturate(1.4) sepia(0.4) hue-rotate(-10deg)`;
  if (postFilter === 'Royal Blue') return `brightness(${0.95 * b}) contrast(1.15) saturate(1.2) hue-rotate(15deg)`;
  if (postFilter === 'Afro Pop') return `brightness(${1.1 * b}) contrast(1.25) saturate(1.6)`;
  if (postFilter === 'Cinematic') return `brightness(${0.95 * b}) contrast(1.25) saturate(1.1) sepia(0.15) hue-rotate(-5deg)`;
  if (postFilter === 'Vintage') return `brightness(${1.05 * b}) contrast(0.9) saturate(0.7) sepia(0.5)`;
  if (postFilter === 'Noir') return `brightness(${1.05 * b}) contrast(1.3) grayscale(1)`;
  if (postFilter === 'Bright') return `brightness(${1.25 * b}) contrast(1.05) saturate(1.1)`;
  return `brightness(${b})`;
};

// REAL MUSIC SEARCH - iTunes API - No Key Needed - Real Covers + 30s Preview
const searchRealMusic = async () => {
  if (!musicQuery.trim()) return;
  setMusicLoading(true);
  try {
    const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(musicQuery)}&media=music&limit=15&country=NG`);
    const data = await res.json();
    const formatted = (data.results || []).map((t) => ({
      id: String(t.trackId),
      title: t.trackName,
      artist: t.artistName,
      cover: t.artworkUrl100 ? t.artworkUrl100.replace('100x100bb.jpg', '300x300bb.jpg') : '',
      previewUrl: t.previewUrl,
      genre: t.primaryGenreName || '',
      duration: 30,
    }));
    setMusicResults(formatted);
  } catch (e) {
    // Fallback if network fails
    setMusicResults([
      { id: 'f1', title: 'City Boys', artist: 'Burna Boy', cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/8a/1a/2c/8a1a2c1e-0000-0000-0000-000000000000/300x300bb.jpg', previewUrl: '', genre: 'Afrobeats', duration: 30 },
    ]);
  }
  setMusicLoading(false);
};

const togglePreview = (song) => {
  if (playingId === song.id) {
    if (previewAudio) previewAudio.pause();
    setPlayingId(null);
    setPreviewAudio(null);
    return;
  }
  if (previewAudio) previewAudio.pause();
  if (!song.previewUrl) { alert('No preview for this song'); return; }
  const audio = new Audio(song.previewUrl);
  audio.ontimeupdate = () => setPreviewProgress(Math.floor(audio.currentTime));
  audio.onended = () => { setPlayingId(null); setPreviewProgress(0); };
  audio.play();
  setPreviewAudio(audio);
  setPlayingId(song.id);
};

const useThisSong = (song) => {
  setSelectedMusic(song);
  if (previewAudio) previewAudio.pause();
  setPlayingId(null);
};

const getFilterStyle = () => {
  return getPhotoFilter();
};
// ===== END 1A =====

  // FIX 3: MULTI-MEDIA + TEXT STYLING
  const [mediaList, setMediaList] = useState([]);
  const [textColor, setTextColor] = useState('#ffffff');
  const [textAlign, setTextAlign] = useState('left');
  const [textSize, setTextSize] = useState('text-sm');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiOutput, setAiOutput] = useState('');

  const showToast = (m) => { setToast(m); setTimeout(() => setToast(''), 2500); };
  const downloadPhoto = async (url) => { try { const r = await fetch(url); const b = await r.blob(); const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = 'zenith-photo.jpg'; a.click(); URL.revokeObjectURL(u); showToast('Photo saved'); } catch(e) { window.open(url, '_blank'); } };
  const handleMusicSearch = (q) => {
    setMusicQuery(q);
    if (!q.trim()) { setMusicResults([]); return; }
    const low = q.toLowerCase();
    setMusicResults(MUSIC_LIBRARY.filter((m) => m.title.toLowerCase().includes(low) || m.artist.toLowerCase().includes(low)));
  };

  useEffect(() => { loadUser(); loadPosts(); loadGroups(); }, []);
  const loadUser = async () => { const { data } = await supabase.auth.getUser(); if (data?.user) setUser(data.user); };
  const loadPosts = async () => {
  const { data } = await supabase.from('posts').select('*').order('created_at', { ascending: false });
  if (!data) return;
  const mapped = data.map(p => {
    let raw = p.caption || p.content || '';
    let clean = raw;
    if (raw.includes('ZENITH_META:')) {
      const parts = raw.split('||ZENITH_META:');
      clean = parts[0];
    }
    return {
      ...p,
      author_name: p.author_name || 'You',
      content: clean,
      likes: p.likes || 0,
      comments: p.comments || [],
      song_link: p.song_link || null,
      song_title: p.song_title || null,
      song_artist: p.song_artist || null,
      filter: p.filter_name || p.filter || 'none',
      text_color: p.text_color || '#ffffff',
      brightness: p.brightness || '100',
      overlayText: p.overlayText || ''
    };
  });
  const seen = new Set();
  const cleanPosts = mapped.filter(p => {
    const k = (p.content || '') + '|' + (p.media_url || '') + '|' + (p.author_name || '');
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  setPosts(cleanPosts);
};
  const loadGroups = async () => { const { data } = await supabase.from('groups').select('*').order('created_at', { ascending: false }); if (data) setGroups(data); };
    const pushNotif = async (targetUserId, type, title, body) => {
    if (!targetUserId || !user || targetUserId === user.id) return;
    try {
      await supabase.from('notifications').insert({
        user_id: targetUserId,
        actor_id: user.id,
        type,
        title,
        body,
        link: '/feed'
      });
    } catch (e) {}
  };
  

  const handleCreatePost = async () => {
    if (!newPost.trim() && mediaList.length === 0 && !mediaUrl.trim()) return;
    if (handleCreatePost._busy) return; handleCreatePost._busy = true; setTimeout(() => { handleCreatePost._busy = false; }, 3000);
    let finalMediaUrl = mediaUrl || null;
let finalMediaType = mediaList[0] ? mediaList[0].type : mediaType;
if (mediaList[0] && mediaList[0].file) {
  const file = mediaList[0].file;
  const fileName = Date.now() + '-' + file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
  const { error: uploadError } = await supabase.storage.from('post-media').upload(fileName, file);
  if (!uploadError) {
    const { data: urlData } = supabase.storage.from('post-media').getPublicUrl(fileName);
    finalMediaUrl = urlData.publicUrl;
  }
}
        const packedOverlay = overlayText.trim()
      ? JSON.stringify({ text: overlayText.trim(), x: overlayPos.x, y: overlayPos.y, size: postTextStyle.size })
      : null;

    const post = {
      id: Date.now().toString(),
      content: newPost,
      media_url: finalMediaUrl,
      media_type: finalMediaType,
      song_link: selectedMusic?.previewUrl || selectedMusic?.preview || selectedMusic?.preview_url || songLink || null,
      author: user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Zenith Member',
      likes: 0,
      comments: [],
      created_at: new Date().toISOString(),
      text_color: postTextStyle?.color || '#FFFFFF',
      text_align: postTextStyle?.align || 'Center',
      text_size: postTextStyle?.size || 'Medium',
      filter: postFilter,
      brightness: postBrightness,
      song_title: selectedMusic?.title || null,
      song_artist: selectedMusic?.artist || null,
      song_cover: selectedMusic?.cover || null,
      overlay_text: packedOverlay,
    };
    // GENTLE FIX: do not add here, loadPosts will bring the real one
    const { error: saveError } = await supabase.from('posts').insert([{
      user_id: user?.id || null,
      author_name: post.author,
      caption: post.content,
      content: post.content,
      media_url: post.media_url,
      media_type: post.media_type,
      likes_count: 0,
      created_at: post.created_at,
      song_link: post.song_link,
      song_title: post.song_title,
      song_artist: post.song_artist,
      filter_name: post.filter || null,
      text_color: post.text_color || null,
      brightness: post.brightness || null,
      overlay_text: packedOverlay,
      image_url: post.media_url
    }]);
    await loadPosts();
        // Notify followers of new post
    try {
      const { data: followers } = await supabase
        .from('follows')
        .select('follower_id')
        .eq('following_id', user.id);
      if (followers?.length) {
        await supabase.from('notifications').insert(
          followers.map((f) => ({
            user_id: f.follower_id,
            actor_id: user.id,
            type: 'post',
            title: `📝 New Post from ${post.author}`,
            body: (post.content || 'Shared a new photo/video').slice(0, 80),
            link: '/feed'
          }))
        );
      }
    } catch (e) {}
    if (saveError) console.log('Save failed:', saveError.message);
    setNewPost('');
    setOverlayText('');
    setOverlayPos({ x: 50, y: 50 });
    setSelectedMusic(null);
    setMediaUrl('');
    setSongLink('');
    setMediaList([]);
    setMusicQuery('');
    setShowComposer(false);
    showToast('Posted!');
  };
  
  const handleCancelPost = () => {
  setNewPost('');
  setMediaList([]);
  setMediaUrl('');
  setSelectedMusic('');
  setSongLink('');
  setMusicQuery('');
  setShowComposer(false);
};

  const handleFile = (e) => {
    const files = Array.from(e.target.files || []);
    const items = files.map((f) => ({ url: URL.createObjectURL(f), file: f, type: f.type.startsWith('video') ? 'video' : 'image' }));
    if (items.length > 0) { setMediaList([...mediaList, ...items]); if (items[0]) setMediaType(items[0].type); }
  };
    const handleSearch = (q) => setSearchQuery(q);
  const filteredPosts = posts.filter((p) => !searchQuery || (p.content || '').toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredGroups = groups.filter((g) => !searchQuery || (g.name || '').toLowerCase().includes(searchQuery.toLowerCase()));

  const handleLike = async (id) => {
  const post = posts.find(p => p.id === id);
  if (!post) return;
  const newLikes = (post.likes || 0) + 1;
  setPosts(posts.map(p => p.id === id ? { ...p, likes: newLikes } : p));
  await supabase.from('posts').update({ likes_count: newLikes }).eq('id', id);
        const actorName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Someone';
    await pushNotif(post.user_id, 'like', `❤️ New Like from ${actorName}`, `${actorName} liked your post`);
};
const handleReaction = async (id, emoji) => {
  const post = posts.find(p => p.id === id);
  if (!post) return;
  const newLikes = (post.likes || 0) + 1;
  setPosts(posts.map(p => p.id === id ? { ...p, reaction: emoji, likes: newLikes } : p));
  setShowReactions(null); showToast(`You reacted ${emoji}`);
  await supabase.from('posts').update({ likes_count: newLikes }).eq('id', id);
      const actorName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Someone';
    await pushNotif(post.user_id, 'like', `${emoji} Post Reaction from ${actorName}`, `${actorName} reacted ${emoji} to your post`);
};
const handleAddComment = async (id) => {
  const text = commentText[id]; if (!text?.trim()) return;
  const post = posts.find(p => p.id === id);
  const newComment = { id: Date.now(), text, author: 'You', likes: 0, liked: false, replies: [] };
  const newComments = [...(post?.comments || []), newComment];
  setPosts(posts.map(p => p.id === id ? { ...p, comments: newComments } : p));
  setCommentText({ ...commentText, [id]: '' });
  await supabase.from('posts').update({ comments: newComments }).eq('id', id);
      const actorName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Someone';
    await pushNotif(post.user_id, 'comment', `💬 New Comment from ${actorName}`, text.slice(0, 80));
};

const handleLikeComment = async (postId, commentId) => {
  const post = posts.find(p => p.id === postId);
  if (!post) return;
  const newComments = (post.comments || []).map(c => c.id === commentId ? { ...c, liked: !c.liked, likes: (c.likes || 0) + (c.liked ? -1 : 1) } : c);
  setPosts(posts.map(p => p.id === postId ? { ...p, comments: newComments } : p));
  await supabase.from('posts').update({ comments: newComments }).eq('id', postId);
};
  const [replyingTo, setReplyingTo] = useState(null);
const [replyText, setReplyText] = useState({});

const handleAddReply = async (postId, commentId) => {
  const text = replyText[commentId]; if (!text?.trim()) return;
  const post = posts.find(p => p.id === postId);
  const newComments = (post.comments || []).map(c => c.id === commentId ? { ...c, replies: [...(c.replies || []), { id: Date.now(), text, author: 'You', likes: 0, liked: false }] } : c);
  setPosts(posts.map(p => p.id === postId ? { ...p, comments: newComments } : p));
  setReplyText({ ...replyText, [commentId]: '' });
  setReplyingTo(null);
  await supabase.from('posts').update({ comments: newComments }).eq('id', postId);
      const actorName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Someone';
    await pushNotif(post.user_id, 'reply', `↩️ New Reply from ${actorName}`, text.slice(0, 80));
};
const handleLikeReply = async (postId, commentId, replyId) => {
  const post = posts.find(p => p.id === postId);
  const newComments = (post.comments || []).map(c => c.id === commentId ? { ...c, replies: (c.replies || []).map(r => r.id === replyId ? { ...r, liked: !r.liked, likes: (r.likes || 0) + (r.liked ? -1 : 1) } : r) } : c);
  setPosts(posts.map(p => p.id === postId ? { ...p, comments: newComments } : p));
  await supabase.from('posts').update({ comments: newComments }).eq('id', postId);
};
  const [hiddenComments, setHiddenComments] = useState({});
const getTotalComments = (post) => (post.comments || []).reduce((t, c) => t + 1 + (c.replies || []).length, 0);
  const [hiddenPosts, setHiddenPosts] = useState(() => { try { return JSON.parse(localStorage.getItem('zenith_hidden_posts') || '[]'); } catch(e) { return []; } });
const [reportTarget, setReportTarget] = useState(null);
  const [historyPost, setHistoryPost] = useState(null);
const handleHideComment = (commentId) => { setHiddenComments((prev) => ({ ...prev, [commentId]: !prev[commentId] })); };
const handleSharePost = async (p) => { const txt = (p.author || '') + ': ' + (p.content || ''); try { if (navigator.share) { await navigator.share({ text: txt, url: window.location.href }); } else { await navigator.clipboard.writeText(txt + ' ' + window.location.href); showToast('Link copied'); } } catch(e) {} setOpenMenu(null); };
const handleShare = handleSharePost;
const handleHidePost = (id) => { const next = [...hiddenPosts, id]; setHiddenPosts(next); localStorage.setItem('zenith_hidden_posts', JSON.stringify(next)); setOpenMenu(null); showToast('Post hidden'); };
const handleUnhidePost = (id) => { const next = hiddenPosts.filter((x) => x !== id); setHiddenPosts(next); localStorage.setItem('zenith_hidden_posts', JSON.stringify(next)); showToast('Post unhidden'); };
const handleDelete = async (id) => { const next = [...hiddenPosts, id]; setHiddenPosts(next); localStorage.setItem('zenith_hidden_posts', JSON.stringify(next)); setPosts(posts.filter((p) => p.id !== id)); setOpenMenu(null); showToast('Post deleted'); try { await supabase.from('posts').delete().eq('id', id); } catch(e) {} };
const REPORT_REASONS = ['Problem involving someone under 18','Bullying, harassment or abuse','Suicide or self-harm','Violent, hateful or disturbing content','Selling or promoting restricted items','Adult content','Scam, fraud or false information','Intellectual property',"I don't want to see this"];
  const handleCreateGroup = () => {
    if (!newGroupName.trim()) return;
    setGroups([{ id: Date.now().toString(), name: newGroupName, members: 1 }, ...groups]);
    setNewGroupName(''); setShowGroupForm(false); showToast('Group created!');
  };
    const handleSendMessage = async () => {
    if (!newMessage.trim()) return;
    const msgCopy = newMessage.trim();
    setMessages([...messages, { id: Date.now().toString(), from: 'You', text: msgCopy, time: 'Now' }]);
    setNewMessage('');
    const actorName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'A member';
    try {
      const { data: allUsers } = await supabase.from('profiles').select('id').neq('id', user.id).limit(50);
      if (allUsers?.length) {
        await supabase.from('notifications').insert(
          allUsers.map((u) => ({
            user_id: u.id,
            actor_id: user.id,
            type: 'group',
            title: `👥 New Group Activity from ${actorName}`,
            body: msgCopy.slice(0, 80),
            link: '/groups'
          }))
        );
      }
    } catch (e) {}
  };
  const handleAiGenerate = () => {
    if (!aiPrompt.trim()) { showToast('Type what your post is about first'); return; }
    const out = `✨ ${aiPrompt} — Join us on Zenith Live! Like, comment & share. #ZenithLive #GlobalConnect`;
    setAiOutput(out); showToast('AI caption generated — tap Copy to use it');
  };

  const tabs = [
    { id: 'feed', label: 'Feed', icon: Users },
    { id: 'groups', label: 'Groups', icon: Users },
    { id: 'messages', label: 'Messages', icon: MessageCircle },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'studio', label: 'AI Studio', icon: Sparkles },
    { id: 'profile', label: 'Profile', icon: Camera },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-white">
      {toast && <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-black text-white px-4 py-2 rounded-full text-sm">{toast}</div>}

            {showSearch && (
        <div className="p-3 bg-gray-900 border-b border-gray-800">
          <input
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search posts, groups..."
            className="w-full p-3 rounded-xl border border-gray-700 outline-none bg-gray-800 text-white"
          />
        </div>
      )}

      {/* CLEAN SUB-TABS (NO DUPLICATED NAV BARS) */}
      <div className="flex items-center gap-2 overflow-x-auto px-3 py-2.5 bg-gray-900/90 border-b border-gray-800">
        {[
          { id: 'feed', label: 'Feed', icon: Users },
          { id: 'groups', label: 'Groups', icon: Users },
          { id: 'studio', label: 'AI Studio', icon: Sparkles }
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveView(t.id)}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
              activeView === t.id
                ? 'bg-gradient-to-r from-amber-500 to-purple-600 text-white shadow'
                : 'bg-gray-800 text-gray-300 hover:text-white'
            }`}
          >
            <t.icon className="w-3.5 h-3.5" /> {t.label}
          </button>
        ))}
        <button
          onClick={() => setShowSearch(!showSearch)}
          className="ml-auto flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold bg-gray-800 text-amber-400"
        >
          <Search className="w-3.5 h-3.5" /> Search
        </button>
      </div>
            

      <div className="max-w-none w-full mx-0 p-3 space-y-4">
        {/* COMPOSER */}
        {(activeView === 'feed' || activeView === 'profile') && (
          <div className="bg-white dark:bg-gray-900 p-4 rounded-xl space-y-3">
            <button onClick={() => setShowComposer(!showComposer)} className="w-full text-left p-3 rounded-lg bg-gray-100 dark:bg-gray-800 text-sm">What's on your mind?</button>
            {showComposer && (
              <div className="space-y-3">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
  <b>Create Post</b>
  <button onClick={handleCancelPost} style={{ background: '#333', color: '#fff', padding: '5px 12px', borderRadius: 20, border: 'none' }}>✕ Close</button>
          </div>
                <textarea value={newPost} onChange={(e) => setNewPost(e.target.value)} placeholder="Write something..." className="w-full p-3 rounded-lg border outline-none dark:bg-gray-800 min-h-[100px]" style={{ color: postTextStyle.color, fontSize: postTextStyle.size, textAlign: postTextStyle.align }} />


                {/* MULTI MEDIA - ADD MANY, REMOVE ANY */}
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)} placeholder="Paste image/video link, then tap Add" className="flex-1 p-3 rounded-lg border outline-none dark:bg-gray-800" />
                    <button type="button" onClick={() => { if (!mediaUrl.trim()) return; setMediaList([...mediaList, { url: mediaUrl, type: mediaType }]); setMediaUrl(''); showToast('Media added'); }} className="bg-purple-600 text-white px-4 rounded-lg">Add</button>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => { setMediaType('image'); fileRef.current?.click(); }} className="flex-1 bg-gray-100 dark:bg-gray-800 py-2 rounded-lg text-sm">📷 Photo</button>
                    <button type="button" onClick={() => { setMediaType('video'); fileRef.current?.click(); }} className="flex-1 bg-gray-100 dark:bg-gray-800 py-2 rounded-lg text-sm">🎥 Video</button>
                  </div>
                  <input ref={fileRef} type="file" accept="image/*,video/*" multiple className="hidden" onChange={handleFile} />
                                      {mediaList.length > 0 && (
                      <div className="space-y-2">
                        <div
                          onPointerMove={(e) => {
                            if (!draggingText) return;
                            const rect = e.currentTarget.getBoundingClientRect();
                            const x = Math.min(92, Math.max(8, ((e.clientX - rect.left) / rect.width) * 100));
                            const y = Math.min(92, Math.max(8, ((e.clientY - rect.top) / rect.height) * 100));
                            setOverlayPos({ x: Math.round(x), y: Math.round(y) });
                          }}
                          onPointerUp={() => setDraggingText(false)}
                          onPointerLeave={() => setDraggingText(false)}
                          className="relative rounded-xl overflow-hidden bg-black border border-amber-500/30 touch-none select-none"
                        >
                          {mediaList[0].type === 'video' ? (
                            <video src={mediaList[0].url} className="w-full max-h-72 object-cover" />
                          ) : (
                            <img src={mediaList[0].url} alt="" className="w-full max-h-72 object-cover" style={{ filter: getPhotoFilter() }} />
                          )}
                          {overlayText.trim() && (
                            <div
                              onPointerDown={(e) => { e.stopPropagation(); setDraggingText(true); }}
                              style={{
                                left: `${overlayPos.x}%`,
                                top: `${overlayPos.y}%`,
                                transform: 'translate(-50%, -50%)',
                                color: postTextStyle.color,
                                fontSize: postTextStyle.size === 'Small' ? 14 : postTextStyle.size === 'Medium' ? 20 : postTextStyle.size === 'Big' ? 26 : 32,
                                fontWeight: postTextStyle.bold ? 'bold' : 'normal',
                                textShadow: '0 2px 10px rgba(0,0,0,0.9)'
                              }}
                              className="absolute px-3 py-1 rounded-lg bg-black/35 border border-white/25 cursor-grab active:cursor-grabbing whitespace-nowrap flex items-center gap-1"
                            >
                              <Move className="w-3 h-3 text-amber-300 shrink-0" />
                              <span>{overlayText}</span>
                            </div>
                          )}
                          <button type="button" onClick={() => setMediaList(mediaList.filter((_, j) => j !== 0))} className="absolute top-2 right-2 bg-red-600 text-white w-7 h-7 rounded-full text-xs font-bold">✕</button>
                        </div>
                        {mediaList.length > 1 && (
                          <div className="grid grid-cols-3 gap-2">
                            {mediaList.slice(1).map((m, i) => (
                              <div key={i + 1} className="relative aspect-square rounded-lg overflow-hidden bg-gray-100">
                                {m.type === 'video' ? <video src={m.url} className="w-full h-full object-cover" /> : <img src={m.url} alt="" className="w-full h-full object-cover" style={{ filter: getPhotoFilter() }} />}
                                <button type="button" onClick={() => setMediaList(mediaList.filter((_, j) => j !== i + 1))} className="absolute top-1 right-1 bg-red-600 text-white w-6 h-6 rounded-full text-xs">×</button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                    )}
                  {/* ===== PASTE 1B - COMPOSER MUSIC + TEXT STUDIO ===== */}
                  {/* TEXT STUDIO */}
                  <div style={{ border: '1px solid #333', borderRadius: 12, padding: 12, marginTop: 12, background: '#111' }}>
                    <b style={{ color: '#FFD700' }}>✍️ Text Studio (Drag Text on Photo)</b>
                    <input
                      value={overlayText}
                      onChange={(e) => setOverlayText(e.target.value)}
                      placeholder="Type text to drag onto your photo..."
                      className="w-full mt-2 p-2.5 rounded-lg bg-gray-900 border border-amber-500/30 text-xs text-white"
                    />
                    <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                      {['#FFFFFF','#FFD700','#FF4444','#00E676','#40FFFF','#FF69B4','#000000'].map(c => (
                        <button type="button" key={c} onClick={() => setPostTextStyle({ ...postTextStyle, color: c })} style={{ width: 28, height: 28, borderRadius: '50%', background: c, border: postTextStyle.color === c ? '3px solid #FFD700' : '1px solid #555' }} />
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                      {['Small','Medium','Big','Huge'].map(s => (
                        <button type="button" key={s} onClick={() => setPostTextStyle({ ...postTextStyle, size: s })} style={{ padding: '5px 10px', borderRadius: 20, background: postTextStyle.size === s ? '#FFD700' : '#222', color: postTextStyle.size === s ? '#000' : '#fff', border: 'none' }}>{s}</button>
                      ))}
                      <button type="button" onClick={() => setPostTextStyle({ ...postTextStyle, bold: !postTextStyle.bold })} style={{ padding: '5px 10px', borderRadius: 20, background: postTextStyle.bold ? '#FFD700' : '#222', color: postTextStyle.bold ? '#000' : '#fff', border: 'none' }}><b>Bold</b></button>
                    </div>
                  </div>
                  
  {/* FILTERS */}
  <div style={{ marginTop: 10 }}>
    <b style={{ color: '#fff', fontSize: 13 }}>🎨 Filters</b>
    <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
      {['Original', 'Zenith Gold', 'Lagos Glow', 'Golden Hour', 'Royal Blue', 'Afro Pop', 'Cinematic', 'Vintage', 'Noir', 'Bright'].map(f => (
        <button key={f} onClick={() => setPostFilter(f)} style={{ padding: '5px 10px', borderRadius: 20, background: postFilter === f ? '#FFD700' : '#222', color: postFilter === f ? '#000' : '#fff', border: 'none', fontSize: 12 }}>{f}</button>
      ))}
    </div>
    <label style={{ color: '#aaa', fontSize: 12 }}>Brightness: {postBrightness}%</label>
    <input type="range" min="50" max="150" value={postBrightness} onChange={(e) => setPostBrightness(e.target.value)} style={{ width: '100%' }} />
  </div>
{/* MUSIC SEARCH - PROFESSIONAL */}
<div style={{ border: '1px solid #333', borderRadius: 12, padding: 12, marginTop: 12, background: '#111' }}>
  <b style={{ color: '#FFD700' }}>🎵 Music Search</b>
  <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
    <input value={musicQuery} onChange={(e) => setMusicQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && searchRealMusic()} placeholder="Search Davido, Burna Boy, Asake..." style={{ flex: 1, padding: 10, borderRadius: 20, border: '1px solid #444', background: '#000', color: '#fff' }} />
    <button onClick={searchRealMusic} style={{ padding: '10px 16px', borderRadius: 20, background: '#FFD700', color: '#000', border: 'none', fontWeight: 'bold' }}>{musicLoading ? '...' : 'Search'}</button>
  </div>

  {selectedMusic && (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10, background: '#222', padding: 8, borderRadius: 10 }}>
      {selectedMusic.cover ? <img src={selectedMusic.cover} style={{ width: 48, height: 48, borderRadius: 8 }} /> : null}
      <div style={{ flex: 1 }}><b style={{ color: '#fff' }}>{selectedMusic.title}</b><div style={{ color: '#aaa', fontSize: 12 }}>{selectedMusic.artist}</div></div>
      <button onClick={() => togglePreview(selectedMusic)} style={{ background: '#FFD700', border: 'none', borderRadius: '50%', width: 36, height: 36 }}>{playingId === selectedMusic.id ? '⏸️' : '▶️'}</button>
      <button onClick={() => setSelectedMusic(null)} style={{ background: 'transparent', border: 'none', color: '#fff' }}>✕</button>
    </div>
  )}

  <div style={{ marginTop: 10 }}>
    {musicResults.map((song) => (
      <div key={song.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 8, borderBottom: '1px solid #222' }}>
        {song.cover ? <img src={song.cover} style={{ width: 52, height: 52, borderRadius: 8 }} /> : <div style={{ width: 52, height: 52, background: '#333', borderRadius: 8 }} />}
        <div style={{ flex: 1 }}><b style={{ color: '#fff', fontSize: 14 }}>{song.title}</b><div style={{ color: '#aaa', fontSize: 12 }}>{song.artist} • {song.genre}</div>
        {playingId === song.id && <div style={{ color: '#FFD700', fontSize: 11 }}>▶ Playing {previewProgress}s / 30s ———</div>}
        </div>
        <button onClick={() => togglePreview(song)} style={{ background: '#333', color: '#fff', border: 'none', borderRadius: '50%', width: 36, height: 36 }}>{playingId === song.id ? '⏸️' : '▶️'}</button>
        <button onClick={() => useThisSong(song)} style={{ background: '#FFD700', color: '#000', border: 'none', borderRadius: 20, padding: '7px 12px', fontWeight: 'bold', fontSize: 12 }}>Use Song</button>
      </div>
    ))}
    {!musicLoading && musicQuery && musicResults.length === 0 && <div style={{ color: '#aaa', padding: 10 }}>No results. Try another artist.</div>}
  </div>
</div>
{/* ===== END 1B ===== */}
                <button onClick={handleCreatePost} className="w-full bg-purple-600 text-white py-3 rounded-xl font-semibold">Post</button>
              </div>
            </div>
          )}
        </div>
)}
        {/* RETURN BUTTON - SHOWS ON EVERY SCREEN EXCEPT FEED */}
{activeView !== 'feed' && (
<button onClick={() => setActiveView('feed')} className="flex items-center gap-2 bg-white dark:bg-gray-900 px-4 py-2 rounded-full text-sm font-semibold shadow">
← Back
</button>
)}

        {/* FEED - WITH FACEBOOK MENU INTACT */}
        {activeView === 'feed' && (
          <div className="space-y-4">
            {filteredPosts.length === 0 && (
              <div className="bg-white dark:bg-gray-900 p-8 rounded-xl text-center">
                <p className="font-bold">No posts yet</p>
                <p className="text-sm text-gray-500 mt-1">Tap "What's on your mind?" above to create your first post!</p>
              </div>
            )}
{hiddenPosts.length > 0 && (
<div className="bg-gray-100 dark:bg-gray-900 p-3 rounded-xl text-center text-sm">You hid {hiddenPosts.length} post(s).
<button onClick={() => { setHiddenPosts([]); localStorage.setItem('zenith_hidden_posts', JSON.stringify([])); showToast('Hidden posts shown'); }} className="font-bold underline">Show hidden posts</button></div>
)}          
{filteredPosts.filter((p) => !hiddenPosts.includes(p.id)).map((p) => (
              <div key={p.id} className="bg-white dark:bg-gray-900 p-4 rounded-xl space-y-3 relative">
                              <div className="flex justify-between items-start gap-2">
                <div onClick={() => p.user_id && onViewProfile && onViewProfile(p.user_id, p.author)} className={p.user_id ? 'cursor-pointer group' : ''}><p className="font-bold text-sm group-hover:text-amber-400 transition flex items-center gap-1.5">{p.author}{p.user_id && <span className="text-[10px] font-semibold text-amber-400/80">• View Profile</span>}</p><p className="text-xs text-gray-400">{new Date(p.created_at).toLocaleString()}</p></div>
                <button
                  type="button"
                  onClick={() => setOpenMenu(openMenu === p.id ? null : p.id)}
                  title="Post options"
                  className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-amber-500/20 text-gray-600 dark:text-gray-300 font-black text-sm tracking-widest leading-none shrink-0"
                >
                  •••
                </button>
              </div>

              {/* FACEBOOK MENU - REACTIONS, REPLY, LIKE, COPY, SHARE, HISTORY, HIDE, EDIT, REPORT, DELETE */}
              {openMenu && (() => { const _p = posts.find(x => x.id === openMenu); if (!openMenu) return;
                const isPostOwner = user && (_p?.user_id === user.id || user.email?.toLowerCase() === 'adelowokellyt@gmail.com');
                return (
                <div className="fixed inset-0 z-50 bg-black/60 flex items-end justify-center" onClick={() => setOpenMenu(null)}>
                  <div className="bg-white dark:bg-gray-900 w-full max-w-none rounded-t-2xl p-4 pb-24 space-y-2 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                    <p className="font-bold text-center text-xs">Post Options</p>
                    <button onClick={() => { setShowReactions(openMenu); setOpenMenu(null); }} className="w-full text-left px-3 py-2.5 text-sm bg-gray-100 dark:bg-gray-800 rounded-xl">😊 Reactions</button>
                    <button onClick={() => { setShowComments((prev) => ({ ...prev, [openMenu]: true })); setReplyingTo(openMenu); setOpenMenu(null); showToast('Write a reply below'); }} className="w-full text-left px-3 py-2.5 text-sm bg-gray-100 dark:bg-gray-800 rounded-xl">💬 Reply</button>
                    <button onClick={() => { if (_p) { const liked = _p.liked; const newLikes = (_p.likes || 0) + (liked ? -1 : 1); setPosts(posts.map(x => x.id === openMenu ? { ...x, liked: !liked, likes: newLikes } : x)); } setOpenMenu(null); }} className="w-full text-left px-3 py-2.5 text-sm bg-gray-100 dark:bg-gray-800 rounded-xl">❤️ Like</button>
                    <button onClick={() => { if (_p) navigator.clipboard.writeText(_p.content || ''); setOpenMenu(null); showToast('Copied'); }} className="w-full text-left px-3 py-2.5 text-sm bg-gray-100 dark:bg-gray-800 rounded-xl">📋 Copy text</button>
                    <button onClick={() => { if (_p) handleSharePost(_p); }} className="w-full text-left px-3 py-2.5 text-sm bg-gray-100 dark:bg-gray-800 rounded-xl">📤 Share</button>
                    <button onClick={() => { setHistoryPost(_p); setOpenMenu(null); }} className="w-full text-left px-3 py-2.5 text-sm bg-gray-100 dark:bg-gray-800 rounded-xl">🕒 History</button>
                    {hiddenPosts.includes(openMenu) ? (
                      <button onClick={() => handleUnhidePost(openMenu)} className="w-full text-left px-3 py-2.5 text-sm bg-gray-100 dark:bg-gray-800 rounded-xl">👁️ Unhide post</button>
                    ) : (
                      <button onClick={() => handleHidePost(openMenu)} className="w-full text-left px-3 py-2.5 text-sm bg-gray-100 dark:bg-gray-800 rounded-xl">🙈 Hide post</button>
                    )}
                    {isPostOwner && (
                      <button onClick={() => { setEditPostId(openMenu); setEditText(_p?.content || ''); setOpenMenu(null); }} className="w-full text-left px-3 py-2.5 text-sm bg-gray-100 dark:bg-gray-800 rounded-xl">✏️ Edit post</button>
                    )}
                    <button
                      onClick={async () => {
                        const targetId = openMenu;
                        setOpenMenu(null);
                        setShowComments((prev) => ({ ...prev, [targetId]: true }));
                        setTimeout(() => setReportTarget({ type: 'post', postId: targetId }), 50);
                        try {
                          await supabase.from('post_reports').insert({
                            post_id: targetId,
                            reporter_id: user?.id || null,
                            reason: 'Post flagged by member via ••• menu',
                            status: 'pending',
                          });
                        } catch {}
                      }}
                      className="w-full text-left px-3 py-2.5 text-sm bg-gray-100 dark:bg-gray-800 rounded-xl text-amber-400 font-bold"
                    >
                      ⚠️ Report post
                    </button>
                    {isPostOwner && (
                      <button onClick={() => handleDelete(openMenu)} className="w-full text-left px-3 py-2.5 text-sm bg-red-100 dark:bg-red-900/30 text-red-600 rounded-xl font-bold">🗑️ Delete post</button>
                    )}
                    <button onClick={() => setOpenMenu(null)} className="w-full text-center py-2 text-sm font-bold">Cancel</button>
                  </div>
                </div>
              ); })()}
              
  
{viewPhoto && (
<div className="fixed inset-0 z-[60] bg-black flex flex-col">
<div className="flex items-center justify-between p-3 text-white">
<button onClick={() => setViewPhoto(null)} className="text-2xl px-2">✕</button>
<span className="text-sm font-semibold">{viewPhoto.author}</span>
<button onClick={() => setViewerMenu(true)} className="text-xl font-semibold px-2">⋮</button>
</div>
<div className="flex-1 flex items-center justify-center overflow-hidden" onClick={() => setViewPhoto(null)}>
<img src={viewPhoto.media_url} alt="" className="max-w-full max-h-full object-contain" />
</div>
<p className="text-white text-sm p-3">{viewPhoto.content}</p>
  {viewerMenu && (
  <div className="absolute inset-0 z-20" onClick={() => setViewerMenu(false)}>
    <div className="absolute bottom-0 left-0 right-0 bg-white text-black rounded-t-2xl pb-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
      <div className="flex justify-center pt-2 pb-1">
        <div className="w-10 h-1.5 rounded-full bg-gray-300"></div>
      </div>

      <button onClick={() => { setViewerMenu(false); downloadPhoto(viewPhoto.media_url); }} className="flex items-center gap-4 w-full px-4 py-4 text-left border-b border-gray-100">
        <span className="text-xl">⬇</span><span className="text-[17px]">Save</span>
      </button>

      <button onClick={() => { setViewerMenu(false); setViewerHideMenu(true); }} className="flex items-center gap-4 w-full px-4 py-4 text-left border-b border-gray-100">
        <span className="text-xl">👁️‍🗨️</span><span className="text-[17px]">I don't want to see this</span>
      </button>

      <button onClick={() => { setViewerMenu(false); setViewerReport(true); }} className="flex items-center gap-4 w-full px-4 py-4 text-left">
        <span className="text-xl">⚠️</span><span className="text-[17px]">Find support or report photo</span>
      </button>
    </div>
  </div>
)}
{viewerHideMenu && (
  <div className="absolute inset-0 z-30 bg-black/50 flex items-end" onClick={() => setViewerHideMenu(false)}>
    <div className="w-full bg-white text-black rounded-t-2xl pb-5" onClick={(e) => e.stopPropagation()}>
      <div className="flex justify-center pt-2 pb-1"><div className="w-10 h-1.5 rounded-full bg-gray-300"></div></div>
      <p className="px-4 py-3 font-bold text-[17px]">I don't want to see this</p>
      <button onClick={() => { setViewerHideMenu(false); setViewPhoto(null); showToast('You will see fewer posts like this'); }} className="w-full px-4 py-4 text-left border-t border-gray-100 text-[17px]">Snooze {viewPhoto?.author} for 30 days</button>
      <button onClick={() => { setViewerHideMenu(false); setViewPhoto(null); showToast('You will see fewer posts like this'); }} className="w-full px-4 py-4 text-left border-t border-gray-100 text-[17px]">Hide all from {viewPhoto?.author}</button>
    </div>
  </div>
)}

{viewerReport && (
  <div className="absolute inset-0 z-30 bg-white text-black flex flex-col">
    <div className="flex items-center justify-between p-3 border-b"><button onClick={() => setViewerReport(false)}>←</button><b>Report</b><button onClick={() => setViewerReport(false)}>✕</button></div>
    <p className="px-4 py-3 font-bold text-[17px]">Why are you reporting this photo?</p>
    {['Bullying or harassment','Suicide or self-injury','Violent or graphic content','Selling or promoting restricted items','Nudity or sexual activity','Scam, fraud or false information','Intellectual property','I just don\'t like it'].map((r) => (
      <button key={r} onClick={() => { setViewerReport(false); setViewPhoto(null); showToast('Thanks, we will review this photo'); }} className="w-full px-4 py-4 text-left border-t border-gray-100 text-[16px]">{r}</button>
    ))}
  </div>
)}
</div>
)}

                {showReactions === p.id && (
                  <div className="flex gap-2 bg-gray-50 dark:bg-gray-800 p-2 rounded-full w-fit">
                    {['❤️', '😂', '😮', '😢', '😡', '👍', '🙏'].map((e) => (
                      <button key={e} onClick={() => handleReaction(p.id, e)} className="text-xl">{e}</button>
                    ))}
                    <button onClick={() => setShowReactions(null)}><X size={14} /></button>
                  </div>
                )}
                {p.reaction && <p className="text-sm">Your reaction: {p.reaction}</p>}

                {/* POST TEXT - WITH YOUR COLOR / POSITION / SIZE */}
                {editPostId === p.id ? (
                  <div className="space-y-2">
                    <textarea value={editText} onChange={(e) => setEditText(e.target.value)} className="w-full p-3 rounded-lg border outline-none dark:bg-gray-800" />
                    <div className="flex gap-2"><button onClick={async () => { const updatedText = editText; setPosts(posts.map(x => x.id === p.id ? { ...x, content: updatedText } : x)); setEditPostId(null); showToast('Post updated'); await supabase.from('posts').update({ content: updatedText, caption: updatedText }).eq('id', p.id); }} className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm">Save</button><button onClick={() => setEditPostId(null)} className="bg-gray-100 dark:bg-gray-800 px-4 py-2 rounded-lg text-sm">Cancel</button></div>
                  
                  </div>
                ) : (
                  <p style={{ color: p.text_color || '#000000' }} className={`${p.text_size || 'text-sm'} whitespace-pre-wrap text-${p.text_align || 'left'}`}>{p.content}</p>
                )}

                                      {(() => {
                        const songSrc = p.music?.previewUrl || p.song_link || p.musicUrl;
                        const songTitle = p.music?.title || p.musicTitle || p.song_title;
                        const songArtist = p.music?.artist || p.musicArtist || p.song_artist;
                        let parsedOverlay = null;
                        if (p.overlay_text && String(p.overlay_text).trim()) {
                          try {
                            const obj = JSON.parse(p.overlay_text);
                            if (obj && obj.text) parsedOverlay = obj;
                            else parsedOverlay = { text: String(p.overlay_text), x: 50, y: 50, size: 'Medium' };
                          } catch {
                            parsedOverlay = { text: String(p.overlay_text), x: 50, y: 50, size: 'Medium' };
                          }
                        }
                        return (
                          <div className="space-y-2">
                            {songTitle && (
                              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                                <Music className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{songTitle}{songArtist ? ` • ${songArtist}` : ''}</span>
                              </div>
                            )}

                            {p.media_url ? (
                              <div className="relative rounded-xl overflow-hidden bg-black">
                                {p.media_type === 'video' ? (
                                  <video src={p.media_url} controls className="w-full rounded-xl max-h-[70vh] object-cover" />
                                ) : (
                                  <img
                                    src={p.media_url}
                                    alt=""
                                    onClick={() => setViewPhoto(p)}
                                    style={{ cursor: 'pointer', filter: getFilterCss(p.filter || p.filter_name, p.brightness) }}
                                    className="w-full rounded-xl max-h-[70vh] object-cover"
                                  />
                                )}
                                {parsedOverlay && (
                                  <div
                                    style={{
                                      left: `${parsedOverlay.x ?? 50}%`,
                                      top: `${parsedOverlay.y ?? 50}%`,
                                      transform: 'translate(-50%, -50%)',
                                      color: p.text_color || '#FFFFFF',
                                      fontSize: parsedOverlay.size === 'Small' ? 14 : parsedOverlay.size === 'Big' ? 26 : parsedOverlay.size === 'Huge' ? 32 : 20,
                                      fontWeight: 'bold',
                                      textShadow: '0 2px 10px rgba(0,0,0,0.9)'
                                    }}
                                    className="absolute px-3 py-1 rounded-lg bg-black/30 pointer-events-none whitespace-nowrap"
                                  >
                                    {parsedOverlay.text}
                                  </div>
                                )}
                                {songSrc && (
                                  <div className="absolute bottom-3 right-3 z-10">
                                    <FeedMusicAutoPlayer
                                      src={songSrc}
                                      muted={feedMusicMuted}
                                      onToggleMute={() => setFeedMusicMuted((m) => !m)}
                                    />
                                  </div>
                                )}
                              </div>
                            ) : songSrc ? (
                              <div className="flex items-center justify-between gap-2 bg-[#111] border border-amber-500/30 rounded-xl px-3 py-2.5">
                                <div className="flex items-center gap-2 min-w-0">
                                  <Music className="w-4 h-4 text-amber-400 shrink-0" />
                                  <div className="truncate">
                                    <p className="text-xs font-extrabold text-white truncate">{songTitle || 'Attached Music'}</p>
                                    {songArtist && <p className="text-[11px] text-slate-400 truncate">{songArtist}</p>}
                                  </div>
                                </div>
                                <FeedMusicAutoPlayer
                                  src={songSrc}
                                  muted={feedMusicMuted}
                                  onToggleMute={() => setFeedMusicMuted((m) => !m)}
                                />
                              </div>
                            ) : null}
                          </div>
                        );
                      })()}
                      {/* ===== END 1C ===== */}
                      
                <div className="flex gap-4 pt-2 border-t">
                  <button onClick={() => handleLike(p.id)} className="flex items-center gap-1 text-sm"><Heart size={16} /> {p.likes || 0}</button>
                  <button onClick={() => setShowComments({ ...showComments, [p.id]: !showComments[p.id] })} className="text-sm">💬    {getTotalComments(p)} Comments</button>
                  <button onClick={() => handleShare(p)} className="flex items-center gap-1 text-sm"><Share2 size={16} /> Share</button>
                </div>

                {showComments[p.id] &&
<div className="space-y-2 pt-2">
{(p.comments || []).map((c) => (<>  
  {hiddenComments[c.id] && (
  <div key={c.id} className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg flex justify-between items-center">
    <p className="text-sm italic">Comment hidden</p>
    <button onClick={() => handleHideComment(c.id)} className="text-xs font-bold">Show</button>
  </div>
)}
<div key={c.id} onContextMenu={(e) => { e.preventDefault(); setCommentMenu({ postId: p.id, item: c, kind: 'comment' }); }} className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg" style={{ display: hiddenComments[c.id] ? 'none' : 'block' }}>
<p className="text-sm font-bold">{c.author}</p>
<p className="text-sm">{c.text}</p>
<div className="flex gap-3 mt-1">
<button onClick={() => handleLikeComment(p.id, c.id)} className="text-xs font-bold">{c.liked ? '❤️ Liked' : 'Like'} ({c.likes || 0})</button>
<button onClick={() => setReplyingTo(replyingTo === c.id ? null : c.id)} className="text-xs font-bold">Reply</button>
  <button onClick={() => handleHideComment(c.id)} className="text-xs font-bold">{hiddenComments[c.id] ? 'Show' : 'Hide'}</button>
</div>
                  {(c.replies || []).map((r) => (
  <div key={r.id} onContextMenu={(e) => { e.preventDefault(); setCommentMenu({ postId: p.id, item: r, kind: 'reply', parentId: c.id }); }} className="ml-8 mt-2 bg-white/5 p-2 rounded-xl">
    <p className="text-xs font-bold">{r.author}</p>
    <p className="text-sm">{r.text}</p>
    <button className="text-xs" onClick={() => handleLikeReply(p.id, c.id, r.id)}>{r.liked ? '❤️' : '♡'} {r.likes || 0}</button>
  </div>
))}
{replyingTo === c.id && (
  <div className="ml-8 mt-2 flex gap-2">
    <input className="flex-1 bg-white/10 rounded-full px-3 py-1 text-sm" placeholder={`Reply to ${c.author}...`} value={replyText[c.id] || ''} onChange={(e) => setReplyText({ ...replyText, [c.id]: e.target.value })} />
    <button className="text-xs bg-purple-600 px-3 py-1 rounded-full text-white" onClick={() => handleAddReply(p.id, c.id)}>Send</button>
  </div>
)}
</div>
</>
))}
{commentMenu && (
<div className="fixed inset-0 z-50 bg-black/60 flex items-end justify-center" onClick={() => setCommentMenu(null)}>
<div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-t-2xl p-4 pb-24 space-y-2 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
<p className="font-bold text-center">Options</p>
<p className="text-center text-xs text-gray-500">React to this comment</p>
<button onClick={() => { const id = commentMenu.kind === 'reply' ? commentMenu.parentId : commentMenu.item.id; setReplyingTo(id); setReplyText((prev) => ({ ...prev, [id]: '@' + commentMenu.item.author + ' ' })); setCommentMenu(null); }} className="w-full text-left px-3 py-2.5 text-sm bg-gray-100 dark:bg-gray-800 rounded-xl">💬 Reply</button>
<button onClick={() => { navigator.clipboard.writeText(commentMenu.item.text || ''); setCommentMenu(null); showToast('Copied'); }} className="w-full text-left px-3 py-2.5 text-sm bg-gray-100 dark:bg-gray-800 rounded-xl">📋 Copy</button>
<button onClick={async () => { const txt = (commentMenu.item.author || '') + ': ' + (commentMenu.item.text || ''); try { if (navigator.share) { await navigator.share({ text: txt, url: window.location.href }); } else { await navigator.clipboard.writeText(txt + ' ' + window.location.href); showToast('Link copied'); } } catch (e) {} setCommentMenu(null); }} className="w-full text-left px-3 py-2.5 text-sm bg-gray-100 dark:bg-gray-800 rounded-xl">↗️ Share</button>
{hiddenComments[commentMenu.item.id] ? (
<button onClick={() => { handleHideComment(commentMenu.item.id); setCommentMenu(null); }} className="w-full text-left px-3 py-2.5 text-sm bg-gray-100 dark:bg-gray-800 rounded-xl">👁️ Unhide</button>
) : (
<button onClick={() => { handleHideComment(commentMenu.item.id); setCommentMenu(null); }} className="w-full text-left px-3 py-2.5 text-sm bg-gray-100 dark:bg-gray-800 rounded-xl">🚫 Hide</button>
)}
<button onClick={() => { setReportTarget({ type: 'comment', item: commentMenu.item }); setCommentMenu(null); }} className="w-full text-left px-3 py-2.5 text-sm bg-gray-100 dark:bg-gray-800 rounded-xl">⚠️ Report comment</button>
<button onClick={() => setCommentMenu(null)} className="w-full text-center py-2 text-sm font-bold">Cancel</button>
</div>
</div>
)}
{reportTarget && (
<div className="fixed inset-0 z-50 bg-black/60 flex items-end justify-center" onClick={() => setReportTarget(null)}>
<div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-t-2xl p-4 space-y-2 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
<p className="font-bold text-center">Report</p>
<p className="text-sm font-bold">Why are you reporting this {reportTarget.type === 'post' ? 'post' : 'comment'}?</p>
<p className="text-xs text-gray-500">If someone is in immediate danger, get help before reporting. Don't wait.</p>
{REPORT_REASONS.map((r) => (
<button key={r} onClick={() => { setReportTarget(null); showToast('Thanks. We have received your report.'); }} className="w-full flex justify-between items-center text-left px-3 py-2.5 text-sm bg-gray-100 dark:bg-gray-800 rounded-xl"><span>{r}</span><span>›</span></button>
))}
<button onClick={() => setReportTarget(null)} className="w-full text-center py-2 text-sm font-bold">Cancel</button>
</div>
</div>
)}  
  <div className="flex gap-2">
<input value={commentText[p.id] || ''} onChange={(e) => setCommentText({ ...commentText, [p.id]: e.target.value })} placeholder="Write a comment..." className="flex-1 p-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-sm" />
<button onClick={() => handleAddComment(p.id)} className="px-3 py-2 bg-purple-600 text-white rounded-lg text-sm">Send</button>
</div>
</div>
  }
</div>
))}
</div>
)}

        {/* GROUPS */}
        {activeView === 'groups' && (
          <div className="space-y-3">
            <button onClick={() => setShowGroupForm(!showGroupForm)} className="w-full bg-purple-600 text-white py-3 rounded-xl font-semibold flex items-center justify-center gap-2"><Plus size={16} /> Create Group</button>
            {showGroupForm && (<div className="bg-white dark:bg-gray-900 p-4 rounded-xl space-y-2"><input value={newGroupName} onChange={(e) => setNewGroupName(e.target.value)} placeholder="Group name..." className="w-full p-3 rounded-lg border outline-none dark:bg-gray-800" /><button onClick={handleCreateGroup} className="w-full bg-purple-600 text-white py-2 rounded-lg">Create</button></div>)}
            {filteredGroups.length === 0 && <div className="bg-white dark:bg-gray-900 p-8 rounded-xl text-center"><p className="font-bold">No groups yet</p><p className="text-sm text-gray-500">Create your first group above!</p></div>}
            {filteredGroups.map((g) => (<div key={g.id} className="bg-white dark:bg-gray-900 p-4 rounded-xl flex justify-between"><div><p className="font-bold">{g.name}</p><p className="text-xs text-gray-400">{g.members} members</p></div><button onClick={() => showToast('Joined ' + g.name)} className="bg-purple-600 text-white px-4 py-1 rounded-full text-sm">Join</button></div>))}
          </div>
        )}

        {/* MESSAGES */}
        {activeView === 'messages' && (
          <div className="bg-white dark:bg-gray-900 p-4 rounded-xl space-y-3">
            <div className="space-y-2 min-h-[40vh]">{messages.map((m) => (<div key={m.id} className={`p-3 rounded-xl max-w-[80%] ${m.from === 'You' ? 'bg-purple-600 text-white ml-auto' : 'bg-gray-100 dark:bg-gray-800'}`}><p className="text-xs font-bold">{m.from}</p><p className="text-sm">{m.text}</p></div>))}</div>
            <div className="flex gap-2"><input value={newMessage} onChange={(e) => setNewMessage(e.target.value)} placeholder="Type a message..." className="flex-1 p-3 rounded-lg border outline-none dark:bg-gray-800" /><button onClick={handleSendMessage} className="bg-purple-600 text-white px-4 rounded-lg">Send</button></div>
          </div>
        )}

        {/* NOTIFICATIONS - NOW CLICKABLE */}
        {activeView === 'notifications' && (
          <div className="space-y-3">
            <p className="font-bold">Notifications</p>
            {notifications.length === 0 && <div className="bg-white dark:bg-gray-900 p-8 rounded-xl text-center"><p>No notifications</p></div>}
            {notifications.map((n) => (
              <div key={n.id} onClick={() => setNotifications(notifications.map((x) => x.id === n.id ? { ...x, read: true } : x))} className={`p-4 rounded-xl border cursor-pointer ${n.read ? 'bg-white dark:bg-gray-900' : 'bg-purple-50 dark:bg-purple-900/20'}`}>
                <p className="text-sm">{n.text}</p><p className="text-xs text-gray-400">{n.time} {n.read ? '• Read' : '• New - tap to mark read'}</p>
              </div>
            ))}
            <button onClick={() => setNotifications([])} className="w-full bg-gray-100 dark:bg-gray-800 py-2 rounded-xl text-sm">Clear all</button>
          </div>
        )}

        {/* AI STUDIO - BACK AGAIN */}
        {activeView === 'studio' && (
          <div className="bg-white dark:bg-gray-900 p-6 rounded-xl space-y-3">
            <p className="font-bold text-lg">✨ Zenith Live AI Studio</p>
            <p className="text-sm text-gray-500">Create AI captions, AI cover ideas, and AI song ideas for your posts.</p>
            <textarea value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} placeholder="Describe your post... e.g. Church flyer, happy vibe" className="w-full p-3 rounded-lg border outline-none dark:bg-gray-800 min-h-[80px]" />
            <button onClick={handleAiGenerate} className="w-full bg-purple-600 text-white py-3 rounded-xl font-semibold">Generate AI Caption</button>
            {aiOutput && (<div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-xl"><p className="text-sm">{aiOutput}</p><button onClick={() => { navigator.clipboard?.writeText(aiOutput); setNewPost(aiOutput); setActiveView('feed'); setShowComposer(true); showToast('Caption copied to composer!'); }} className="mt-2 bg-purple-600 text-white px-4 py-2 rounded-lg text-sm">Use in Post →</button></div>)}
            <button onClick={() => showToast('AI Studio: Cover idea ready — use it as your post image!')} className="w-full bg-gray-100 dark:bg-gray-800 py-3 rounded-xl">Generate AI Cover Idea</button>
          </div>
        )}

        {/* PROFILE */}
        {activeView === 'profile' && (
          <div className="bg-white dark:bg-gray-900 p-6 rounded-xl text-center space-y-2">
            <div className="w-20 h-20 bg-purple-600 rounded-full mx-auto flex items-center justify-center text-white text-2xl font-bold">{(user?.email?.[0] || 'Z').toUpperCase()}</div>
            <p className="font-bold">{user?.email || 'Guest'}</p>
            <p className="text-sm text-gray-500">{posts.length} posts • {groups.length} groups</p>
            <button onClick={() => setActiveView('feed')} className="w-full bg-purple-600 text-white py-2 rounded-xl text-sm">← Back to Feed</button>
          </div>
        )}
      </div>

{historyPost && (
<div className="fixed inset-0 z-50 bg-white dark:bg-gray-900 flex flex-col">
<div className="flex items-center gap-3 p-4 border-b"><button onClick={() => setHistoryPost(null)} className="text-2xl">←</button><p className="font-bold">View edit history</p></div>
<div className="p-4 space-y-4 overflow-y-auto">
<div className="border rounded-xl p-3"><p className="text-xs text-gray-500">{historyPost.created_at ? new Date(historyPost.created_at).toLocaleString() : 'Recently'} • Created</p><p className="mt-2">{historyPost.content || ''}</p><p className="text-xs text-gray-500 mt-2">By {historyPost.author || 'User'}</p></div>
<div className="border rounded-xl p-3 bg-gray-50 dark:bg-gray-800"><p className="text-xs text-gray-500">Current version</p><p className="mt-2">{historyPost.content || ''}</p></div>
<p className="text-center text-sm text-gray-500">No other edits yet.</p>
</div>
</div>
)}
  </div>
  );
        }
