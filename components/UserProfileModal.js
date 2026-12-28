'use client';
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  X, BadgeCheck, Crown, MapPin, Calendar, MessageCircle, Video,
  UserPlus, UserCheck, ImageIcon, FileText, User, Heart, Loader2, Sparkles
} from 'lucide-react';

export default function UserProfileModal({
  user,
  currentUser,
  onClose,
  onOpenChat,
  onStartCall,
  onRequireAuth
}) {
  const [activeTab, setActiveTab] = useState('posts');
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [zoomImage, setZoomImage] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportCategory, setReportCategory] = useState('Fake Profile / Impersonation');
  const [reportReason, setReportReason] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportSentMsg, setReportSentMsg] = useState('');
  const handleReportUser = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      if (onRequireAuth) onRequireAuth();
      return;
    }
    setReportSubmitting(true);
    try {
      const { error } = await supabase.from('user_reports').insert({
        reporter_id: currentUser.id,
        reported_user_id: user.id,
        category: reportCategory,
        reason: reportReason.trim() || `${reportCategory} reported on ${user.full_name || 'member'}'s profile`,
        status: 'pending',
      });
      if (error) throw error;
      setReportSentMsg('✅ Report submitted to Founder Safety Team.');
      setReportReason('');
      setTimeout(() => {
        setShowReportModal(false);
        setReportSentMsg('');
      }, 1500);
    } catch (err) {
      setReportSentMsg('Could not submit report: ' + err.message);
    } finally {
      setReportSubmitting(false);
    }
  };
  
  useEffect(() => {
    if (!user?.id) return;
    fetchUserProfileData();
  }, [user?.id, currentUser?.id]);

  const fetchUserProfileData = async () => {
    setLoadingPosts(true);
    try {
      const [postsRes, followersRes, followingRes] = await Promise.all([
        supabase.from('posts').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(30),
        supabase.from('follows').select('id', { count: 'exact', head: true }).eq('following_id', user.id),
        supabase.from('follows').select('id', { count: 'exact', head: true }).eq('follower_id', user.id)
      ]);
      setPosts(postsRes.data || []);
      setFollowersCount(followersRes.count || 0);
      setFollowingCount(followingRes.count || 0);

      if (currentUser?.id && currentUser.id !== user.id) {
        const { data: followRow } = await supabase
          .from('follows')
          .select('id')
          .eq('follower_id', currentUser.id)
          .eq('following_id', user.id)
          .maybeSingle();
        setIsFollowing(!!followRow);
      } else {
        setIsFollowing(false);
      }
    } catch (err) {
      console.error('Error loading user profile:', err);
    } finally {
      setLoadingPosts(false);
    }
  };

  const handleToggleFollow = async () => {
    if (!currentUser) {
      if (onRequireAuth) onRequireAuth();
      return;
    }
    if (currentUser.id === user.id || followLoading) return;
    setFollowLoading(true);
    try {
      if (isFollowing) {
        const { error } = await supabase.from('follows').delete().eq('follower_id', currentUser.id).eq('following_id', user.id);
        if (!error) {
          setIsFollowing(false);
          setFollowersCount((c) => Math.max(0, c - 1));
        }
      } else {
        const { error } = await supabase.from('follows').insert({ follower_id: currentUser.id, following_id: user.id });
        if (!error) {
          setIsFollowing(true);
          setFollowersCount((c) => c + 1);
        }
      }
    } catch (err) {
      console.error('Follow toggle error:', err);
    } finally {
      setFollowLoading(false);
    }
  };

  if (!user) return null;
  const isOwnProfile = currentUser?.id === user.id;
  const photoPosts = posts.filter((p) => p.media_url && p.media_type !== 'video');
    return (
    <div className="fixed inset-0 z-50 bg-[#06060C]/95 backdrop-blur-md overflow-y-auto">
      <div className="max-w-lg mx-auto min-h-screen pb-24">
        <div className="sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-[#06060C]/90 backdrop-blur-md border-b border-amber-500/20">
          <div className="flex items-center gap-2 truncate">
            <h2 className="font-black text-sm text-amber-400 truncate">{user.full_name || 'Zenith Member'}</h2>
            {user.is_verified && <BadgeCheck className="w-4 h-4 text-sky-400 shrink-0" />}
            {user.is_vip && <Crown className="w-4 h-4 text-amber-400 shrink-0" />}
          </div>
          <button onClick={onClose} className="p-2 rounded-full bg-[#121224] border border-amber-500/30 text-amber-300 hover:bg-amber-500/20">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="zenith-card rounded-b-3xl overflow-hidden border-t-0">
          <div onClick={() => user.cover_photo_url && setZoomImage(user.cover_photo_url)} className="relative h-44 bg-gradient-to-r from-amber-500/30 via-yellow-500/20 to-purple-600/30 cursor-pointer">
            {user.cover_photo_url ? (
              <img src={user.cover_photo_url} alt="Cover" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <span className="text-[11px] font-extrabold tracking-widest text-amber-300/60">ZENITH LIVE • GLOBAL CONNECT</span>
              </div>
            )}
            <span className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-black ${user.is_vip ? 'zenith-gold text-black' : 'bg-black/70 text-slate-200 border border-slate-700'}`}>
              {user.is_vip ? 'ROYAL VIP' : 'MEMBER'}
            </span>
          </div>

          <div className="px-4 pb-5 -mt-12 relative">
            <div className="flex items-end justify-between">
              <div onClick={() => user.avatar_url && setZoomImage(user.avatar_url)} className="relative w-24 h-24 cursor-pointer">
                {user.avatar_url ? (
                  <img src={user.avatar_url} alt={user.full_name} className="w-24 h-24 rounded-full object-cover border-4 border-[#06060C] shadow-[0_0_20px_rgba(251,191,36,0.45)]" />
                ) : (
                  <div className="w-24 h-24 rounded-full bg-slate-800 border-4 border-[#06060C] flex items-center justify-center text-3xl font-black text-amber-400">
                    {(user.full_name || 'Z')[0]}
                  </div>
                )}
                {user.is_online && <span className="absolute bottom-1 right-1 w-4 h-4 rounded-full border-2 border-[#06060C] bg-emerald-400" />}
              </div>
              {user.is_online && (
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-extrabold">● Online Now</span>
              )}
            </div>

            <div className="mt-3 space-y-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="text-xl font-black text-amber-400">{user.full_name || 'Zenith Member'}{user.age ? `, ${user.age}` : ''}</h1>
                {user.is_verified && <BadgeCheck className="w-5 h-5 text-sky-400" />}
                {user.is_vip && <Crown className="w-5 h-5 text-amber-400" />}
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-400 flex-wrap">
                {user.country && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-amber-400" />{user.country}</span>}
                {user.gender && <span className="flex items-center gap-1"><Sparkles className="w-3.5 h-3.5 text-purple-400" />{user.gender}</span>}
              </div>
              {user.bio && <p className="text-xs text-slate-200 pt-1.5 whitespace-pre-line leading-relaxed">{user.bio}</p>}
            </div>

            <div className="grid grid-cols-3 gap-2 mt-4 py-2.5 px-3 rounded-2xl bg-[#06060C]/80 border border-amber-500/20 text-center">
              <div>
                <p className="text-sm font-black text-white">{followersCount}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Followers</p>
              </div>
              <div className="border-x border-slate-800">
                <p className="text-sm font-black text-white">{followingCount}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Following</p>
              </div>
              <div>
                <p className="text-sm font-black text-amber-400">{posts.length}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Posts</p>
              </div>
            </div>

            {!isOwnProfile && (
              <>
              <div className="grid grid-cols-3 gap-2 mt-4">
                <button
                  onClick={handleToggleFollow}
                  disabled={followLoading}
                  className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${isFollowing ? 'bg-slate-800 border border-amber-500/40 text-amber-300' : 'zenith-gold text-black shadow-lg shadow-amber-500/20'}`}
                >
                  {followLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : isFollowing ? <><UserCheck className="w-4 h-4" />Following</> : <><UserPlus className="w-4 h-4" />Follow</>}
                </button>
                <button
                  onClick={() => { onClose(); if (onOpenChat) onOpenChat(user); }}
                  className="py-2.5 px-3 rounded-xl bg-sky-500/20 border border-sky-500/30 text-sky-300 hover:bg-sky-500/30 text-xs font-extrabold flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" />Message
                </button>
                <button
                  onClick={() => { onClose(); if (onStartCall) onStartCall(user, 'video'); }}
                  className="py-2.5 px-3 rounded-xl zenith-royal text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                >
                  <Video className="w-4 h-4" />Call
                </button>
              </div>
                                 <button
                type="button"
                onClick={() => {
                  if (!currentUser) { if (onRequireAuth) onRequireAuth(); return; }
                  setShowReportModal(true);
                }}
                className="w-full mt-2 py-2 rounded-xl bg-rose-950/50 border border-rose-500/30 text-rose-300 hover:bg-rose-900/50 text-xs font-extrabold flex items-center justify-center gap-1.5"
              >
                🚩 Report User
              </button> 
              </>
            )}
          </div>
        </div>

        <div className="px-4 mt-4 space-y-4">
          <div className="grid grid-cols-3 gap-1.5 bg-[#10101e] p-1 rounded-2xl border border-amber-500/20">
            <button onClick={() => setActiveTab('posts')} className={`py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 ${activeTab === 'posts' ? 'zenith-gold text-black' : 'text-slate-400'}`}>
              <FileText className="w-3.5 h-3.5" />Posts ({posts.length})
            </button>
            <button onClick={() => setActiveTab('photos')} className={`py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 ${activeTab === 'photos' ? 'zenith-gold text-black' : 'text-slate-400'}`}>
              <ImageIcon className="w-3.5 h-3.5" />Photos ({photoPosts.length})
            </button>
            <button onClick={() => setActiveTab('about')} className={`py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 ${activeTab === 'about' ? 'zenith-gold text-black' : 'text-slate-400'}`}>
              <User className="w-3.5 h-3.5" />About
            </button>
          </div>

          {activeTab === 'posts' && (
            <div className="space-y-3">
              {loadingPosts ? (
                <div className="zenith-card rounded-2xl p-8 flex items-center justify-center gap-2 text-xs text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin text-amber-400" />Loading posts...
                </div>
              ) : posts.length === 0 ? (
                <div className="zenith-card rounded-2xl p-6 text-center text-xs text-slate-400">
                  {user.full_name || 'This member'} has not shared any posts yet.
                </div>
              ) : (
                posts.map((post) => (
                  <div key={post.id} className="zenith-card rounded-2xl p-3.5 space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      {user.avatar_url ? (
                        <img src={user.avatar_url} alt="" className="w-9 h-9 rounded-full object-cover border border-amber-500/40" />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-xs font-black text-amber-400">{(user.full_name || 'Z')[0]}</div>
                      )}
                      <div>
                        <div className="flex items-center gap-1">
                          <p className="text-xs font-extrabold text-white">{user.full_name || 'Zenith Member'}</p>
                          {user.is_verified && <BadgeCheck className="w-3.5 h-3.5 text-sky-400" />}
                        </div>
                        <p className="text-[10px] text-slate-400">
                          {post.created_at ? new Date(post.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Recent'}
                        </p>
                      </div>
                    </div>
                    {post.caption && <p className="text-xs text-slate-200 whitespace-pre-line">{post.caption}</p>}
                    {post.media_url && (
                      <div className="rounded-xl overflow-hidden bg-black/50 border border-slate-800">
                        {post.media_type === 'video' ? (
                          <video src={post.media_url} controls className="w-full max-h-80 object-cover" />
                        ) : (
                                                  <img src={post.media_url} alt="Post" onClick={() => setZoomImage(post.media_url)} className="w-full max-h-80 object-cover cursor-pointer" />
                        )}
                      </div>
                    )}
                    <div className="flex items-center gap-4 pt-1 text-[11px] text-slate-400 border-t border-slate-800/80">
                      <span className="flex items-center gap-1 text-rose-400 font-bold"><Heart className="w-3.5 h-3.5" />{post.likes_count || 0} Likes</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'photos' && (
            <div>
              {loadingPosts ? (
                <div className="zenith-card rounded-2xl p-6 text-center text-xs text-slate-400">Loading photos...</div>
              ) : photoPosts.length === 0 ? (
                <div className="zenith-card rounded-2xl p-6 text-center text-xs text-slate-400">No photos uploaded yet.</div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {photoPosts.map((p) => (
                    <div key={p.id} onClick={() => setZoomImage(p.media_url)} className="aspect-square rounded-xl overflow-hidden bg-slate-900 border border-amber-500/20 cursor-pointer">
                      <img src={p.media_url} alt="" className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'about' && (
            <div className="zenith-card rounded-2xl p-4 space-y-3 text-xs">
              <h3 className="font-extrabold text-amber-400 text-sm">Profile Details</h3>
              {user.bio && (
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Bio</p>
                  <p className="text-slate-200 mt-0.5 whitespace-pre-line">{user.bio}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Country</p>
                  <p className="text-slate-200 mt-0.5 flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-amber-400" />{user.country || 'Global'}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Age</p>
                  <p className="text-slate-200 mt-0.5 flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-amber-400" />{user.age ? `${user.age} years old` : '18+ Verified'}</p>
                </div>
              </div>
              {user.created_at && (
                <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                  Member since {new Date(user.created_at).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {zoomImage && (
        <div onClick={() => setZoomImage(null)} className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4">
          <button onClick={() => setZoomImage(null)} className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white"><X className="w-5 h-5" /></button>
          <img src={zoomImage} alt="Full view" className="max-w-full max-h-full object-contain rounded-xl" />
        </div>
      )}
      {showReportModal && (
        <div onClick={() => setShowReportModal(false)} className="fixed inset-0 z-50 bg-black/85 backdrop-blur flex items-center justify-center p-4">
          <form onSubmit={handleReportUser} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[#10101e] border border-rose-500/40 rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-rose-400 text-sm">🚩 Report {user.full_name || 'Member'}</h3>
              <button type="button" onClick={() => setShowReportModal(false)} className="p-1.5 rounded-full bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-slate-400">Help keep Zenith Live safe globally. Reports go directly to the Founder Safety Team.</p>
            {reportSentMsg && <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold">{reportSentMsg}</div>}
            <select
              value={reportCategory}
              onChange={(e) => setReportCategory(e.target.value)}
              className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white"
            >
              <option value="Fake Profile / Impersonation">Fake Profile / Impersonation</option>
              <option value="Underage / Minor (Under 18)">Underage / Minor (Under 18)</option>
              <option value="Scam / Asking for Money">Scam / Asking for Money</option>
              <option value="Nudity / Explicit Content">Nudity / Explicit Content</option>
              <option value="Harassment / Hate Speech">Harassment / Hate Speech</option>
              <option value="Spam / External Solicitation">Spam / External Solicitation</option>
            </select>
            <textarea
              rows={3}
              placeholder="Add extra details (optional)..."
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white"
            />
            <div className="flex gap-2">
              <button type="button" onClick={() => setShowReportModal(false)} className="flex-1 py-2.5 rounded-xl bg-slate-800 text-xs font-bold">
                Cancel
              </button>
              <button type="submit" disabled={reportSubmitting} className="flex-1 py-2.5 rounded-xl bg-rose-600 text-xs font-extrabold text-white">
                {reportSubmitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        </div>
      )}
      
    </div>
  );
}
