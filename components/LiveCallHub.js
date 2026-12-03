'use client';
import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Video, PhoneCall, Radio, Gift, X, Mic, MicOff, VideoOff, PhoneIncoming, ShieldCheck } from 'lucide-react';

// FIX: Correct Google STUN server - old one had typo stun:://google.com and never connected
const ICE_SERVERS = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

const LIVE_GIFTS = [
  { name: 'Heart ❤️', cost: 5 },
  { name: 'Golden Rose 🌹', cost: 10 },
  { name: 'Fire 🔥', cost: 25 },
  { name: 'Royal Crown 👑', cost: 50 },
  { name: 'Diamond 💎', cost: 100 },
  { name: 'Sports Car 🏎️', cost: 200 },
  { name: 'Zenith Yacht 🛥️', cost: 500 },
];

export default function LiveCallHub({ currentUser, myProfile, activeCallUser, setActiveCallUser, refreshProfile, requireVip }) {
  const [rooms, setRooms] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [roomTitle, setRoomTitle] = useState('');
  const [isLateNight, setIsLateNight] = useState(false);
  const [voiceOnly, setVoiceOnly] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [connStatus, setConnStatus] = useState('Connecting...');
  const [incomingCall, setIncomingCall] = useState(null);
  const [liveMessage, setLiveMessage] = useState('');
  const [showGiftBar, setShowGiftBar] = useState(false);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const pcRef = useRef(null);
  const sigChannelRef = useRef(null);

  const activeRoomId = activeCallUser && currentUser
    ? [currentUser.id, activeCallUser.id].sort().join('_')
    : activeRoom?.id || null;

  useEffect(() => {
    fetchRooms();
    const roomCh = supabase
      .channel('zenith-live-rooms')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'live_rooms' }, () => fetchRooms())
      .subscribe();

    const ringCh = currentUser ? supabase
      .channel('zenith-incoming-rings')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'call_signals' }, (payload) => {
        const sig = payload.new;
        if (sig.signal_type === 'ring' && sig.signal_data?.calleeId === currentUser.id) {
          setIncomingCall(sig.signal_data);
        }
      })
      .subscribe() : null;

    return () => {
      supabase.removeChannel(roomCh);
      if (ringCh) supabase.removeChannel(ringCh);
      cleanupCall();
    };
  }, [currentUser?.id]);

  useEffect(() => {
    if (!activeRoomId || !currentUser) return;
    startWebRTC(activeRoomId);
    return () => cleanupCall();
  }, [activeRoomId]);

  const fetchRooms = async () => {
    const { data, error } = await supabase.from('live_rooms').select('*').eq('is_active', true).order('created_at', { ascending: false }).limit(20);
    if (error) console.log('[ZENITH Live] fetch rooms failed - Check RLS for live_rooms:', error.message);
    if (data) setRooms(data);
  };

  const cleanupCall = () => {
    if (sigChannelRef.current) { supabase.removeChannel(sigChannelRef.current); sigChannelRef.current = null; }
    pcRef.current?.close();
    pcRef.current = null;
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
  };

  const startWebRTC = async (roomId) => {
    setConnStatus('Requesting Camera/Mic...');
    setLiveMessage('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: !voiceOnly, audio: true });
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      const pc = new RTCPeerConnection(ICE_SERVERS);
      pcRef.current = pc;
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      pc.ontrack = (event) => {
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = event.streams[0];
        setConnStatus('Connected Live');
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') setConnStatus('Connection lost. Try rejoining.');
      };

      pc.onicecandidate = async (event) => {
        if (event.candidate) {
          await supabase.from('call_signals').insert({
            room_id: roomId,
            sender_id: currentUser.id,
            signal_type: 'ice',
            signal_data: event.candidate.toJSON()
          });
        }
      };

      const sigChannel = supabase
        .channel(`webrtc_${roomId}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'call_signals', filter: `room_id=eq.${roomId}` }, async (payload) => {
          const sig = payload.new;
          if (sig.sender_id === currentUser.id || !pcRef.current) return;
          try {
            if (sig.signal_type === 'offer') {
              await pcRef.current.setRemoteDescription(new RTCSessionDescription(sig.signal_data));
              const answer = await pcRef.current.createAnswer();
              await pcRef.current.setLocalDescription(answer);
              await supabase.from('call_signals').insert({ room_id: roomId, sender_id: currentUser.id, signal_type: 'answer', signal_data: answer });
              setConnStatus('Connected Live');
            } else if (sig.signal_type === 'answer') {
              await pcRef.current.setRemoteDescription(new RTCSessionDescription(sig.signal_data));
              setConnStatus('Connected Live');
            } else if (sig.signal_type === 'ice') {
              await pcRef.current.addIceCandidate(new RTCIceCandidate(sig.signal_data)).catch(() => {});
            }
          } catch (e) { console.log('WebRTC signal error:', e.message); }
        })
        .subscribe();
      sigChannelRef.current = sigChannel;

      if (activeCallUser && currentUser.id < activeCallUser.id) {
        await supabase.from('call_signals').insert({
          room_id: roomId,
          sender_id: currentUser.id,
          signal_type: 'ring',
          signal_data: { callerId: currentUser.id, callerName: myProfile?.full_name || 'Zenith VIP', calleeId: activeCallUser.id }
        });
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await supabase.from('call_signals').insert({ room_id: roomId, sender_id: currentUser.id, signal_type: 'offer', signal_data: offer });
        setConnStatus('Ringing Partner...');
      } else {
        setConnStatus('Live Room Ready');
      }
    } catch (err) {
      setConnStatus('Camera/Mic Permission Needed');
      setLiveMessage('Allow Camera & Mic in browser settings. On mobile, use Chrome and allow permission when asked.');
    }
  };

  const handleGoLive = async (e) => {
    if (e) e.preventDefault();
    setLiveMessage('');
    if (!currentUser) { setLiveMessage('Sign in first to go live.'); return; }
    if (!roomTitle.trim()) { setLiveMessage('Enter a Stream Title first.'); return; }
    const banned = ['sex', 'porn', 'nude', 'xxx', 'naughty'];
    if (banned.some(w => roomTitle.toLowerCase().includes(w))) { setLiveMessage('Title contains banned words. Keep it clean: Late Night Vibe, Truth/Dare, Music, etc.'); return; }
    const { data, error } = await supabase.from('live_rooms').insert({
      host_id: currentUser.id,
      host_name: myProfile?.full_name || currentUser.email?.split('@')[0] || 'Zenith Host',
      title: roomTitle,
      room_type: isLateNight ? 'late_night_lounge' : 'public_stream',
      is_late_night_18: isLateNight
    }).select().single();
    if (error) { setLiveMessage('Could not go live. Check RLS for live_rooms: ' + error.message); return; }
    setRoomTitle('');
    if (data) setActiveRoom(data);
  };

  const sendLiveGift = async (gift) => {
    if (!currentUser || !activeRoom) return;
    if (activeRoom.host_id === currentUser.id) { setLiveMessage('You cannot gift yourself. Let viewers gift you!'); return; }
    if ((myProfile?.coins || 0) < gift.cost) { setLiveMessage(`Not enough Coins! You have ${myProfile?.coins || 0}c, need ${gift.cost}c. Top up in Wallet.`); return; }
    const { data: ok, error } = await supabase.rpc('send_zenith_gift', {
      p_sender_id: currentUser.id,
      p_receiver_id: activeRoom.host_id,
      p_gift_name: `Live: ${gift.name}`,
      p_cost: gift.cost
    });
    if (error || !ok) { setLiveMessage('Gift failed. Check Wallet / RPC: ' + (error?.message || '')); return; }
    await refreshProfile();
    setLiveMessage(`Sent ${gift.name} to ${activeRoom.host_name} (-${gift.cost}c)! Creator earned 70%!`);
  };

  const endSession = async () => {
    if (activeRoom && activeRoom.host_id === currentUser?.id) {
      await supabase.from('live_rooms').update({ is_active: false }).eq('id', activeRoom.id);
    }
    cleanupCall();
    setActiveRoom(null);
    setActiveCallUser(null);
    setShowGiftBar(false);
  };

  if (activeRoom || activeCallUser) {
    const title = activeCallUser ? `HD Call: ${activeCallUser.full_name}` : activeRoom.title;
    return (
      <div className="zenith-card rounded-3xl overflow-hidden border border-amber-500/40 relative">
        <div className="relative h-80 bg-black">
          <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
          <video ref={localVideoRef} autoPlay muted playsInline className="w-24 h-32 object-cover rounded-2xl border-2 border-amber-400 absolute bottom-16 right-3 bg-slate-900" />
          <div className="absolute top-3 left-3 right-3 flex justify-between items-center">
            <span className="bg-rose-600 text-white text-[10px] font-black px-2.5 py-1 rounded-full animate-pulse">● {connStatus}</span>
            <button onClick={endSession} className="bg-black/70 p-2 rounded-full text-white"><X className="w-4 h-4" /></button>
          </div>
          <div className="absolute bottom-3 left-3 right-3 bg-black/75 p-2.5 rounded-2xl flex items-center justify-between">
            <div>
              <p className="font-bold text-xs text-amber-400">{title}</p>
              <p className="text-[10px] text-slate-300">{activeCallUser ? activeCallUser.country : `Host: ${activeRoom.host_name}`} • Clean & Moderated</p>
            </div>
            {activeRoom && (
              <button onClick={() => setShowGiftBar(!showGiftBar)} className="zenith-gold px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1">
                <Gift className="w-3.5 h-3.5" /> Gift Host
              </button>
            )}
          </div>
        </div>

        {showGiftBar && activeRoom && (
          <div className="p-3 bg-[#0a0a14] border-t border-amber-500/20">
            <p className="text-[10px] text-slate-400 mb-2">Send gift to {activeRoom.host_name} — Creator gets 70%</p>
            <div className="grid grid-cols-2 gap-2">
              {LIVE_GIFTS.map(g => (
                <button key={g.name} onClick={() => sendLiveGift(g)} className="bg-[#06060c] border border-amber-500/30 py-2 px-2 rounded-xl text-xs font-bold flex justify-between">
                  <span>{g.name}</span><span className="text-amber-400">{g.cost}c</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {liveMessage && <div className="mx-3 mb-2 bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs p-2 rounded-xl">{liveMessage}</div>}

        <div className="p-3 bg-[#06060c] flex justify-center gap-3">
          <button onClick={() => { const v = !micOn; setMicOn(v); localStreamRef.current?.getAudioTracks().forEach((t) => (t.enabled = v)); }} className="p-3 rounded-full bg-slate-800">
            {micOn ? <Mic className="w-4 h-4 text-emerald-400" /> : <MicOff className="w-4 h-4 text-rose-400" />}
          </button>
          <button onClick={() => { const v = !camOn; setCamOn(v); localStreamRef.current?.getVideoTracks().forEach((t) => (t.enabled = v)); }} className="p-3 rounded-full bg-slate-800">
            {camOn ? <Video className="w-4 h-4 text-emerald-400" /> : <VideoOff className="w-4 h-4 text-rose-400" />}
          </button>
          <button onClick={endSession} className="px-5 py-2.5 rounded-full bg-rose-600 text-xs font-extrabold">End Call</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {incomingCall && (
        <div className="zenith-royal p-3.5 rounded-2xl flex items-center justify-between animate-pulse">
          <div className="flex items-center gap-2">
            <PhoneIncoming className="w-5 h-5 text-amber-300" />
            <div>
              <p className="font-extrabold text-xs">Incoming Call: {incomingCall.callerName}</p>
              <p className="text-[10px] text-purple-200">Tap Answer to connect live</p>
            </div>
          </div>
          <button onClick={() => { setActiveCallUser({ id: incomingCall.callerId, full_name: incomingCall.callerName, country: 'Live Caller' }); setIncomingCall(null); }} className="zenith-gold px-3.5 py-1.5 rounded-xl text-xs font-extrabold">
            Answer
          </button>
        </div>
      )}

      {liveMessage && <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs p-3 rounded-xl">{liveMessage}</div>}

      <form onSubmit={(e) => requireVip(() => handleGoLive(e))} className="zenith-card rounded-2xl p-3.5 space-y-2.5">
        <div className="flex justify-between items-center">
          <h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1"><Radio className="w-4 h-4 text-rose-500" /> Start a Live Stream</h3>
          <button type="button" onClick={() => setVoiceOnly(!voiceOnly)} className="text-[10px] bg-slate-800 px-2.5 py-1 rounded-lg text-amber-300 font-bold flex items-center gap-1">
            <PhoneCall className="w-3 h-3" /> {voiceOnly ? 'Mode: Voice Only' : 'Mode: HD Video'}
          </button>
        </div>
        <input required placeholder="Stream Title (e.g., Late Night Vibe & Truth/Dare)" value={roomTitle} onChange={(e) => setRoomTitle(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs" />
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-1.5 text-xs text-amber-300 font-bold">
            <input type="checkbox" checked={isLateNight} onChange={(e) => setIsLateNight(e.target.checked)} /> VIP Late-Night Lounge (18+, Clean, Moderated)
          </label>
          <button type="submit" className="zenith-gold px-4 py-2 rounded-xl text-xs font-extrabold">Go Live Now</button>
        </div>
        <p className="text-[10px] text-slate-400 flex items-center gap-1"><ShieldCheck className="w-3 h-3 text-emerald-400" /> Clean community. No explicit content. Violations = instant ban.</p>
      </form>

      <div className="space-y-2.5">
        <h3 className="text-xs font-bold text-slate-400">Active Global Live Streams</h3>
        {rooms.length === 0 && <p className="text-center text-xs text-slate-500 py-6">No live streams right now—tap Go Live Now above!</p>}
        {rooms.map((r) => (
          <div key={r.id} className="zenith-card p-3.5 rounded-2xl flex items-center justify-between">
            <div>
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${r.is_late_night_18 ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                {r.is_late_night_18 ? '🌙 VIP LATE-NIGHT LOUNGE' : '● LIVE STREAM'}
              </span>
              <h4 className="font-bold text-sm mt-1">{r.title}</h4>
              <p className="text-[11px] text-slate-400">Host: {r.host_name} • Tap Watch to gift & chat</p>
            </div>
            <button onClick={() => requireVip(() => setActiveRoom(r))} className="zenith-royal px-3.5 py-2 rounded-xl text-xs font-extrabold">Watch</button>
          </div>
        ))}
      </div>
    </div>
  );
    }
