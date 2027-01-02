'use client';
import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { MessageCircle, Send, Mic, Square, ArrowLeft, Crown, ShieldCheck, Phone, Video, PhoneOff, MicOff, Volume2, Pause, Play, Sparkles, SwitchCamera, Loader2, Image as ImageIcon, Trash2 } from 'lucide-react';
const VoiceAudio = ({ src }) => {
  const [playing, setPlaying] = useState(false);
  const [dur, setDur] = useState(0);
  const [cur, setCur] = useState(0);
  const audioRef = useRef(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [src]);

  const togglePlay = () => {
    if (!src) return;
    if (!audioRef.current) {
      const a = new Audio(src);
      a.onloadedmetadata = () => {
        if (isFinite(a.duration) && a.duration > 0) setDur(Math.round(a.duration));
      };
      a.ontimeupdate = () => setCur(Math.round(a.currentTime));
      a.onended = () => { setPlaying(false); setCur(0); };
      a.onerror = () => setPlaying(false);
      audioRef.current = a;
    }
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      audioRef.current.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  };

  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="flex items-center gap-2 py-1">
      <button type="button" onClick={togglePlay} className="w-7 h-7 rounded-full bg-black/25 flex items-center justify-center shrink-0">
        {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
      </button>
      <div className="w-24 h-1.5 rounded-full bg-black/25 overflow-hidden">
        <div className="h-full bg-current transition-all" style={{ width: dur > 0 ? `${Math.min(100, (cur / dur) * 100)}%` : playing ? '50%' : '0%' }} />
      </div>
      <span className="text-[10px] font-bold opacity-80">{fmt(playing ? cur : dur)}</span>
    </div>
  );
};


export default function InboxHub({ currentUser, myProfile, users, selectedChatUser, setSelectedChatUser, requireVip, onStartCall , onUnreadChange }) {
  const [messages, setMessages] = useState([]);
  const [unreadMap, setUnreadMap] = useState({});
const [totalUnread, setTotalUnread] = useState(0);
const prevMsgIdsRef = useRef(new Set());
const audioCtxRef = useRef(null);

const playDing = () => {
  try {
    if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') ctx.resume();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value = 880; o.type = 'sine';
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    o.start(); o.stop(ctx.currentTime + 0.4);
  } catch(e) {}
};

const fetchUnread = async () => {
  if (!currentUser?.id) return;
  const { data } = await supabase.from('messages').select('id,sender_id').eq('receiver_id', currentUser.id).eq('is_read', false);
  if (!data) return;
  const map = {};
  data.forEach(m => { map[m.sender_id] = (map[m.sender_id] || 0) + 1; });
  setUnreadMap(map);
  setTotalUnread(data.length);
  if (typeof onUnreadChange === 'function') onUnreadChange(data.length);
};

const markChatAsRead = async (otherId) => {
  if (!currentUser?.id || !otherId) return;
  await supabase.from('messages').update({ is_read: true }).eq('receiver_id', currentUser.id).eq('sender_id', otherId).eq('is_read', false);
  setUnreadMap(prev => { const n = {...prev}; delete n[otherId]; return n; });
};
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
const [recordSecs, setRecordSecs] = useState(0);
const recordTimerRef = useRef(null);
const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const [isPausedRec, setIsPausedRec] = useState(false);
  const [pendingAudioBlob, setPendingAudioBlob] = useState(null);
  const [pendingAudioUrl, setPendingAudioUrl] = useState(null);
  const [sending, setSending] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [inboxMessage, setInboxMessage] = useState('');
  const [isBlocked, setIsBlocked] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [replyTo, setReplyTo] = useState(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const scrollRef = useRef(null);
  const imageInputRef = useRef(null);
  
// --- Chat Actions: Delete / Copy / Edit / Forward ---
const [selectedMsg, setSelectedMsg] = useState(null);
const [showMsgMenu, setShowMsgMenu] = useState(false);
const [editingMsg, setEditingMsg] = useState(null);
const [editText, setEditText] = useState('');
const [showForward, setShowForward] = useState(false);
const [showDeleteChoice, setShowDeleteChoice] = useState(false);
  const otherUsers = (users || []).filter(u => u.id !== currentUser?.id);
  // Auto-scroll: only follow if user was already at bottom
const lastChatIdRef = useRef(null);
const stickToBottomRef = useRef(true);
useEffect(() => {
  const el = scrollRef.current;
  if (!el) return;
  const chatChanged = lastChatIdRef.current !== selectedChatUser?.id;
  lastChatIdRef.current = selectedChatUser?.id;
  if (chatChanged) stickToBottomRef.current = true;
  if (stickToBottomRef.current) requestAnimationFrame(() => { el.scrollTop = el.scrollHeight; });
}, [messages, selectedChatUser?.id]);

    useEffect(() => {
  if (!currentUser) return;
  fetchUnread();
  const interval = setInterval(() => { fetchUnread(); }, 3500);
  return () => clearInterval(interval);
}, [currentUser?.id]);

useEffect(() => {
  if (!currentUser || !selectedChatUser) return;
  setMessages([]);
  setInboxMessage('');
  setPreviewImage(null);
  fetchMessages();
  const interval = setInterval(() => { fetchMessages(); fetchUnread(); }, 3500);
  return () => clearInterval(interval);
}, [currentUser?.id, selectedChatUser?.id]);

  const fetchMessages = async () => {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('id, sender_id, receiver_id, sender_name, content, image_url, audio_url, is_deleted, deleted_for, reply_to_id, reply_to_text, reply_to_sender, reply_to_image_url, created_at, is_read')
        .or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${selectedChatUser.id}),and(sender_id.eq.${selectedChatUser.id},receiver_id.eq.${currentUser.id})`)
        .order('created_at', { ascending: true })
        .limit(50);
      if (error) {
        setInboxMessage('Could not load messages: ' + error.message);
        return;
      }
      if (data) {
        const clean = data
          .filter((m) => !(Array.isArray(m.deleted_for) ? m.deleted_for : []).includes(currentUser.id))
          .map((m) => ({
            ...m,
            image_url: m.image_url && m.image_url.length > 500000 ? null : m.image_url,
            audio_url: m.audio_url && m.audio_url.length > 500000 ? null : m.audio_url,
          }));
        setMessages(clean);
        const incoming = clean.filter(m => m.receiver_id === currentUser.id && m.sender_id === selectedChatUser?.id);
const newOnes = clean.filter(m => m.receiver_id === currentUser.id && m.sender_id !== currentUser.id && !prevMsgIdsRef.current.has(m.id));
if (newOnes.length > 0) {
  if (!selectedChatUser || newOnes.some(m => m.sender_id !== selectedChatUser.id)) playDing();
  if (selectedChatUser) markChatAsRead(selectedChatUser.id);
}
prevMsgIdsRef.current = new Set(clean.map(m => m.id));
fetchUnread();
      }
    } catch (err) {
      setInboxMessage('Chat error: ' + err.message);
    }
  };

  // FREE TIER: Text Chat is FREE for everyone. No VIP check.
    const isVideoUrl = (url) => {
    if (!url) return false;
    return /\.(mp4|webm|mov|m4v|ogg|3gp)(\?|$)/i.test(url);
  };
  const notifyReceiver = async (title, body) => {
    try {
      await supabase.from('notifications').insert({
        user_id: selectedChatUser.id,
        actor_id: currentUser.id,
        type: 'message',
        title,
        body,
        link: '/inbox'
      });
    } catch (e) {}
  };
    const sendText = async (e) => {
    e.preventDefault();
    if (!currentUser || !selectedChatUser || sending) return;
    if (pendingAudioBlob) {
      setSending(true);
      try {
        const path = `voice/${currentUser.id}_${Date.now()}.webm`;
        const { error: upErr } = await supabase.storage.from('zenith-media').upload(path, pendingAudioBlob);
        if (upErr) throw new Error('Voice upload failed: ' + upErr.message);
        const { data } = supabase.storage.from('zenith-media').getPublicUrl(path);
        const senderName = myProfile?.full_name || currentUser.user_metadata?.full_name || 'Zenith Member';
        const { error: msgError } = await supabase.from('messages').insert({
          sender_id: currentUser.id,
          receiver_id: selectedChatUser.id,
          sender_name: senderName,
          audio_url: data.publicUrl,
          content: '🎤 Voice note',
          reply_to_id: replyTo?.id || null,
reply_to_text: replyTo?.content || null,
reply_to_sender: replyTo?.sender_name || null,
reply_to_image_url: replyTo?.image_url || null,
        });
        if (msgError) throw new Error('Voice message could not be saved: ' + msgError.message);
              await notifyReceiver(`🎙️ New Voice Note from ${senderName}`, 'Sent you a voice note');
        if (pendingAudioUrl) URL.revokeObjectURL(pendingAudioUrl);
        setPendingAudioBlob(null);
        setPendingAudioUrl(null);
        setInboxMessage('');
        setReplyTo(null);
      } catch (err) {
        setInboxMessage(err.message);
      } finally {
        setSending(false);
      }
      return;
    }
    if (!text.trim()) return;
    const msg = text.trim();
    setText('');
    setSending(true);
    try {
      const senderName = myProfile?.full_name || currentUser.user_metadata?.full_name || currentUser.email?.split('@')[0] || 'Zenith Member';
      const { error } = await supabase.from('messages').insert({
        sender_id: currentUser.id,
        receiver_id: selectedChatUser.id,
        sender_name: senderName,
        content: msg,
        reply_to_id: replyTo?.id || null,
reply_to_text: replyTo?.content || null,
reply_to_sender: replyTo?.sender_name || null,
reply_to_image_url: replyTo?.image_url || null,
      });
      if (error) throw new Error('Message could not be sent. Check RLS for messages: ' + error.message);
            await notifyReceiver(`💬 New Message from ${senderName}`, msg.slice(0, 80));
      setReplyTo(null);
    } catch (err) {
      setInboxMessage(err.message);
      setText(msg);
    } finally {
      setSending(false);
    }
  };
  

  // FREE TIER: Send Pictures is FREE for everyone. No VIP check.
    const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser || !selectedChatUser) return;
    const isVideo = file.type.startsWith('video/');
    setUploadingImage(true);
    try {
      const ext = file.name.split('.').pop() || (isVideo ? 'mp4' : 'jpg');
      const folder = isVideo ? 'chat-videos' : 'chat-images';
      const path = `${folder}/${currentUser.id}_${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('zenith-media').upload(path, file, {
        contentType: file.type,
        upsert: false
      });
      if (upErr) throw new Error('Media upload failed: ' + upErr.message);
      const { data } = supabase.storage.from('zenith-media').getPublicUrl(path);
      const senderName = myProfile?.full_name || currentUser.user_metadata?.full_name || 'Zenith Member';
      const label = isVideo ? '🎬 Video' : '📷 Photo';
      const { error } = await supabase.from('messages').insert({
        sender_id: currentUser.id,
        receiver_id: selectedChatUser.id,
        sender_name: senderName,
        content: label,
        image_url: data.publicUrl,
        reply_to_id: replyTo?.id || null,
reply_to_text: replyTo?.content || null,
reply_to_sender: replyTo?.sender_name || null,
reply_to_image_url: replyTo?.image_url || null,
      });
      if (error) throw new Error('Media could not be saved: ' + error.message);
      await notifyReceiver(`${label} from ${senderName}`, `Sent you a ${isVideo ? 'video' : 'photo'}`);
      setInboxMessage(`${label} sent! 🆓 FREE`);
      setReplyTo(null);
    } catch (err) {
      setInboxMessage(err.message);
    } finally {
      setUploadingImage(false);
      if (e.target) e.target.value = '';
    }
  };
      const togglePauseRec = () => {
    const rec = mediaRecorderRef.current;
    if (!rec || !recording) return;
    if (rec.state === 'recording') {
      rec.pause();
      setIsPausedRec(true);
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      setInboxMessage(`Paused at ${formatTime(recordSecs)} — Tap Play to resume or Square to review.`);
    } else if (rec.state === 'paused') {
      rec.resume();
      setIsPausedRec(false);
      recordTimerRef.current = setInterval(() => {
        setRecordSecs((prev) => {
          const n = prev + 1;
          setInboxMessage(`Recording... ${formatTime(n)} — Tap Pause or Square to review.`);
          return n;
        });
      }, 1000);
      setInboxMessage(`Recording... ${formatTime(recordSecs)} — Tap Pause or Square to review.`);
    }
  };

  const discardVoiceNote = () => {
    if (pendingAudioUrl) URL.revokeObjectURL(pendingAudioUrl);
    setPendingAudioBlob(null);
    setPendingAudioUrl(null);
    setInboxMessage('');
  };

  const toggleRecordVoice = async () => {
    if (!recording) {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Voice recording not supported on this browser. Please use Chrome.');
        discardVoiceNote();
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });

        chunksRef.current = [];
        recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
          if (blob.size === 0) {
            setInboxMessage('Voice note too short. Hold to record, then tap Square.');
            return;
          }
          const url = URL.createObjectURL(blob);
          setPendingAudioBlob(blob);
          setPendingAudioUrl(url);
          setInboxMessage('Voice note ready — Play to preview, Trash to delete, or tap Send.');
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
        setRecording(true);
        setIsPausedRec(false);
        setRecordSecs(0);
        if (recordTimerRef.current) clearInterval(recordTimerRef.current);
        recordTimerRef.current = setInterval(() => {
          setRecordSecs((prev) => {
            const n = prev + 1;
            setInboxMessage(`Recording... ${formatTime(n)} — Tap Pause or Square to review.`);
            return n;
          });
        }, 1000);
        setInboxMessage('Recording... 0:00 — Tap Pause or Square to review.');
      } catch (err) {
        setInboxMessage(err.message || 'Microphone permission denied. Allow Mic in browser settings and try again.');
      }
    } else {
      mediaRecorderRef.current?.stop();
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      setRecordSecs(0);
      setRecording(false);
      setIsPausedRec(false);
    }
  };
  

  const handleBlock = () => {
    setIsBlocked(true);
    setInboxMessage(`You blocked ${selectedChatUser.full_name}. They cannot message you in this session. Tap Unblock to resume.`);
  };

  if (!currentUser) {
    return <div className="text-center py-10 text-xs text-slate-400">Please sign in on the Profile tab to open your Inbox.</div>;
  }

  if (!selectedChatUser) {
    const otherUsers = (users || []).filter(u => u.id !== currentUser?.id);
    return (
      <div className="space-y-3">
        <h2 className="font-bold text-base flex items-center gap-2 text-amber-400"><MessageCircle className="w-5 h-5" /> Direct Messages & Voice Notes</h2>
        <p className="text-[11px] text-slate-400">Private 1-to-1 chat. <span className="text-emerald-400 font-bold">FREE for everyone — Chat + Pictures FREE.</span> Voice & Video Calls are VIP. Clean, moderated community — no explicit content allowed.</p>
        {otherUsers.length === 0 && <div className="zenith-card p-4 rounded-2xl text-center text-xs text-slate-400">No members yet. Be the first to sign up and invite friends to Zenith Live!</div>}
        {otherUsers.map((u) => (
          <div key={u.id} onClick={() => { setSelectedChatUser(u); markChatAsRead(u.id); }} className="zenith-card p-3.5 rounded-2xl flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-3">
              {u.avatar_url ? <img src={u.avatar_url} alt={u.full_name} className="w-10 h-10 rounded-full object-cover border border-amber-500/30" /> : <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center font-black text-amber-400">{(u.full_name || 'Z')[0]}</div>}
              <div>
                <p className="font-bold text-sm flex items-center gap-1">{u.full_name} {u.is_vip && <Crown className="w-3.5 h-3.5 text-amber-400" />} {u.is_verified && <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />}</p>
                <p className="text-xs text-slate-400">{u.country} • Tap to message FREE • {u.age} yrs</p>
              </div>
            </div>
  {unreadMap[u.id] > 0 && (<span className="ml-1 min-w-[20px] h-5 px-1 rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center">{unreadMap[u.id] > 99 ? '99+' : unreadMap[u.id]}</span>)}
            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-1 rounded-full font-bold">FREE CHAT</span>
          </div>
        ))}
      </div>
    );
          }
// --- Chat Actions Functions ---
const openMsgMenu = (m) => { setSelectedMsg(m); setShowMsgMenu(true); };
const closeMsgMenu = () => { setSelectedMsg(null); setShowMsgMenu(false); setShowDeleteChoice(false); };
const doCopy = async () => {
  try { await navigator.clipboard.writeText(selectedMsg?.content || ''); } catch(e) {}
  closeMsgMenu();
};
const doDeleteForEveryone = async () => {
  const { error } = await supabase.from('messages').update({ is_deleted: true, content: '🚫 This message was deleted', image_url: null, audio_url: null }).eq('id', selectedMsg.id);
setMessages(prev => prev.map(x => x.id === selectedMsg.id ? { ...x, is_deleted: true, content: '🚫 This message was deleted', image_url: null, audio_url: null } : x));
  if (error) { alert('Delete failed: ' + error.message); return; }
  
  closeMsgMenu();
};
const doDeleteForMe = async () => {
  const oldList = selectedMsg.deleted_for || [];
  const newList = [...oldList, currentUser.id];
  const { error } = await supabase.from('messages').update({ deleted_for: newList }).eq('id', selectedMsg.id);
  if (error) { alert('Delete failed: ' + error.message); return; }
  setMessages(prev => prev.filter(x => x.id !== selectedMsg.id));
  closeMsgMenu();
};
const startEdit = () => { setEditingMsg(selectedMsg); setEditText(selectedMsg.content || ''); setShowMsgMenu(false); };
const saveEdit = async () => {
  if (!editText.trim()) return;
  await supabase.from('messages').update({ content: editText, edited_at: new Date().toISOString() }).eq('id', editingMsg.id);
  setMessages(prev => prev.map(x => x.id === editingMsg.id ? { ...x, content: editText, edited_at: new Date().toISOString() } : x));
  setEditingMsg(null); setSelectedMsg(null);
};
const doForward = async (targetUser) => {
  await supabase.from('messages').insert({
    sender_id: currentUser.id, sender_name: myProfile?.full_name || currentUser.user_metadata?.full_name || 'Zenith Member',
    receiver_id: targetUser.id, content: selectedMsg.content || '',
    image_url: selectedMsg.image_url || null, audio_url: selectedMsg.audio_url || null,
  });
  setShowForward(false); closeMsgMenu();
};
return (
    <div className="space-y-3">
  
      <div className="flex items-center gap-2 border-b border-amber-500/20 pb-2">
        <button onClick={() => setSelectedChatUser(null)} className="p-1.5 rounded-xl bg-slate-900"><ArrowLeft className="w-4 h-4" /></button>
              {selectedChatUser.avatar_url ? (
              <img src={selectedChatUser.avatar_url} alt={selectedChatUser.full_name} className="w-9 h-9 rounded-full object-cover border border-amber-500/40 shrink-0" />
            ) : (
              <div className="w-9 h-9 rounded-full bg-slate-800 border border-amber-500/30 flex items-center justify-center text-xs font-black text-amber-400 shrink-0">{(selectedChatUser.full_name || 'Z')[0]}</div>
            )}
              
        <div className="flex-1">
          <h3 className="font-bold text-sm flex items-center gap-1">{selectedChatUser.full_name} {selectedChatUser.is_verified && <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />}</h3>
          <p className="text-[10px] text-emerald-400">● {selectedChatUser.country} • {selectedChatUser.age} yrs • FREE CHAT</p>
        </div>
    {/* --- ZENITH Call Pill --- */}
<div className="flex items-center gap-1 bg-slate-900/80 border border-amber-500/30 rounded-full p-1 shadow-lg shadow-amber-500/10">
              <button onClick={() => onStartCall && onStartCall(selectedChatUser, 'voice')} title="Voice Call" className="p-2 rounded-full bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/40"><Phone className="w-4 h-4" /></button>
  <div className="w-px h-5 bg-amber-500/30" />
              <button onClick={() => onStartCall && onStartCall(selectedChatUser, 'video')} title="Video Call" className="p-2 rounded-full bg-amber-500/20 text-amber-300 hover:bg-amber-500/40"><Video className="w-4 h-4" /></button>
  
</div>
        <button onClick={() => isBlocked ? setIsBlocked(false) : handleBlock()} className="text-[10px] bg-rose-600/20 text-rose-300 border border-rose-500/30 px-2 py-1 rounded-lg font-bold">
          {isBlocked ? 'Unblock' : 'Block'}
        </button>
      </div>

      {inboxMessage && <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs p-3 rounded-xl">{inboxMessage}</div>}

      <div ref={scrollRef} onScroll={(e) => { const el = e.currentTarget; stickToBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 200; }} className="h-[62vh] overflow-y-auto space-y-2 p-2 bg-[#0a0a14] rounded-2xl border border-slate-800">
        
        {showMsgMenu && selectedMsg && (
<div className="fixed inset-0 z-50 bg-black/70 flex items-end justify-center" onClick={closeMsgMenu}>
<div className="bg-slate-900 w-full max-w-md rounded-t-2xl p-4 space-y-2" onClick={(e)=>e.stopPropagation()}>
<p className="text-center text-xs text-slate-400">Message options</p>
<button onClick={() => { setReplyTo(selectedMsg); closeMsgMenu(); }} className="w-full text-left p-3 rounded-xl bg-slate-800">↩️ Reply</button>
{selectedMsg.content && <button onClick={doCopy} className="w-full text-left p-3 rounded-xl bg-slate-800">📋 Copy Text</button>}
{selectedMsg.isMine && selectedMsg.content && !selectedMsg.is_deleted && <button onClick={startEdit} className="w-full text-left p-3 rounded-xl bg-slate-800">✏️ Edit Message</button>}
<button onClick={()=>{setShowMsgMenu(false); setShowForward(true);}} className="w-full text-left p-3 rounded-xl bg-slate-800">➡️ Forward</button>
<button onClick={()=>setShowDeleteChoice(true)} className="w-full text-left p-3 rounded-xl bg-red-900/50 text-red-200">🗑️ Delete...</button>
<button onClick={closeMsgMenu} className="w-full text-center p-3 rounded-xl bg-slate-800">Cancel</button>
{showDeleteChoice && <div className="space-y-2 pt-2">
{selectedMsg.isMine && <button onClick={doDeleteForEveryone} className="w-full p-3 rounded-xl bg-red-600">Delete for Everyone</button>}
<button onClick={doDeleteForMe} className="w-full p-3 rounded-xl bg-slate-700">Delete for Me</button>
</div>}
</div></div>)}
{showForward && (
<div className="fixed inset-0 z-50 bg-black/70 flex items-end justify-center" onClick={()=>setShowForward(false)}>
<div className="bg-slate-900 w-full max-w-md rounded-t-2xl p-4 space-y-2" onClick={(e)=>e.stopPropagation()}>
<p className="text-center text-xs text-slate-400">Forward to...</p>
{otherUsers.map(u=>(
<button key={u.id} onClick={()=>doForward(u)} className="w-full text-left p-3 rounded-xl bg-slate-800">{u.full_name} • {u.country}</button>
))}
<button onClick={()=>setShowForward(false)} className="w-full text-center p-3 rounded-xl bg-slate-800">Cancel</button>
</div></div>)}
{editingMsg && (
<div className="fixed bottom-20 left-0 right-0 z-50 px-4"><div className="bg-slate-900 rounded-2xl p-3 flex gap-2">
<input value={editText} onChange={(e)=>setEditText(e.target.value)} className="flex-1 text-black rounded px-3 py-2" autoFocus />
<button onClick={saveEdit} className="bg-amber-500 text-black px-4 rounded-xl font-bold">Save</button>
<button onClick={()=>setEditingMsg(null)} className="bg-slate-700 px-3 rounded-xl">✕</button>
</div></div>)}
        {messages.length === 0 && <p className="text-center text-xs text-slate-500 py-10">Say hello, send a picture or voice note!<br/>FREE Chat. Be kind. No explicit content. Respect each other.</p>}
        {messages.map((m) => {
          const mine = m.sender_id === currentUser.id;
          return (
                            <div key={m.id} className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}>
                  {!mine && (selectedChatUser.avatar_url ? (
                    <img src={selectedChatUser.avatar_url} alt="" className="w-7 h-7 rounded-full object-cover border border-amber-500/30 shrink-0" />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-black text-amber-400 shrink-0">{(selectedChatUser.full_name || 'Z')[0]}</div>
                  ))}
                    
              <div className={`max-w-[78%] rounded-2xl px-3 py-2 text-xs ${mine ? 'zenith-gold font-semibold' : 'bg-slate-800 text-white'}`}>
                <p className="text-[9px] opacity-70 mb-0.5">{mine ? 'You' : m.sender_name}</p>
<button onClick={()=>openMsgMenu({...m, isMine: mine})} className="float-right text-[14px] opacity-70 px-1">⋮</button>
{(m.reply_to_text || m.reply_to_image_url) && (
  <div className="bg-black/30 border-l-2 border-amber-400 p-1.5 rounded text-[11px] mb-1">
    <div className="text-amber-400">{mine ? `You replied to ${m.reply_to_sender}` : `${m.sender_name} replied to you`}</div>
    {m.reply_to_image_url && <img src={m.reply_to_image_url} className="w-10 h-10 rounded object-cover mt-1" />}
    {m.reply_to_text && <div className="truncate">{m.reply_to_text}</div>}
  </div>
)}
{m.is_deleted ? <p className="italic opacity-60">This message was deleted</p> : (<>
                        {m.image_url && (
                        isVideoUrl(m.image_url) ? (
                          <div className="mb-1">
                            <video
                              src={m.image_url}
                              playsInline
                              preload="metadata"
                 onClick={() => setPreviewImage(m.image_url)}
                              className="rounded-xl w-full max-h-[240px] bg-black"
                            />
            
                          </div>
                        ) : (
                          <img
                            src={m.image_url}
                            alt="Chat photo"
                            onClick={() => setPreviewImage(m.image_url)}
                            className="rounded-xl w-full max-h-[200px] object-cover cursor-pointer mb-1"
                          />
                        )
                      )}
                          
  {m.content && <p>{m.content}</p>}
  {m.audio_url && <VoiceAudio src={m.audio_url} />}
  {m.edited_at && <span className="text-[8px] opacity-60"> Edited</span>}
</>)}
                <p className="text-[8px] opacity-60 mt-1">{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
              </div>
                      {mine && (myProfile?.avatar_url ? (
                    <img src={myProfile.avatar_url} alt="" className="w-7 h-7 rounded-full object-cover border border-amber-500/40 shrink-0" />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-[10px] font-black text-amber-300 shrink-0">{(myProfile?.full_name || 'Y')[0]}</div>
                  ))}


            </div>
          );
        })}
      </div>
{previewImage && (
  <div className="fixed inset-0 z-50 bg-black flex flex-col" onClick={() => setPreviewImage(null)}>
    <div className="flex justify-between items-center p-3 text-white" onClick={(e) => e.stopPropagation()}>
      <button onClick={() => setPreviewImage(null)} className="text-2xl">←</button>
      <div className="flex gap-4 text-xl">
        <a href={previewImage} download>⬇️</a>
        <button onClick={() => setPreviewImage(null)}>✕</button>
      </div>
    </div>
    <div className="flex-1 flex items-center justify-center overflow-hidden" onClick={(e) => e.stopPropagation()}>
      {isVideoUrl(previewImage) ? (
        <video src={previewImage} controls autoPlay playsInline className="max-h-full max-w-full" />
      ) : (
        <img src={previewImage} alt="Full" className="max-h-full max-w-full object-contain" />
      )}
    </div>
    <div className="p-3 text-white/70 text-center text-sm">Tap outside or ✕ to go back to chat</div>
  </div>
)}
            {pendingAudioUrl && !recording && (
        <div className="flex items-center justify-between gap-2 bg-slate-900/95 border border-amber-500/40 rounded-2xl px-3 py-2">
          <VoiceAudio src={pendingAudioUrl} />
          <button type="button" onClick={discardVoiceNote} title="Delete voice note" className="p-2 rounded-xl bg-rose-500/20 text-rose-400 hover:bg-rose-500/30">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}

{replyTo && (
  <div className="mx-3 mb-2 flex items-center justify-between rounded-lg border-l-4 border-emerald-500 bg-slate-800 px-3 py-2">
    <div>
      <p className="text-xs font-bold text-emerald-400">Replying to {replyTo.sender_name}</p>
      <p className="truncate text-xs text-slate-300">{replyTo.content || 'Photo'}</p>
    </div>
    <button onClick={() => setReplyTo(null)} className="text-lg text-slate-400">✕</button>
  </div>
)}   
<form onSubmit={sendText} className="flex gap-2">
        <button type="button" onClick={toggleRecordVoice} disabled={isBlocked} title={recording ? 'Stop recording to review' : 'Record voice note'} className={`p-2.5 rounded-xl ${recording ? 'bg-rose-600 animate-pulse' : 'bg-slate-800 text-amber-400'} disabled:opacity-40`}>
          {recording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>
        {recording && (
          <button type="button" onClick={togglePauseRec} title={isPausedRec ? 'Resume recording' : 'Pause recording'} className="p-2.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300">
            {isPausedRec ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
        )}
        <button type="button" onClick={() => imageInputRef.current?.click()} disabled={isBlocked || uploadingImage} className="p-2.5 rounded-xl bg-slate-800 text-emerald-400 disabled:opacity-40" title="Send Picture - FREE">
          {uploadingImage ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
        </button>
                <input ref={imageInputRef} type="file" accept="image/*,video/*" className="hidden" onChange={handleImageUpload} />
        <input value={text} onChange={(e) => setText(e.target.value)} disabled={isBlocked || !!pendingAudioBlob} placeholder={isBlocked ? 'User blocked' : pendingAudioBlob ? 'Voice note ready — tap Send or Trash' : 'Type a message... FREE'} className="flex-1 bg-[#10101e] border border-slate-700 rounded-xl px-3 text-xs disabled:opacity-40" />
        <button type="submit" disabled={sending || isBlocked || (!text.trim() && !pendingAudioBlob)} className="zenith-gold px-4 rounded-xl text-xs font-extrabold flex items-center gap-1 disabled:opacity-40">
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </button>
      </form>
  <p className="text-center text-[11px] text-slate-500 pt-1">FREE: Chat + Pictures + Voice Notes</p>
  </div>
  );
}
