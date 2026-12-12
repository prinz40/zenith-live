import React, { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '../supabaseClient';
import {
  Home, Search, Users, MessageCircle, Bell, Plus, X,
  Heart, MessageSquare, Share2, MoreHorizontal, Image as ImageIcon,
  Music, Video, Send, LogOut, ChevronLeft, Camera, Trash2, Edit3,
  Flag, Eye, EyeOff, Reply, Copy, Check, UserPlus, UserMinus, Grid
} from 'lucide-react';

// ---------- FACEBOOK-LIKE MENU (separate component, can't break posts) ----------
function FacebookMenu({ type, item, onClose, onAction }) {
  const reactions = ['❤️', '😂', '😮', '😢', '😡', '👍'];
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="bg-white dark:bg-gray-900 w-full max-w-md rounded-t-2xl p-4 space-y-3 max-h-[80vh] overflow-y-auto">
        <div className="flex justify-between items-center">
          <p className="text-sm text-gray-500">React to this {type}</p>
          <button onClick={onClose}><X size={20} /></button>
        </div>
        <div className="flex justify-between bg-gray-50 dark:bg-gray-800 p-3 rounded-xl">
          {reactions.map((e) => (
            <button key={e} onClick={() => onAction('react', e)} className="text-2xl hover:scale-125 transition">{e}</button>
          ))}
        </div>
        <button onClick={() => onAction('reply')} className="w-full text-left flex items-center gap-2 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800"><Reply size={18} /> Reply</button>
        <button onClick={() => onAction('like')} className="w-full text-left flex items-center gap-2 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800"><Heart size={18} /> Like</button>
        <button onClick={() => onAction('copy')} className="w-full text-left flex items-center gap-2 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800"><Copy size={18} /> Copy</button>
        <button onClick={() => onAction('share')} className="w-full text-left flex items-center gap-2 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800"><Share2 size={18} /> Share</button>
        <button onClick={() => onAction('history')} className="w-full text-left flex items-center gap-2 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800"><Eye size={18} /> View Edit History</button>
        <button onClick={() => onAction('hide')} className="w-full text-left flex items-center gap-2 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800"><EyeOff size={18} /> Toggle Hide</button>
        <button onClick={() => onAction('edit')} className="w-full text-left flex items-center gap-2 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800"><Edit3 size={18} /> Edit</button>
        <button onClick={() => onAction('report')} className="w-full text-left flex items-center gap-2 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 text-orange-600"><Flag size={18} /> Report</button>
        <button onClick={() => onAction('delete')} className="w-full text-left flex items-center gap-2 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 text-red-600"><Trash2 size={18} /> Delete</button>
        <button onClick={onClose} className="w-full bg-gray-100 dark:bg-gray-800 py-3 rounded-xl font-semibold">Cancel</button>
      </div>
    </div>
  );
}

export default function SocialHub({ currentUser, setCurrentUser, setActiveTab, setViewingProfile }) {
  const [activeView, setActiveView] = useState('feed');
  const [posts, setPosts] = useState([]);
  const [groups, setGroups] = useState([]);
  const [users, setUsers] = useState([]);
  const [commentsMap, setCommentsMap] = useState({});
  const [showCommentsFor, setShowCommentsFor] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [postText, setPostText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [fullscreenImg, setFullscreenImg] = useState(null);
  const [songLink, setSongLink] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaType, setMediaType] = useState('image');
  const [replyTo, setReplyTo] = useState(null);
  const [fbMenu, setFbMenu] = useState(null);
  const [likedPosts, setLikedPosts] = useState(new Set());
  const [hiddenPosts, setHiddenPosts] = useState(new Set());
  const [editingPost, setEditingPost] = useState(null);
  const [editText, setEditText] = useState('');
  const [gallery, setGallery] = useState([]);
  const fileRef = useRef(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const loadPosts = async () => {
    const { data } = await supabase.from('posts').select('*').order('created_at', { ascending: false });
    if (data) setPosts(data);
  };
  const loadGroups = async () => {
    const { data } = await supabase.from('groups').select('*').order('created_at', { ascending: false });
    if (data) setGroups(data);
  };
  const loadUsers = async () => {
    const { data } = await supabase.from('profiles').select('*').limit(50);
    if (data) setUsers(data);
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([loadPosts(), loadGroups(), loadUsers()]);
      setLoading(false);
    };
    init();
  }, []);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!postText.trim() && !mediaUrl) return;
    const newPost = {
      id: Date.now().toString(),
      user_id: currentUser?.id,
      user_name: currentUser?.user_name || currentUser?.name || 'You',
      user_avatar: currentUser?.avatar_url || '',
      content: postText,
      media_url: mediaUrl || null,
      media_type: mediaUrl ? mediaType : null,
      song_link: songLink || null,
      likes_count: 0,
      comments_count: 0,
      created_at: new Date().toISOString(),
    };
    const { error } = await supabase.from('posts').insert([newPost]);
    if (error) setPosts([newPost, ...posts]); else await loadPosts();
    if (mediaUrl) setGallery([{ url: mediaUrl, type: mediaType, created_at: newPost.created_at }, ...gallery]);
    setPostText(''); setMediaUrl(''); setSongLink(''); setShowCreatePost(false);
    showToast('Post created');
  };

  const handleLike = (postId) => {
    const next = new Set(likedPosts);
    if (next.has(postId)) next.delete(postId); else next.add(postId);
    setLikedPosts(next);
    setPosts(posts.map((p) => p.id === postId ? { ...p, likes_count: (p.likes_count || 0) + (next.has(postId) ? 1 : -1) } : p));
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Delete this post?')) return;
    await supabase.from('posts').delete().eq('id', postId);
    setPosts(posts.filter((p) => p.id !== postId));
  };

  const handleSaveEditPost = async (postId) => {
    setPosts(posts.map((p) => p.id === postId ? { ...p, content: editText } : p));
    try { await supabase.from('posts').update({ content: editText }).eq('id', postId); } catch (err) {}
    setEditingPost(null); showToast('Post updated');
  };

  const toggleComments = (postId) => { setShowCommentsFor(showCommentsFor === postId ? null : postId); setReplyTo(null); };

  const handleAddComment = async (postId) => {
    if (!commentText.trim()) return;
    const newComment = {
      id: Date.now().toString(),
      post_id: postId,
      user_id: currentUser?.id,
      user_name: currentUser?.user_name || currentUser?.name || 'You',
      content: commentText,
      reply_to: replyTo,
      created_at: new Date().toISOString(),
    };
    const list = commentsMap[postId] || [];
    setCommentsMap({ ...commentsMap, [postId]: [...list, newComment] });
    setPosts(posts.map((p) => p.id === postId ? { ...p, comments_count: (p.comments_count || 0) + 1 } : p));
    setCommentText(''); setReplyTo(null);
    try { await supabase.from('comments').insert([newComment]); } catch (err) {}
  };

  const handleDeleteComment = (postId, commentId) => {
    const list = (commentsMap[postId] || []).filter((c) => c.id !== commentId);
    setCommentsMap({ ...commentsMap, [postId]: list });
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    const newGroup = { id: Date.now().toString(), name: groupName, description: groupDesc, members_count: 1, created_at: new Date().toISOString() };
    const { error } = await supabase.from('groups').insert([newGroup]);
    if (error) setGroups([newGroup, ...groups]); else await loadGroups();
    setGroupName(''); setGroupDesc(''); setShowCreateGroup(false); showToast('Group created');
  };

  const handleSearch = (q) => {
    setSearchQuery(q);
    if (!q.trim()) { setSearchResults([]); return; }
    const low = q.toLowerCase();
    const postHits = posts.filter((p) => (p.content || '').toLowerCase().includes(low));
    const userHits = users.filter((u) => (u.user_name || u.name || '').toLowerCase().includes(low));
    setSearchResults([...userHits, ...postHits]);
  };

  const filteredPosts = useMemo(() => {
    let list = posts.filter((p) => !hiddenPosts.has(p.id));
    if (searchQuery.trim() && activeView === 'search') list = list.filter((p) => (p.content || '').toLowerCase().includes(searchQuery.toLowerCase()));
    return list;
  }, [posts, searchQuery, activeView, hiddenPosts]);

  const handleLogout = async () => { await supabase.auth.signOut(); setCurrentUser(null); };

  const handleFbAction = (action, value) => {
    if (!fbMenu) return;
    const item = fbMenu.item;
    if (action === 'react') showToast(`You reacted ${value}`);
    if (action === 'copy') { navigator.clipboard?.writeText(item.content || ''); showToast('Copied'); }
    if (action === 'share') { navigator.clipboard?.writeText(item.content || ''); showToast('Share link copied'); }
    if (action === 'like' && fbMenu.type === 'post') handleLike(item.id);
    if (action === 'like' && fbMenu.type === 'comment') showToast('Liked comment');
    if (action === 'reply' && fbMenu.type === 'comment') { setReplyTo(item.id); setShowCommentsFor(item.postId); }
    if (action === 'reply' && fbMenu.type === 'post') { setShowCommentsFor(item.id); }
    if (action === 'history') showToast('No edit history yet - this is the first version');
    if (action === 'hide' && fbMenu.type === 'post') { const n = new Set(hiddenPosts); n.add(item.id); setHiddenPosts(n); showToast('Post hidden'); }
    if (action === 'edit' && fbMenu.type === 'post') { setEditingPost(item.id); setEditText(item.content || ''); }
    if (action === 'edit' && fbMenu.type === 'comment') showToast('Comment edit coming in next update');
    if (action === 'report') showToast('Reported, thank you');
    if (action === 'delete' && fbMenu.type === 'post') handleDeletePost(item.id);
    if (action === 'delete' && fbMenu.type === 'comment') handleDeleteComment(item.postId, item.id);
    setFbMenu(null);
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950"><p className="text-gray-500">Loading Zenith...</p></div>;
    }
    return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 pb-24">
      {toast && (<div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-black text-white text-sm px-4 py-2 rounded-full shadow-lg">{toast}</div>)}
      <div className="sticky top-0 z-40 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-bold text-purple-600">Zenith</h1>
          <div className="flex items-center gap-2">
            <button onClick={() => setActiveView('search')} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"><Search size={20} /></button>
            <button onClick={() => setActiveView('notifications')} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"><Bell size={20} /></button>
            <button onClick={handleLogout} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"><LogOut size={20} /></button>
          </div>
        </div>
        <div className="max-w-2xl mx-auto flex gap-2 mt-3 overflow-x-auto">
          {[
            { id: 'feed', label: 'Feed', icon: Home },
            { id: 'groups', label: 'Groups', icon: Users },
            { id: 'messages', label: 'Messages', icon: MessageCircle },
            { id: 'profile', label: 'Profile', icon: Camera },
          ].map((t) => (
            <button key={t.id} onClick={() => setActiveView(t.id)} className={`flex items-center gap-1 px-4 py-2 rounded-full text-sm whitespace-nowrap ${activeView === t.id ? 'bg-purple-600 text-white' : 'bg-gray-100 dark:bg-gray-800'}`}>
              <t.icon size={16} /> {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {activeView === 'search' && (
          <div className="space-y-4">
            <input value={searchQuery} onChange={(e) => handleSearch(e.target.value)} placeholder="Search people, posts..." className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 outline-none" />
            {searchResults.map((r) => (
              <div key={r.id} className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-100 dark:border-gray-800">
                <p className="font-semibold">{r.user_name || r.name || 'User'}</p>
                <p className="text-sm text-gray-600 dark:text-gray-300">{r.content || r.bio || ''}</p>
              </div>
            ))}
            {searchQuery && searchResults.length === 0 && <p className="text-sm text-gray-500 text-center">No results for “{searchQuery}”</p>}
          </div>
        )}

        {activeView === 'feed' && (
          <div className="space-y-4">
            <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-100 dark:border-gray-800">
              <div className="flex gap-3">
                <div className="w-10 h-10 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold">{(currentUser?.user_name || 'Y').slice(0, 1).toUpperCase()}</div>
                <button onClick={() => setShowCreatePost(true)} className="flex-1 text-left bg-gray-100 dark:bg-gray-800 rounded-full px-4 text-gray-500 text-sm">What&apos;s on your mind?</button>
              </div>
              <div className="flex gap-2 mt-3">
                <button onClick={() => { setMediaType('image'); setShowCreatePost(true); }} className="flex items-center gap-1 text-sm bg-gray-100 dark:bg-gray-800 px-3 py-2 rounded-full"><ImageIcon size={16} /> Photo</button>
                <button onClick={() => { setMediaType('video'); setShowCreatePost(true); }} className="flex items-center gap-1 text-sm bg-gray-100 dark:bg-gray-800 px-3 py-2 rounded-full"><Video size={16} /> Video</button>
                <button onClick={() => setShowCreatePost(true)} className="flex items-center gap-1 text-sm bg-gray-100 dark:bg-gray-800 px-3 py-2 rounded-full"><Music size={16} /> Song</button>
              </div>
            </div>

            {showCreatePost && (
              <form onSubmit={handleCreatePost} className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-100 dark:border-gray-800 space-y-3">
                <div className="flex justify-between items-center">
                  <p className="font-bold">Create Post</p>
                  <button type="button" onClick={() => setShowCreatePost(false)}><X size={20} /></button>
                </div>
                <textarea value={postText} onChange={(e) => setPostText(e.target.value)} placeholder="Share something..." className="w-full p-3 rounded-lg border outline-none dark:bg-gray-800 min-h-[100px]" />
                <input value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)} placeholder="Media URL (optional - paste image/video link)" className="w-full p-3 rounded-lg border outline-none dark:bg-gray-800" />
                <input value={songLink} onChange={(e) => setSongLink(e.target.value)} placeholder="Song link (optional)" className="w-full p-3 rounded-lg border outline-none dark:bg-gray-800" />
                <div className="flex gap-2">
                  <button type="button" onClick={() => fileRef.current?.click()} className="flex-1 bg-gray-100 dark:bg-gray-800 py-2 rounded-lg text-sm">Choose from Gallery</button>
                  <input ref={fileRef} type="file" accept="image/*,video/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { const url = URL.createObjectURL(f); setMediaUrl(url); setMediaType(f.type.startsWith('video') ? 'video' : 'image'); } }} />
                  <button type="button" onClick={() => { setMediaUrl(''); setSongLink(''); }} className="px-3 bg-gray-100 dark:bg-gray-800 py-2 rounded-lg text-sm">Clear</button>
                </div>
                {mediaUrl && (
                  <div className="rounded-xl overflow-hidden">
                    {mediaType === 'video' ? <video src={mediaUrl} controls className="w-full" /> : <img src={mediaUrl} alt="Preview" className="w-full" />}
                  </div>
                )}
                <button type="submit" className="w-full bg-purple-600 text-white py-3 rounded-xl font-semibold">Post</button>
              </form>
            )}

            {gallery.length > 0 && (
              <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-100 dark:border-gray-800">
                <p className="font-bold flex items-center gap-2 mb-3"><Grid size={18} /> Gallery</p>
                <div className="grid grid-cols-3 gap-2">
                  {gallery.map((g, i) => (
                    <div key={i} onClick={() => setFullscreenImg(g.url)} className="aspect-square rounded-lg overflow-hidden cursor-pointer bg-gray-100">
                      {g.type === 'video' ? <video src={g.url} className="w-full h-full object-cover" /> : <img src={g.url} alt="" className="w-full h-full object-cover" />}
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="space-y-4">
              {filteredPosts.length === 0 && <p className="text-center text-sm text-gray-500 py-8">No posts yet. Be the first to post!</p>}
              {filteredPosts.map((p) => {
                const postComments = commentsMap[p.id] || [];
                const isLiked = likedPosts.has(p.id);
                return (
                  <div key={p.id} className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-100 dark:border-gray-800">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-900 flex items-center justify-center font-bold">{(p.user_name || 'U').slice(0, 1).toUpperCase()}</div>
                        <div>
                          <p className="font-semibold text-sm">{p.user_name || 'User'}</p>
                          <p className="text-xs text-gray-400">{new Date(p.created_at).toLocaleString()}</p>
                        </div>
                      </div>
                      <button onClick={() => setFbMenu({ type: 'post', item: p })} className="p-2"><MoreHorizontal size={18} /></button>
                    </div>

                    {editingPost === p.id ? (
                      <div className="mt-3 space-y-2">
                        <textarea value={editText} onChange={(e) => setEditText(e.target.value)} className="w-full p-3 rounded-lg border outline-none dark:bg-gray-800" />
                        <div className="flex gap-2">
                          <button onClick={() => handleSaveEditPost(p.id)} className="flex-1 bg-purple-600 text-white py-2 rounded-lg">Save</button>
                          <button onClick={() => setEditingPost(null)} className="flex-1 bg-gray-100 dark:bg-gray-800 py-2 rounded-lg">Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        {p.content && <p className="text-sm text-gray-800 dark:text-gray-100 mt-3 whitespace-pre-wrap">{p.content}</p>}
                        {p.song_link && <a href={p.song_link} target="_blank" rel="noreferrer" className="block text-sm text-purple-600 mt-2">🎵 Listen to song</a>}
                        {p.media_url && p.media_type === 'image' && <img src={p.media_url} alt="" onClick={() => setFullscreenImg(p.media_url)} className="w-full rounded-xl mt-3 cursor-pointer" />}
                        {p.media_url && p.media_type === 'video' && <video src={p.media_url} controls className="w-full rounded-xl mt-3" />}
                      </div>
                    )}

                    <div className="flex items-center gap-4 pt-3 border-t border-gray-100 dark:border-gray-800 mt-3">
                      <button onClick={() => handleLike(p.id)} className={`flex items-center gap-1 text-sm ${isLiked ? 'text-red-500' : 'text-gray-500'}`}><Heart size={18} fill={isLiked ? 'currentColor' : 'none'} /> {p.likes_count || 0}</button>
                      <button onClick={() => toggleComments(p.id)} className="flex items-center gap-1 text-sm text-gray-500"><MessageSquare size={18} /> {p.comments_count || postComments.length}</button>
                      <button onClick={() => setFbMenu({ type: 'post', item: p })} className="flex items-center gap-1 text-sm text-gray-500"><Share2 size={18} /> Share</button>
                    </div>

                    {showCommentsFor === p.id && (
                      <div className="mt-3 space-y-3 border-t border-gray-100 dark:border-gray-800 pt-3">
                        {postComments.length === 0 && <p className="text-xs text-gray-400">No comments yet - be the first!</p>}
                        {postComments.map((c) => (
                          <div key={c.id} className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">
                            <div className="flex justify-between items-center">
                              <p className="text-sm font-semibold">{c.user_name}</p>
                              <button onClick={() => setFbMenu({ type: 'comment', item: { ...c, postId: p.id } })} className="text-xs bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded-full">••• Menu</button>
                            </div>
                            <p className="text-sm mt-1">{c.content}</p>
                            <button onClick={() => setReplyTo(c.id)} className="text-xs text-purple-600 mt-1 flex items-center gap-1"><Reply size={12} /> Reply</button>
                            {postComments.filter((r) => r.reply_to === c.id).map((r) => (
                              <div key={r.id} className="ml-4 mt-2 bg-white dark:bg-gray-900 p-2 rounded-lg">
                                <p className="text-xs font-semibold">{r.user_name}</p>
                                <p className="text-xs">{r.content}</p>
                              </div>
                            ))}
                          </div>
                        ))}
                        <div className="flex gap-2">
                          <input value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder={replyTo ? 'Replying...' : 'Write a comment...'} className="flex-1 p-3 rounded-full border outline-none dark:bg-gray-800 text-sm" />
                          <button onClick={() => handleAddComment(p.id)} className="bg-purple-600 text-white px-4 rounded-full"><Send size={18} /></button>
                        </div>
                        {replyTo && <button onClick={() => setReplyTo(null)} className="text-xs text-gray-500">Cancel reply</button>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {activeView === 'groups' && (
          <div className="space-y-4">
            <button onClick={() => setShowCreateGroup(true)} className="w-full bg-purple-600 text-white py-3 rounded-xl font-semibold">+ Create Group</button>
            {showCreateGroup && (
              <form onSubmit={handleCreateGroup} className="bg-white dark:bg-gray-900 p-4 rounded-xl space-y-3 border border-gray-100 dark:border-gray-800">
                <input value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="Group name" className="w-full p-3 rounded-lg border outline-none dark:bg-gray-800" />
                <textarea value={groupDesc} onChange={(e) => setGroupDesc(e.target.value)} placeholder="Description" className="w-full p-3 rounded-lg border outline-none dark:bg-gray-800" />
                <div className="flex gap-2">
                  <button type="submit" className="flex-1 bg-purple-600 text-white py-2 rounded-lg">Create</button>
                  <button type="button" onClick={() => setShowCreateGroup(false)} className="flex-1 bg-gray-100 dark:bg-gray-800 py-2 rounded-lg">Cancel</button>
                </div>
              </form>
            )}
            {groups.length === 0 && <p className="text-center text-sm text-gray-500 py-8">No groups yet. Create the first one.</p>}
            {groups.map((g) => (
              <div key={g.id} onClick={() => setSelectedGroup(g)} className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-100 dark:border-gray-800 cursor-pointer">
                <p className="font-bold">{g.name}</p>
                <p className="text-sm text-gray-500">{g.description || ''}</p>
                <p className="text-xs text-gray-400 mt-1">{g.members_count || 1} members</p>
              </div>
            ))}
            {selectedGroup && (
              <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-xl">
                <p className="font-bold">Viewing: {selectedGroup.name}</p>
                <button onClick={() => setSelectedGroup(null)} className="text-sm text-purple-600 mt-1">← Back to groups</button>
              </div>
            )}
          </div>
        )}

        {activeView === 'messages' && (
          <div className="bg-white dark:bg-gray-900 p-6 rounded-xl text-center">
            <MessageCircle size={32} className="mx-auto text-gray-300 mb-2" />
            <p className="font-semibold">Messages</p>
            <p className="text-sm text-gray-500 mt-1">Your conversations will appear here.</p>
          </div>
        )}

        {activeView === 'profile' && (
          <div className="bg-white dark:bg-gray-900 p-6 rounded-xl text-center">
            <div className="w-20 h-20 rounded-full bg-purple-600 text-white flex items-center justify-center text-2xl font-bold mx-auto">{(currentUser?.user_name || 'Y').slice(0, 1).toUpperCase()}</div>
            <p className="font-bold mt-3">{currentUser?.user_name || currentUser?.name || 'You'}</p>
            <p className="text-sm text-gray-500">{currentUser?.email || ''}</p>
            <p className="text-sm text-gray-500 mt-2">{posts.filter((p) => p.user_id === currentUser?.id).length} posts</p>
            {gallery.length > 0 && (
              <div className="mt-4">
                <p className="font-bold text-left mb-2">My Gallery</p>
                <div className="grid grid-cols-3 gap-2">
                  {gallery.map((g, i) => (
                    <div key={i} onClick={() => setFullscreenImg(g.url)} className="aspect-square rounded-lg overflow-hidden cursor-pointer bg-gray-100">
                      {g.type === 'video' ? <video src={g.url} className="w-full h-full object-cover" /> : <img src={g.url} alt="" className="w-full h-full object-cover" />}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {fullscreenImg && (
        <div onClick={() => setFullscreenImg(null)} className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
          <img src={fullscreenImg} alt="" className="max-w-full max-h-full rounded-lg" />
          <button className="absolute top-4 right-4 text-white bg-black/50 p-2 rounded-full"><X size={24} /></button>
        </div>
      )}

      {fbMenu && (
        <FacebookMenu type={fbMenu.type} item={fbMenu.item} onClose={() => setFbMenu(null)} onAction={handleFbAction} />
      )}
    </div>
  );
              }
