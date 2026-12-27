'use client';
import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import {
  Video, PhoneCall, Radio, Gift, X, Mic, MicOff, VideoOff,
  PhoneIncoming, PhoneOff, ShieldCheck, RefreshCw, Heart, Send, Users, Clock
} from 'lucide-react';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
  ],
};

const LIVE_GIFTS = [
  { name: 'Heart ❤️', cost: 5, icon: '❤️' },
  { name: 'Golden Rose 🌹', cost: 10, icon: '🌹' },
  { name: 'Fire 🔥', cost: 25, icon: '🔥' },
  { name: 'Royal Crown 👑', cost: 50, icon: '👑' },
  { name: 'Diamond 💎', cost: 100, icon: '💎' },
  { name: 'Sports Car 🏎️', cost: 200, icon: '🏎️' },
  { name: 'Zenith Yacht 🛥️', cost: 500, icon: '🛥️' },
];

export default function LiveCallHub({ currentUser, myProfile, activeCallUser, setActiveCallUser, refreshProfile, requireVip }) {
  const [rooms, setRooms] = useState(new Array());
  const [activeRoom, setActiveRoom] = useState(null);
  const [roomTitle, setRoomTitle] = useState('');
  const [isLateNight, setIsLateNight] = useState(false);
  const [voiceOnly, setVoiceOnly] = useState(false);
  const [facingMode, setFacingMode] = useState('user');
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [connStatus, setConnStatus] = useState('Connecting...');
  const [callSeconds, setCallSeconds] = useState(0);
  const [incomingCall, setIncomingCall] = useState(null);
  const [liveMessage, setLiveMessage] = useState('');
  const [showGiftBar, setShowGiftBar] = useState(false);

  // Live Chat & Floating Reactions
  const [streamMessages, setStreamMessages] = useState(new Array());
  const [chatInput, setChatInput] = useState('');
  const [floatingBursts, setFloatingBursts] = useState(new Array());
  const [giftBanner, setGiftBanner] = useState('');

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const pcRef = useRef(null);
  const sigChannelRef = useRef(null);

  const activeRoomId = activeCallUser && currentUser
    ? [currentUser.id, activeCallUser.id].sort().join('_')
    : activeRoom?.id || null;

  const triggerBurst = (emoji) => {
    const id = Date.now() + Math.random();
    const left = 15 + Math.floor(Math.random() * 65);
    setFloatingBursts((prev) => [...prev.slice(-10), { id, emoji, left }]);
    setTimeout(() => {
      setFloatingBursts((prev) => prev.filter((b) => b.id !== id));
    }, 2200);
  };

  useEffect(() => {
    fetchRooms();
    const roomCh = supabase
      .channel('zenith-live-rooms')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'live_rooms' }, () => fetchRooms())
      .subscribe();

    const ringCh = currentUser
      ? supabase
          .channel('zenith-incoming-rings')
          .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'call_signals' }, (payload) => {
            const sig = payload.new;
            if (sig.signal_type === 'ring' && sig.signal_data?.calleeId === currentUser.id) {
              setIncomingCall(sig.signal_data);
            }
          })
          .subscribe()
      : null;

    return () => {
      supabase.removeChannel(roomCh);
      if (ringCh) supabase.removeChannel(ringCh);
      cleanupCall();
    };
  }, [currentUser?.id]);

  // Live Session Timer
  useEffect(() => {
    if (!activeRoomId) {
      setCallSeconds(0);
      setStreamMessages(new Array());
      return;
    }
    const iv = setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => clearInterval(iv);
  }, [activeRoomId]);

  useEffect(() => {
    if (!activeRoomId || !currentUser) return;
    startWebRTC(activeRoomId, facingMode);
    return () => cleanupCall();
  }, [activeRoomId]);

  const formatDuration = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const fetchRooms = async () => {
    const { data, error } = await supabase
      .from('live_rooms')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(20);
    if (error) console.log('[ZENITH Live] fetch rooms failed:', error.message);
    if (data) setRooms(data);
  };

  const cleanupCall = () => {
    if (sigChannelRef.current) {
      supabase.removeChannel(sigChannelRef.current);
      sigChannelRef.current = null;
    }
    pcRef.current?.close();
    pcRef.current = null;
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
  };

  const flipCamera = async () => {
    if (voiceOnly || !localStreamRef.current) return;
    const nextFacing = facingMode === 'user' ? 'environment' : 'user';
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextFacing },
        audio: true,
      });
      const newVideoTrack = newStream.getVideoTracks()[0];
      const oldVideoTrack = localStreamRef.current.getVideoTracks()[0];
      if (oldVideoTrack) {
        oldVideoTrack.stop();
        localStreamRef.current.removeTrack(oldVideoTrack);
      }
      localStreamRef.current.addTrack(newVideoTrack);
      if (localVideoRef.current) localVideoRef.current.srcObject = localStreamRef.current;

      const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === 'video');
      if (sender && newVideoTrack) await sender.replaceTrack(newVideoTrack);
      setFacingMode(nextFacing);
    } catch (e) {
      setLiveMessage('Camera switch not supported on this browser.');
    }
  };

  const startWebRTC = async (roomId, cameraFacing = 'user') => {
    setConnStatus('Requesting Camera/Mic...');
    setLiveMessage('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: voiceOnly ? false : { facingMode: cameraFacing },
        audio: true,
      });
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
        if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
          setConnStatus('Connection lost. Try rejoining.');
        }
      };

      pc.onicecandidate = async (event) => {
        if (event.candidate) {
          await supabase.from('call_signals').insert({
            room_id: roomId,
            sender_id: currentUser.id,
            signal_type: 'ice',
            signal_data: event.candidate.toJSON(),
          });
        }
      };

      const sigChannel = supabase
        .channel(`webrtc_${roomId}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'call_signals', filter: `room_id=eq.${roomId}` }, async (payload) => {
          const sig = payload.new;
          if (sig.signal_type === 'chat' && sig.signal_data?.text) {
            setStreamMessages((prev) => [...prev.slice(-25), sig.signal_data]);
            return;
          }
          if (sig.signal_type === 'burst' && sig.signal_data?.emoji) {
            triggerBurst(sig.signal_data.emoji);
            if (sig.signal_data.banner) {
              setGiftBanner(sig.signal_data.banner);
              setTimeout(() => setGiftBanner(''), 3500);
            }
            return;
          }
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
          } catch (e) {
            console.log('WebRTC signal error:', e.message);
          }
        })
        .subscribe();
      sigChannelRef.current = sigChannel;

      if (activeCallUser && currentUser.id < activeCallUser.id) {
        await supabase.from('call_signals').insert({
          room_id: roomId,
          sender_id: currentUser.id,
          signal_type: 'ring',
          signal_data: { callerId: currentUser.id, callerName: myProfile?.full_name || 'Zenith VIP', calleeId: activeCallUser.id },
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
    const sendStreamChat = async (e) => {
    if (e) e.preventDefault();
    if (!chatInput.trim() || !activeRoomId || !currentUser) return;
    const msgObj = {
      id: Date.now(),
      sender: myProfile?.full_name || 'Member',
      text: chatInput.trim(),
    };
    setChatInput('');
    setStreamMessages((prev) => [...prev.slice(-25), msgObj]);
    await supabase.from('call_signals').insert({
      room_id: activeRoomId,
      sender_id: currentUser.id,
      signal_type: 'chat',
      signal_data: msgObj,
    });
  };

  const sendHeartBurst = async () => {
    triggerBurst('❤️');
    if (!activeRoomId || !currentUser) return;
    await supabase.from('call_signals').insert({
      room_id: activeRoomId,
      sender_id: currentUser.id,
      signal_type: 'burst',
      signal_data: { emoji: '❤️' },
    });
  };

  const handleGoLive = async (e) => {
    if (e) e.preventDefault();
    setLiveMessage('');
    if (!currentUser) { setLiveMessage('Sign in first to go live.'); return; }
    if (!roomTitle.trim()) { setLiveMessage('Enter a Stream Title first.'); return; }
    const banned = ['sex', 'porn', 'nude', 'xxx', 'naughty'];
    if (banned.some((w) => roomTitle.toLowerCase().includes(w))) {
      setLiveMessage('Title contains banned words. Keep it clean: Late Night Vibe, Truth/Dare, Music, etc.');
      return;
    }
    const { data, error } = await supabase
      .from('live_rooms')
      .insert({
        host_id: currentUser.id,
        host_name: myProfile?.full_name || currentUser.email?.split('@')[0] || 'Zenith Host',
        title: roomTitle.trim(),
        room_type: isLateNight ? 'late_night_lounge' : 'public_stream',
        is_late_night_18: isLateNight,
      })
      .select()
      .single();
    if (error) {
      setLiveMessage('Could not go live. Check RLS for live_rooms: ' + error.message);
      return;
    }
    setRoomTitle('');
    if (data) setActiveRoom(data);
  };

  const sendLiveGift = async (gift) => {
    if (!currentUser || !activeRoom) return;
    if (activeRoom.host_id === currentUser.id) {
      setLiveMessage('You cannot gift yourself. Let viewers gift you!');
      return;
    }
    if ((myProfile?.coins || 0) < gift.cost) {
      setLiveMessage(`Not enough Coins! You have ${myProfile?.coins || 0}c, need ${gift.cost}c. Top up in Wallet.`);
      return;
    }
    const { data: ok, error } = await supabase.rpc('send_zenith_gift', {
      p_sender_id: currentUser.id,
      p_receiver_id: activeRoom.host_id,
      p_gift_name: `Live: ${gift.name}`,
      p_cost: gift.cost,
    });
    if (error || !ok) {
      setLiveMessage('Gift failed. Check Wallet / RPC: ' + (error?.message || ''));
      return;
    }
    if (refreshProfile) await refreshProfile();
    const bannerText = `🎁 ${myProfile?.full_name || 'VIP'} sent ${gift.name} to ${activeRoom.host_name}!`;
    setGiftBanner(bannerText);
    triggerBurst(gift.icon || '🎁');
    setTimeout(() => setGiftBanner(''), 3500);

    if (activeRoomId) {
      await supabase.from('call_signals').insert({
        room_id: activeRoomId,
        sender_id: currentUser.id,
        signal_type: 'burst',
        signal_data: { emoji: gift.icon || '🎁', banner: bannerText },
      });
    }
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
    setStreamMessages(new Array());
  };

  if (activeRoom || activeCallUser) {
    const title = activeCallUser ? `HD Call: ${activeCallUser.full_name}` : activeRoom.title;
    return (
      <div className="zenith-card rounded-3xl overflow-hidden border border-amber-500/40 relative">
        <div className="relative h-96 bg-black">
          <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            className="w-24 h-32 object-cover rounded-2xl border-2 border-amber-400 absolute bottom-20 right-3 bg-slate-900 shadow-xl"
          />

          {/* Top Status & Duration Pill */}
          <div className="absolute top-3 left-3 right-3 flex justify-between items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span className="bg-rose-600 text-white text-[10px] font-black px-2.5 py-1 rounded-full animate-pulse">
                ● {connStatus}
              </span>
              <span className="bg-black/70 text-amber-300 text-[10px] font-mono font-bold px-2 py-1 rounded-full flex items-center gap-1">
                <Clock className="w-3 h-3" /> {formatDuration(callSeconds)}
              </span>
            </div>
            <button onClick={endSession} className="bg-black/75 hover:bg-rose-600 p-2 rounded-full text-white transition">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Gift Alert Banner */}
          {giftBanner && (
            <div className="absolute top-14 left-3 right-3 bg-gradient-to-r from-amber-500 to-fuchsia-600 text-white text-xs font-black px-3.5 py-2 rounded-2xl shadow-lg animate-bounce text-center">
              {giftBanner}
            </div>
          )}

          {/* Floating Reaction Bursts */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {floatingBursts.map((b) => (
              <span
                key={b.id}
                style={{ left: `${b.left}%` }}
                className="absolute bottom-24 text-3xl animate-bounce"
              >
                {b.emoji}
              </span>
            ))}
          </div>

          {/* Live Stream Chat Overlay */}
          {streamMessages.length > 0 && (
            <div className="absolute bottom-16 left-3 max-w-[65%] max-h-28 overflow-y-auto space-y-1 pointer-events-none">
              {streamMessages.slice(-4).map((m) => (
                <div key={m.id} className="bg-black/65 backdrop-blur-sm px-2.5 py-1 rounded-xl text-[11px] text-white">
                  <span className="font-black text-amber-300">{m.sender}: </span>
                  <span>{m.text}</span>
                </div>
              ))}
            </div>
          )}

          {/* Bottom Host Bar */}
          <div className="absolute bottom-2.5 left-3 right-3 bg-black/80 backdrop-blur p-2.5 rounded-2xl flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-bold text-xs text-amber-400 truncate">{title}</p>
              <p className="text-[10px] text-slate-300 truncate">
                {activeCallUser ? activeCallUser.country : `Host: ${activeRoom.host_name}`} • Clean & Moderated
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={sendHeartBurst}
                className="bg-rose-600/90 hover:bg-rose-500 p-2 rounded-xl text-white active:scale-90 transition"
                title="Send Love"
              >
                <Heart className="w-3.5 h-3.5 fill-white" />
              </button>
              {activeRoom && (
                <button
                  onClick={() => setShowGiftBar(!showGiftBar)}
                  className="zenith-gold px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1"
                >
                  <Gift className="w-3.5 h-3.5" /> Gift
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Live Chat Input Bar */}
        <form onSubmit={sendStreamChat} className="p-2.5 bg-[#090912] border-t border-white/10 flex gap-2">
          <input
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Say something nice in live chat..."
            className="flex-1 bg-[#121224] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
          />
          <button type="submit" className="zenith-royal px-3.5 rounded-xl text-xs font-bold flex items-center gap-1">
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

        {showGiftBar && activeRoom && (
          <div className="p-3 bg-[#0a0a14] border-t border-amber-500/20">
            <p className="text-[10px] text-slate-400 mb-2">Send gift to {activeRoom.host_name} — Creator gets 70%</p>
            <div className="grid grid-cols-2 gap-2">
              {LIVE_GIFTS.map((g) => (
                <button
                  key={g.name}
                  onClick={() => sendLiveGift(g)}
                  className="bg-[#06060c] border border-amber-500/30 py-2 px-2.5 rounded-xl text-xs font-bold flex justify-between hover:border-amber-400"
                >
                  <span>{g.name}</span>
                  <span className="text-amber-400">{g.cost}c</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {liveMessage && (
          <div className="mx-3 my-2 bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs p-2.5 rounded-xl">
            {liveMessage}
          </div>
        )}

        {/* Call / Stream Media Controls */}
        <div className="p-3 bg-[#06060c] flex justify-center items-center gap-3">
          <button
            onClick={() => {
              const v = !micOn;
              setMicOn(v);
              localStreamRef.current?.getAudioTracks().forEach((t) => (t.enabled = v));
            }}
            className="p-3 rounded-full bg-slate-800 hover:bg-slate-700"
            title={micOn ? 'Mute Mic' : 'Unmute Mic'}
          >
                     {micOn ? <Mic className="w-4 h-4 text-emerald-400" /> : <MicOff className="w-4 h-4 text-rose-400" />}
          </button>

          {!voiceOnly && (
            <>
              <button
                onClick={() => {
                  const v = !camOn;
                  setCamOn(v);
                  localStreamRef.current?.getVideoTracks().forEach((t) => (t.enabled = v));
                }}
                className="p-3 rounded-full bg-slate-800 hover:bg-slate-700"
                title={camOn ? 'Turn Camera Off' : 'Turn Camera On'}
              >
                {camOn ? <Video className="w-4 h-4 text-emerald-400" /> : <VideoOff className="w-4 h-4 text-rose-400" />}
              </button>
              <button
                onClick={flipCamera}
                className="p-3 rounded-full bg-slate-800 hover:bg-slate-700 text-amber-300"
                title="Flip Front / Back Camera"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </>
          )}

          <button onClick={endSession} className="px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-xs font-extrabold">
            End Call
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {incomingCall && (
        <div className="zenith-royal p-3.5 rounded-2xl flex items-center justify-between gap-2 animate-pulse">
          <div className="flex items-center gap-2">
            <PhoneIncoming className="w-5 h-5 text-amber-300" />
            <div>
              <p className="font-extrabold text-xs">Incoming Call: {incomingCall.callerName}</p>
              <p className="text-[10px] text-purple-200">Tap Answer to connect live</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIncomingCall(null)}
              className="bg-rose-600/90 px-2.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1"
            >
              <PhoneOff className="w-3.5 h-3.5" /> Decline
            </button>
            <button
              onClick={() => {
                setActiveCallUser({ id: incomingCall.callerId, full_name: incomingCall.callerName, country: 'Live Caller' });
                setIncomingCall(null);
              }}
              className="zenith-gold px-3.5 py-1.5 rounded-xl text-xs font-extrabold"
            >
              Answer
            </button>
          </div>
        </div>
      )}

      {liveMessage && (
        <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs p-3 rounded-xl">
          {liveMessage}
        </div>
      )}

      <form onSubmit={(e) => requireVip(() => handleGoLive(e))} className="zenith-card rounded-2xl p-4 space-y-2.5 border border-amber-500/20">
        <div className="flex justify-between items-center">
          <h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1">
            <Radio className="w-4 h-4 text-rose-500" /> Start a Live Stream
          </h3>
          <button
            type="button"
            onClick={() => setVoiceOnly(!voiceOnly)}
            className="text-[10px] bg-slate-800 px-2.5 py-1 rounded-lg text-amber-300 font-bold flex items-center gap-1"
          >
            <PhoneCall className="w-3 h-3" /> {voiceOnly ? 'Mode: Voice Only' : 'Mode: HD Video'}
          </button>
        </div>
        <input
          required
          placeholder="Stream Title (e.g., Late Night Vibe & Truth/Dare)"
          value={roomTitle}
          onChange={(e) => setRoomTitle(e.target.value)}
          className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white"
        />
        <div className="flex items-center justify-between gap-2">
          <label className="flex items-center gap-1.5 text-xs text-amber-300 font-bold">
            <input type="checkbox" checked={isLateNight} onChange={(e) => setIsLateNight(e.target.checked)} /> VIP Late-Night Lounge (18+, Clean)
          </label>
          <button type="submit" className="zenith-gold px-4 py-2 rounded-xl text-xs font-extrabold shrink-0">
            Go Live Now
          </button>
        </div>
        <p className="text-[10px] text-slate-400 flex items-center gap-1">
          <ShieldCheck className="w-3 h-3 text-emerald-400" /> Clean community. No explicit content. Violations = instant ban.
        </p>
      </form>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-400 flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-emerald-400" /> Active Global Live Streams
          </h3>
          <button onClick={fetchRooms} className="text-[10px] text-amber-400 font-bold flex items-center gap-1">
            <RefreshCw className="w-3 h-3" /> Refresh
          </button>
        </div>
        {rooms.length === 0 && (
          <p className="text-center text-xs text-slate-500 py-6">No live streams right now — tap Go Live Now above!</p>
        )}
        {rooms.map((r) => (
          <div key={r.id} className="zenith-card p-3.5 rounded-2xl flex items-center justify-between gap-2">
            <div>
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${r.is_late_night_18 ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                {r.is_late_night_18 ? '🌙 VIP LATE-NIGHT LOUNGE' : '● LIVE STREAM'}
              </span>
              <h4 className="font-bold text-sm mt-1">{r.title}</h4>
              <p className="text-[11px] text-slate-400">Host: {r.host_name} • Tap Watch to gift & chat</p>
            </div>
            <button onClick={() => requireVip(() => setActiveRoom(r))} className="zenith-royal px-4 py-2 rounded-xl text-xs font-extrabold">
              Watch
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
