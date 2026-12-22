'use client';
import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { MessageCircle, Send, Mic, Square, ArrowLeft, Crown, ShieldCheck, Phone, Video, PhoneOff, MicOff, Volume2, Pause, Play, Sparkles, SwitchCamera, Loader2, Image as ImageIcon } from 'lucide-react';
const formatAudioTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

const VoiceAudio = ({ src }) => {
  const [dur, setDur] = useState(0);
  const audioRef = useRef(null);
  const fixedRef = useRef(false);

  const fixDur = (e) => {
    if (fixedRef.current) return;
    const d = e.target.duration;
    if (isFinite(d) && d > 0) {
      fixedRef.current = true;
      setDur(d);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <audio ref={audioRef} src={src} preload="none" controls className="h-8 w-44 mt-1" onLoadedMetadata={fixDur} />
      {dur > 0 && <span className="text-[10px] opacity-70">{formatAudioTime(Math.round(dur))}</span>}
    </div>
  );
};

export default function InboxHub({ currentUser, myProfile, users, selectedChatUser, setSelectedChatUser, requireVip }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
const [recordSecs, setRecordSecs] = useState(0);
const recordTimerRef = useRef(null);
const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const [sending, setSending] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [inboxMessage, setInboxMessage] = useState('');
  const [isBlocked, setIsBlocked] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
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
  // Auto-scroll to latest message
  // --- ZENITH Calls: Voice + Video, WebRTC ---
const [callType, setCallType] = useState(null); // 'voice' | 'video' | null
const [callStatus, setCallStatus] = useState('idle'); // idle | calling | ringing | in-call
const [incomingCall, setIncomingCall] = useState(null);
const [isMuted, setIsMuted] = useState(false);
const [isCameraOff, setIsCameraOff] = useState(false);
const [isPaused, setIsPaused] = useState(false);
const [beautyFilter, setBeautyFilter] = useState('none');
const localStreamRef = useRef(null);
const remoteVideoRef = useRef(null);
const localVideoRef = useRef(null);
const peerRef = useRef(null);
const callChannelRef = useRef(null);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  useEffect(() => {
    if (!currentUser || !selectedChatUser) return;
    setMessages([]);
    setInboxMessage('');
    setPreviewImage(null);
    fetchMessages();

    // Unique channel per conversation - prevents duplicates / wrong person messages
    const channelName = `zenith-chat-${[currentUser.id, selectedChatUser.id].sort().join('-')}`;
    const channel = supabase
      .channel(channelName)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        const m = payload.new;
        if (
          (m.sender_id === currentUser.id && m.receiver_id === selectedChatUser.id) ||
          (m.sender_id === selectedChatUser.id && m.receiver_id === currentUser.id)
        ) {
          setMessages((prev) => {
            if (prev.some(p => p.id === m.id)) return prev; // Prevent duplicate
            return [...prev, m];
          });
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [currentUser?.id, selectedChatUser?.id]);

  const fetchMessages = async () => {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${selectedChatUser.id}),and(sender_id.eq.${selectedChatUser.id},receiver_id.eq.${currentUser.id})`)
      .order('created_at', { ascending: true })
      .limit(100);
    if (error) {
      setInboxMessage('Could not load messages. Check RLS for messages table: ' + error.message);
      return;
    }
    if (data) {
  setMessages(
    data.filter((m) => !(Array.isArray(m.deleted_for) ? m.deleted_for : []).includes(currentUser.id))
  );
    }
  };    

  // FREE TIER: Text Chat is FREE for everyone. No VIP check.
  const sendText = async (e) => {
    e.preventDefault();
    if (!text.trim() || !currentUser || !selectedChatUser || sending) return;
    // VIP REMOVED - Chat is FREE
    const msg = text.trim();
    setText('');
    setSending(true);
    try {
      const senderName = myProfile?.full_name || currentUser.user_metadata?.full_name || currentUser.email?.split('@')[0] || 'Zenith Member';
      const { error } = await supabase.from('messages').insert({
        sender_id: currentUser.id,
        receiver_id: selectedChatUser.id,
        sender_name: senderName,
        content: msg
      });
      if (error) throw new Error('Message could not be sent. Check RLS for messages: ' + error.message);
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
    setUploadingImage(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `chat-images/${currentUser.id}_${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('zenith-media').upload(path, file);
      if (upErr) throw new Error('Image upload failed: ' + upErr.message);
      const { data } = supabase.storage.from('zenith-media').getPublicUrl(path);
      const senderName = myProfile?.full_name || currentUser.user_metadata?.full_name || 'Zenith Member';
      const { error } = await supabase.from('messages').insert({
        sender_id: currentUser.id,
        receiver_id: selectedChatUser.id,
        sender_name: senderName,
        content: '📷 Photo',
        image_url: data.publicUrl
      });
      if (error) throw new Error('Photo could not be sent: ' + error.message);
      setInboxMessage('Photo sent! 📷 FREE');
    } catch (err) {
      setInboxMessage(err.message);
    } finally {
      setUploadingImage(false);
      if (e.target) e.target.value = '';
    }
  };
    const toggleRecordVoice = async () => {
    if (!recording) {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Voice recording not supported on this browser. Please use Chrome.');
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        chunksRef.current = [];
        recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
        recorder.onstop = async () => {
          try {
            const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
            if (blob.size === 0) { setInboxMessage('Voice note too short. Hold to record, then tap Stop.'); return; }
            const path = `voice/${currentUser.id}_${Date.now()}.webm`;
            const { error } = await supabase.storage.from('zenith-media').upload(path, blob);
            if (error) throw new Error('Voice upload failed. Check Storage bucket zenith-media is public: ' + error.message);
            const { data } = supabase.storage.from('zenith-media').getPublicUrl(path);
            const senderName = myProfile?.full_name || currentUser.user_metadata?.full_name || 'Zenith Member';
            const { error: msgError } = await supabase.from('messages').insert({
              sender_id: currentUser.id,
              receiver_id: selectedChatUser.id,
              sender_name: senderName,
              audio_url: data.publicUrl,
              content: '🎤 Voice note'
            });
            if (msgError) throw new Error('Voice message could not be saved: ' + msgError.message);
          } catch (err) {
            setInboxMessage(err.message);
          } finally {
            stream.getTracks().forEach((t) => t.stop());
          }
        };
        recorder.start();
mediaRecorderRef.current = recorder;
setRecording(true);
setRecordSecs(0);
if (recordTimerRef.current) clearInterval(recordTimerRef.current);
recordTimerRef.current = setInterval(() => {
  setRecordSecs((prev) => {
    const n = prev + 1;
    setInboxMessage(`Recording... ${formatTime(n)} - Tap Square to stop and send.`);
    return n;
  });
}, 1000);
setInboxMessage('Recording... 0:00 - Tap Square to stop and send.');
      } catch (err) {
        setInboxMessage(err.message || 'Microphone permission denied. Allow Mic in browser settings and try again.');
      }
    } else {
      mediaRecorderRef.current?.stop();
if (recordTimerRef.current) clearInterval(recordTimerRef.current);
setRecordSecs(0);
setRecording(false);
setInboxMessage('');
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
          <div key={u.id} onClick={() => setSelectedChatUser(u)} className="zenith-card p-3.5 rounded-2xl flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-3">
              {u.avatar_url ? <img src={u.avatar_url} alt={u.full_name} className="w-10 h-10 rounded-full object-cover border border-amber-500/30" /> : <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center font-black text-amber-400">{(u.full_name || 'Z')[0]}</div>}
              <div>
                <p className="font-bold text-sm flex items-center gap-1">{u.full_name} {u.is_vip && <Crown className="w-3.5 h-3.5 text-amber-400" />} {u.is_verified && <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />}</p>
                <p className="text-xs text-slate-400">{u.country} • Tap to message FREE • {u.age} yrs</p>
              </div>
            </div>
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
// --- ZENITH Calls Engine: WebRTC + Supabase Signaling ---
const getCallChannel = (userId) => supabase.channel(`zenith-call-${userId}`, { config: { broadcast: { self: false } } });

const createPeer = (targetId, type) => {
  const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
  pc.onicecandidate = (e) => {
  if (e.candidate) sendSignal(targetId, { from: currentUser.id, fromName: currentUser.full_name, kind: 'candidate', candidate: e.candidate });
};
  pc.ontrack = (e) => { if (remoteVideoRef.current) remoteVideoRef.current.srcObject = e.streams[0]; };
  return pc;
};
const sendSignal = async (targetId, payload) => {
  const ch = getCallChannel(targetId);
  ch.subscribe((s) => {
    if (s === 'SUBSCRIBED') {
      ch.send({ type: 'broadcast', event: 'call-signal', payload });
      if (targetId !== currentUser?.id) {
        setTimeout(() => supabase.removeChannel(ch), 1500);
      }
    }
  });
};


const startCall = async (type) => {
  if (!selectedChatUser) return;
  try {
    setCallType(type); setCallStatus('calling');
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: type === 'video' });
    localStreamRef.current = stream;
    if (localVideoRef.current) localVideoRef.current.srcObject = stream;
    const pc = createPeer(selectedChatUser.id, type);
    peerRef.current = pc;
    stream.getTracks().forEach(t => pc.addTrack(t, stream));
    const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
    await sendSignal(selectedChatUser.id, { from: currentUser.id, fromName: currentUser.full_name, type, kind: 'offer', sdp: offer });
  } catch (err) { alert('Call failed: Allow Mic/Camera permission. ' + err.message); setCallStatus('idle'); setCallType(null); }
};

const endCall = async () => {
  if (peerRef.current) peerRef.current.close(); peerRef.current = null;
  if (localStreamRef.current) localStreamRef.current.getTracks().forEach(t => t.stop()); localStreamRef.current = null;
  if (incomingCall) await sendSignal(incomingCall.from, { from: currentUser.id, type: incomingCall.type, kind: 'end' });
  else if (selectedChatUser) await sendSignal(selectedChatUser.id, { from: currentUser.id, type: callType, kind: 'end' });
  setCallType(null); setCallStatus('idle'); setIncomingCall(null); setIsMuted(false); setIsCameraOff(false); setIsPaused(false);
};

// Listen for incoming calls + answers
useEffect(() => {
  if (!currentUser?.id) return;
  const ch = getCallChannel(currentUser.id);
  const onSignal = async (msg) => {
    const payload = msg.payload;
    if (payload.from === currentUser.id) return;
    if (payload.kind === 'offer') {
      setIncomingCall({ from: payload.from, fromName: payload.fromName, type: payload.type, sdp: payload.sdp });
      setCallType(payload.type);
      setCallStatus('ringing');
    }
    if (payload.kind === 'answer' && peerRef.current) {
      await peerRef.current.setRemoteDescription(new RTCSessionDescription(payload.sdp));
      setCallStatus('in-call');
    }
    if (payload.kind === 'candidate' && peerRef.current) {
      try { await peerRef.current.addIceCandidate(new RTCIceCandidate(payload.candidate)); } catch (e) {}
    }
    if (payload.kind === 'end') { endCall(); }
  };
  ch.on('broadcast', { event: 'call-signal' }, onSignal);
  ch.subscribe();
  callChannelRef.current = ch;
  return () => { supabase.removeChannel(ch); };
}, [currentUser?.id]);

const answerCall = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: incomingCall.type === 'video' });
    localStreamRef.current = stream;
    if (localVideoRef.current) localVideoRef.current.srcObject = stream;
    const pc = createPeer(incomingCall.from, incomingCall.type);
    peerRef.current = pc;
    stream.getTracks().forEach(t => pc.addTrack(t, stream));
    await pc.setRemoteDescription(new RTCSessionDescription(incomingCall.sdp));
    const answer = await pc.createAnswer(); await pc.setLocalDescription(answer);
    await sendSignal(incomingCall.from, { from: currentUser.id, type: incomingCall.type, kind: 'answer', sdp: answer });
    setCallStatus('in-call'); setIncomingCall(null);
  } catch (err) { alert('Cannot answer: Allow Mic/Camera. ' + err.message); setIncomingCall(null); setCallStatus('idle'); }
};

const toggleMute = () => { if (!localStreamRef.current) return; const v = !isMuted; localStreamRef.current.getAudioTracks().forEach(t => t.enabled = !v); setIsMuted(v); };
const toggleCamera = () => { if (!localStreamRef.current) return; const v = !isCameraOff; localStreamRef.current.getVideoTracks().forEach(t => t.enabled = !v); setIsCameraOff(v); };
const togglePause = () => { if (!localStreamRef.current) return; const v = !isPaused; localStreamRef.current.getTracks().forEach(t => t.enabled = !v); setIsPaused(v); setIsMuted(v); };
  if (selectedChatUser) {
    return (
      <div className="space-y-3 p-3 bg-[#0a0a14] rounded-2xl border border-amber-500/30">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
          <button onClick={() => setSelectedChatUser(null)} className="p-2 rounded-xl bg-slate-900 text-white">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h3 className="font-bold text-white text-sm">{selectedChatUser.full_name}</h3>
            <p className="text-[10px] text-emerald-400">Safe Diagnostic Mode • {messages.length} msgs</p>
          </div>
        </div>
        {inboxMessage && <p className="text-xs text-amber-300">{inboxMessage}</p>}
        <div className="h-[55vh] overflow-y-auto space-y-2 p-2 bg-slate-950 rounded-xl">
          {messages.map((m, i) => (
            <div key={m.id || i} className="p-2 rounded-lg bg-slate-900 text-xs text-white">
              {m.content || (m.audio_url ? '[Audio]' : m.image_url ? '' : '[Message]')}
            </div>
          ))}
        </div>
      </div>
    );
}

return (
    <div className="space-y-3">
  {/* --- ZENITH Incoming Call --- */}
{incomingCall && callStatus === 'ringing' && (
  <div className="fixed inset-0 z-[100] bg-black/90 flex flex-col items-center justify-center gap-4 p-6 text-center">
    <div className="w-20 h-20 rounded-full bg-amber-500 flex items-center justify-center text-3xl font-bold text-black">{(incomingCall.fromName || '?')[0]}</div>
    <h2 className="text-white text-xl font-bold">{incomingCall.fromName}</h2>
    <p className="text-amber-300">{incomingCall.type === 'video' ? 'Incoming Video Call...' : 'Incoming Voice Call...'}</p>
    <div className="flex gap-4 mt-4">
      <button onClick={() => { setIncomingCall(null); setCallStatus('idle'); setCallType(null); }} className="w-16 h-16 rounded-full bg-red-500 flex items-center justify-center"><PhoneOff className="w-7 h-7 text-white" /></button>
      <button onClick={answerCall} className="w-16 h-16 rounded-full bg-emerald-500 flex items-center justify-center animate-pulse">{incomingCall.type === 'video' ? <Video className="w-7 h-7 text-white" /> : <Phone className="w-7 h-7 text-white" />}</button>
    </div>
  </div>
)}

{/* --- ZENITH Active Call --- */}
{callStatus !== 'idle' && callStatus !== 'ringing' && (
  <div className="fixed inset-0 z-[100] bg-black flex flex-col">
    <div className="flex items-center justify-between p-4 text-white">
      <span className="font-bold">{selectedChatUser?.full_name || incomingCall?.fromName || 'Call'}</span>
      <span className="text-amber-300 text-sm">{callStatus === 'calling' ? 'Calling...' : isPaused ? 'Paused ⏸️' : 'In Call • ' + (callType === 'video' ? 'Video' : 'Voice')}</span>
    </div>
    <div className="flex-1 relative bg-slate-900 flex items-center justify-center overflow-hidden">
      <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
      {callStatus === 'calling' && <div className="absolute text-white text-lg animate-pulse">Ringing...</div>}
      {callType === 'video' && (
        <video ref={localVideoRef} autoPlay playsInline muted className="absolute bottom-4 right-4 w-32 h-44 object-cover rounded-2xl border-2 border-amber-500 shadow-2xl"
          style={{ filter: beautyFilter === 'smooth' ? 'brightness(1.15) contrast(0.92) saturate(1.15)' : beautyFilter === 'bright' ? 'brightness(1.35) contrast(1.05)' : beautyFilter === 'warm' ? 'sepia(0.25) brightness(1.1)' : beautyFilter === 'cool' ? 'hue-rotate(15deg) brightness(1.1)' : beautyFilter === 'bw' ? 'grayscale(1) contrast(1.1)' : 'none' }} />
      )}
      {isCameraOff && callType === 'video' && <div className="absolute bottom-4 right-4 w-32 h-44 bg-slate-800 rounded-2xl flex items-center justify-center text-white text-xs">Camera Off</div>}
    </div>
    {/* Controls */}
    <div className="p-4 bg-slate-950/90 flex flex-col gap-3">
      {callType === 'video' && (
        <div className="flex gap-2 justify-center">
          {['none','smooth','bright','warm','cool','bw'].map(f => (
            <button key={f} onClick={() => setBeautyFilter(f)} className={`px-3 py-1 rounded-full text-xs capitalize ${beautyFilter === f ? 'bg-amber-500 text-black font-bold' : 'bg-white/10 text-white'}`}>{f === 'bw' ? 'B&W' : f}</button>
          ))}
        </div>
      )}
      <div className="flex items-center justify-center gap-3">
        <button onClick={toggleMute} className={`w-12 h-12 rounded-full flex items-center justify-center ${isMuted ? 'bg-red-500 text-white' : 'bg-white/15 text-white'}`}>{isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}</button>
        {callType === 'video' && <button onClick={toggleCamera} className={`w-12 h-12 rounded-full flex items-center justify-center ${isCameraOff ? 'bg-red-500 text-white' : 'bg-white/15 text-white'}`}><Video className="w-5 h-5" /></button>}
        <button onClick={togglePause} className={`w-12 h-12 rounded-full flex items-center justify-center ${isPaused ? 'bg-amber-500 text-black' : 'bg-white/15 text-white'}`}>{isPaused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}</button>
        <button onClick={() => alert('Speaker: Use phone volume / speaker button')} className="w-12 h-12 rounded-full bg-white/15 text-white flex items-center justify-center"><Volume2 className="w-5 h-5" /></button>
        <button onClick={endCall} className="w-14 h-14 rounded-full bg-red-600 flex items-center justify-center"><PhoneOff className="w-6 h-6 text-white" /></button>
      </div>
      <p className="text-center text-[11px] text-white/50 flex items-center justify-center gap-1"><Sparkles className="w-3 h-3 text-amber-400" /> ZENITH Beautifier: {beautyFilter} • Pause freezes + mutes you</p>
    </div>
  </div>
)}
      <div className="flex items-center gap-2 border-b border-amber-500/20 pb-2">
        <button onClick={() => setSelectedChatUser(null)} className="p-1.5 rounded-xl bg-slate-900"><ArrowLeft className="w-4 h-4" /></button>
        <div className="flex-1">
          <h3 className="font-bold text-sm flex items-center gap-1">{selectedChatUser.full_name} {selectedChatUser.is_verified && <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />}</h3>
          <p className="text-[10px] text-emerald-400">● {selectedChatUser.country} • {selectedChatUser.age} yrs • FREE CHAT</p>
        </div>
    {/* --- ZENITH Call Pill --- */}
<div className="flex items-center gap-1 bg-slate-900/80 border border-amber-500/30 rounded-full p-1 shadow-lg shadow-amber-500/10">
  <button onClick={() => startCall('voice')} title="Voice Call" className="p-2 rounded-full bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/40"> <Phone className="w-4 h-4" /> </button>
  <div className="w-px h-5 bg-amber-500/30" />
  <button onClick={() => startCall('video')} title="Video Call" className="p-2 rounded-full bg-amber-500/20 text-amber-300 hover:bg-amber-500/40"> <Video className="w-4 h-4" /> </button>
</div>
        <button onClick={() => isBlocked ? setIsBlocked(false) : handleBlock()} className="text-[10px] bg-rose-600/20 text-rose-300 border border-rose-500/30 px-2 py-1 rounded-lg font-bold">
          {isBlocked ? 'Unblock' : 'Block'}
        </button>
      </div>

      {inboxMessage && <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs p-3 rounded-xl">{inboxMessage}</div>}

      <div ref={scrollRef} className="h-[62vh] overflow-y-auto space-y-2 p-2 bg-[#0a0a14] rounded-2xl border border-slate-800">
        
        {showMsgMenu && selectedMsg && (
<div className="fixed inset-0 z-50 bg-black/70 flex items-end justify-center" onClick={closeMsgMenu}>
<div className="bg-slate-900 w-full max-w-md rounded-t-2xl p-4 space-y-2" onClick={(e)=>e.stopPropagation()}>
<p className="text-center text-xs text-slate-400">Message options</p>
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
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[78%] rounded-2xl px-3 py-2 text-xs ${mine ? 'zenith-gold font-semibold' : 'bg-slate-800 text-white'}`}>
                <p className="text-[9px] opacity-70 mb-0.5">{mine ? 'You' : m.sender_name}</p>
<button onClick={()=>openMsgMenu({...m, isMine: mine})} className="float-right text-[14px] opacity-70 px-1">⋮</button>
                {m.is_deleted ? <p className="italic opacity-60">This message was deleted</p> : (<>
  {m.image_url && <img src={m.image_url} alt="Chat photo" onClick={() => setPreviewImage(m.image_url)} className="rounded-xl w-full max-w-[200px] cursor-pointer mb-1" />}
  {m.content && <p>{m.content}</p>}
  {m.audio_url && <VoiceAudio src={m.audio_url} />}
  {m.edited_at && <span className="text-[8px] opacity-60"> Edited</span>}
</>)}
                <p className="text-[8px] opacity-60 mt-1">{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
              </div>
            </div>
          );
        })}
      </div>

      {previewImage && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={() => setPreviewImage(null)}>
          <div className="relative max-w-md w-full"><button className="absolute -top-2 -right-2 bg-white text-black rounded-full p-1"><X className="w-4 h-4" /></button><img src={previewImage} alt="Full photo" className="w-full rounded-2xl" /></div>
        </div>
      )}

      <form onSubmit={sendText} className="flex gap-2">
        <button type="button" onClick={toggleRecordVoice} disabled={isBlocked} className={`p-2.5 rounded-xl ${recording ? 'bg-rose-600 animate-pulse' : 'bg-slate-800 text-amber-400'} disabled:opacity-40`}>
          {recording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>
        <button type="button" onClick={() => imageInputRef.current?.click()} disabled={isBlocked || uploadingImage} className="p-2.5 rounded-xl bg-slate-800 text-emerald-400 disabled:opacity-40" title="Send Picture - FREE">
          {uploadingImage ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
        </button>
        <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
        <input value={text} onChange={(e) => setText(e.target.value)} disabled={isBlocked} placeholder={isBlocked ? 'User blocked' : 'Type a message... FREE'} className="flex-1 bg-[#10101e] border border-slate-700 rounded-xl px-3 text-xs disabled:opacity-40" />
        <button type="submit" disabled={sending || isBlocked} className="zenith-gold px-4 rounded-xl text-xs font-extrabold flex items-center gap-1 disabled:opacity-40">
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </button>
        </form>
  <p className="text-center text-[11px] text-slate-500 pt-1">FREE: Chat + Pictures + Voice Notes</p>
  </div>
  );
}
