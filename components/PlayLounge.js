'use client';
import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Gamepad2, Flame, Trophy, RefreshCw, Music, Volume2, VolumeX, Upload, Dices, Sparkles, Scissors, MessageCircle, Brain, Zap, Timer, Heart, Eye, Target, Crown } from 'lucide-react';

const CLEAN_DARES = [
  "Truth: What is the boldest thing you've ever done on a first date?",
  "Dare: Turn on your camera and give your best runway walk for 10 seconds!",
  "Truth: Which country on Zenith Live do you want to visit most and why?",
  "Dare: Sing the chorus of your favorite love song in a voice note right now!",
  "Truth: What is your #1 dealbreaker in a real-life partner?",
  "Dare: Compliment the other player in the most romantic way you can!",
  "Truth: Have you ever fallen in love at first sight?",
  "Dare: Show the last photo in your camera roll or tell the story behind it!",
  "Truth: What is your love language? Words, Gifts, Touch, Time or Acts?",
  "Dare: Do your best Naija dance move on camera for 10 seconds!",
  "Truth: If you could take anyone on Zenith Live on a date, who would it be?",
  "Dare: Send a voice note saying 'You made my day' in your sweetest voice!",
];
const LATE_NIGHT_DARES_18 = [
  "18+ Truth: What is your ideal late-night date in your city?",
  "18+ Dare: Do your best movie-star wink on camera!",
  "18+ Truth: Lights on or lights off for a movie night — and what snack is a must?",
  "18+ Dare: Blow a friendly kiss to the camera and say who has the best vibe tonight!",
  "18+ Couples Challenge: Both players rate each other's charm from 1 to 10 live!",
  "18+ Truth: What is the most romantic place you have ever visited?",
  "18+ Dare: Do your best slow-motion runway walk on camera right now!",
  "18+ Truth: What is the sweetest compliment you have ever received?",
];
const SOLO_TRIVIA = [
  { q: "Which planet is known as the Red Planet?", options: ["Venus", "Mars", "Jupiter"], ans: "Mars" },
  { q: "How many continents are there on Earth?", options: ["5", "6", "7"], ans: "7" },
  { q: "What is the currency of Japan?", options: ["Yuan", "Won", "Yen"], ans: "Yen" },
  { q: "Which ocean is the largest?", options: ["Atlantic", "Indian", "Pacific"], ans: "Pacific" },
  { q: "Chemical symbol for Gold?", options: ["Go", "Au", "Ag"], ans: "Au" },
  { q: "Which country won 2022 FIFA World Cup?", options: ["France", "Brazil", "Argentina"], ans: "Argentina" },
  { q: "Fastest land animal?", options: ["Lion", "Cheetah", "Horse"], ans: "Cheetah" },
  { q: "City of Love?", options: ["Rome", "Paris", "Venice"], ans: "Paris" },
  { q: "Players on football pitch per team?", options: ["9", "11", "12"], ans: "11" },
  { q: "Gas plants absorb?", options: ["Oxygen", "Nitrogen", "Carbon Dioxide"], ans: "Carbon Dioxide" },
  { q: "Capital of Nigeria?", options: ["Lagos", "Abuja", "Port Harcourt"], ans: "Abuja" },
  { q: "Metal liquid at room temp?", options: ["Mercury", "Copper", "Silver"], ans: "Mercury" },
  { q: "Which Nigerian artist sang 'Calm Down'?", options: ["Burna Boy", "Rema", "Davido"], ans: "Rema" },
  { q: "Which city is in Edo State?", options: ["Benin City", "Enugu", "Ibadan"], ans: "Benin City" },
  { q: "How many days in a leap year?", options: ["365", "366", "364"], ans: "366" },
  { q: "What is 15 + 27?", options: ["40", "42", "44"], ans: "42" },
  { q: "Which fruit is yellow and curved?", options: ["Apple", "Banana", "Grape"], ans: "Banana" },
  { q: "Who sang 'Unavailable' with Musa Keys?", options: ["Davido", "Wizkid", "Asake"], ans: "Davido" },
  { q: "Largest continent?", options: ["Africa", "Asia", "Europe"], ans: "Asia" },
  { q: "What do bees make?", options: ["Milk", "Honey", "Silk"], ans: "Honey" },
];
const EMOJI_QUIZ = [
  { emojis: "🦁👑", hint: "King of the jungle + Crown", options: ["Lion King", "Tiger King", "Cat King"], ans: "Lion King" },
  { emojis: "❤️🔥", hint: "Love + Fire", options: ["Burning Love", "Cold Love", "Sweet Love"], ans: "Burning Love" },
  { emojis: "🌙⭐", hint: "Night sky", options: ["Sunny Day", "Starry Night", "Rainy Day"], ans: "Starry Night" },
  { emojis: "🍕🧀", hint: "Italian food", options: ["Pizza", "Burger", "Pasta"], ans: "Pizza" },
];
const VIBE_TRACKS = [
  { name: "Zenith Afrobeats Lounge", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { name: "Midnight R&B Chill", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
  { name: "Royal VIP Club Beat", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" }
];
const SPIN_PRIZES = [5, 10, 0, 20, 5, 0, 10, 50];
const MEMORY_EMOJIS = ['❤️','🔥','⭐','🎵','🌙','💎','🦁','🍕'];
const DICE_DOTS = { 1: [4], 2: [0,8], 3: [0,4,8], 4: [0,2,6,8], 5: [0,2,4,6,8], 6: [0,2,3,5,6,8] };

export default function PlayLounge({ currentUser, myProfile, refreshProfile, requireVip, onOpenChat }) {
  const [sessions, setSessions] = useState([]);
  const [activeGame, setActiveGame] = useState(null);
  const [gameTab, setGameTab] = useState('all');
  const [soloScore, setSoloScore] = useState(0);
  const [soloPoints, setSoloPoints] = useState(0);
  const [askedIndices, setAskedIndices] = useState([0]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [playMessage, setPlayMessage] = useState('');
  const [diceMe, setDiceMe] = useState(null);
  const [diceOpp, setDiceOpp] = useState(null);
  const [diceResult, setDiceResult] = useState('');
  const [diceRolling, setDiceRolling] = useState(false);
  const [rpsMe, setRpsMe] = useState('');
  const [rpsOpp, setRpsOpp] = useState('');
  const [rpsResult, setRpsResult] = useState('');
  const [rpsFighting, setRpsFighting] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [spinResult, setSpinResult] = useState(null);
  const [spinDeg, setSpinDeg] = useState(0);
  const [musicUrl, setMusicUrl] = useState('');
  const [musicName, setMusicName] = useState('No Music Playing');
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const audioRef = useRef(null);
  // NEW GAMES
  const [memoryCards, setMemoryCards] = useState([]);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState([]);
  const [memoryMoves, setMemoryMoves] = useState(0);
  const [tapCount, setTapCount] = useState(0);
  const [tapActive, setTapActive] = useState(false);
  const [tapTime, setTapTime] = useState(10);
  const [cardNum, setCardNum] = useState(7);
  const [higherLowerResult, setHigherLowerResult] = useState('');
  const [emojiIdx, setEmojiIdx] = useState(0);
  const [reactionState, setReactionState] = useState('idle');
  const [reactionMs, setReactionMs] = useState(null);
  const reactionTimeout = useRef(null);
  const reactionStart = useRef(0);

  useEffect(() => { resetMemory(); }, []);
  useEffect(() => { fetchSessions(); const ch = supabase.channel('zenith-games').on('postgres_changes', { event: '*', schema: 'public', table: 'game_sessions' }, () => fetchSessions()).subscribe(); return () => { supabase.removeChannel(ch); }; }, []);
  useEffect(() => { if (!activeGame?.id) return; const ch2 = supabase.channel(`zenith-game-${activeGame.id}`).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'game_sessions', filter: `id=eq.${activeGame.id}` }, (payload) => setActiveGame(payload.new)).subscribe(); return () => { supabase.removeChannel(ch2); }; }, [activeGame?.id]);

  const fetchSessions = async () => { const { data, error } = await supabase.from('game_sessions').select('*').eq('status', 'open').order('created_at', { ascending: false }).limit(20); if (error) console.log('[ZENITH Games] fetch failed:', error.message); if (data) setSessions(data); };
  const selectTrack = (url, name) => { setMusicUrl(url); setMusicName(name); setIsPlayingMusic(true); setTimeout(() => audioRef.current?.play().catch(() => setPlayMessage('Music could not play. Tap Play again or upload your own song.')), 100); };
  const handleCustomSongUpload = (e) => { const file = e.target.files?.[0]; if (!file) return; const localUrl = URL.createObjectURL(file); selectTrack(localUrl, file.name.slice(0, 24)); };
  const toggleMusic = () => { if (!audioRef.current || !musicUrl) return; if (isPlayingMusic) { audioRef.current.pause(); setIsPlayingMusic(false); } else { audioRef.current.play().catch(() => {}); setIsPlayingMusic(true); } };
  const createMultiplayerGame = async (gameType, isLateNight) => { if (!currentUser || !myProfile) { setPlayMessage('Sign in first to host a game!'); return; } const deck = isLateNight ? LATE_NIGHT_DARES_18 : CLEAN_DARES; const firstCard = deck[Math.floor(Math.random() * deck.length)]; const { data, error } = await supabase.from('game_sessions').insert({ host_id: currentUser.id, host_name: myProfile.full_name, game_type: gameType, is_late_night_18: isLateNight, status: 'open', current_prompt: firstCard }).select().single(); if (error) { setPlayMessage('Could not create game: ' + error.message); return; } if (data) setActiveGame(data); };
  const drawNextCard = async () => { if (!activeGame) return; const deck = activeGame.is_late_night_18 ? LATE_NIGHT_DARES_18 : CLEAN_DARES; const otherCards = deck.filter((c) => c !== activeGame.current_prompt); const nextCard = otherCards[Math.floor(Math.random() * otherCards.length)]; await supabase.from('game_sessions').update({ current_prompt: nextCard }).eq('id', activeGame.id); };
    const playDiceDuel = () => {
    if (diceRolling) return; setDiceRolling(true); setDiceResult('Rolling... 🎲');
    let ticks = 0; const iv = setInterval(() => { setDiceMe(Math.floor(Math.random()*6)+1); setDiceOpp(Math.floor(Math.random()*6)+1); ticks++; if (ticks > 8) { clearInterval(iv); const me = Math.floor(Math.random()*6)+1; const opp = Math.floor(Math.random()*6)+1; setDiceMe(me); setDiceOpp(opp); setDiceRolling(false); if (me > opp) { setDiceResult('You Win! 🎉 +10 Points'); setSoloPoints(p=>p+10); } else if (me < opp) setDiceResult('Opponent Wins! Try again.'); else setDiceResult('Draw! Roll again.'); } }, 100);
  };
  const renderDice = (val) => { if (!val) return <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center text-2xl shadow-lg">🎲</div>; return <div className={`w-16 h-16 rounded-2xl bg-white grid grid-cols-3 grid-rows-3 p-2 shadow-[0_8px_20px_rgba(0,0,0,0.5)] ${diceRolling ? 'animate-bounce' : ''}`}>{Array.from({length:9}).map((_,i)=>(<span key={i} className={`w-2.5 h-2.5 rounded-full self-center justify-self-center ${DICE_DOTS[val].includes(i) ? 'bg-black' : 'bg-transparent'}`} />))}</div>; };
  const playRPS = (choice) => {
    if (rpsFighting) return; setRpsFighting(true); setRpsMe(choice); setRpsOpp('...'); setRpsResult('Fighting... ⚔️');
    setTimeout(() => { const options = ['Rock','Paper','Scissors']; const opp = options[Math.floor(Math.random()*3)]; setRpsOpp(opp); setRpsFighting(false); if (choice===opp) setRpsResult('Draw! Go again.'); else if ((choice==='Rock'&&opp==='Scissors')||(choice==='Paper'&&opp==='Rock')||(choice==='Scissors'&&opp==='Paper')) { setRpsResult('You Win! 🎉 +10 Points'); setSoloPoints(p=>p+10); } else setRpsResult('You Lose! Try again.'); }, 600);
  };
  const playSpin = () => { if (spinning) return; setSpinning(true); setSpinResult(null); const extra = 1440 + Math.floor(Math.random()*360); setSpinDeg(d=>d+extra); setTimeout(() => { const prize = SPIN_PRIZES[Math.floor(Math.random()*SPIN_PRIZES.length)]; setSpinResult(prize); setSpinning(false); if (prize>0) { setSoloPoints(p=>p+prize); setPlayMessage(`Spin Win! +${prize} Points! 🎉`); } else setPlayMessage('No win this spin. Try again — next could be 50!'); }, 1500); };
  // MEMORY
  const resetMemory = () => { const deck = [...MEMORY_EMOJIS, ...MEMORY_EMOJIS].map((e,i)=>({ id:i, emoji:e })).sort(()=>Math.random()-0.5); setMemoryCards(deck); setFlipped([]); setMatched([]); setMemoryMoves(0); };
  const flipCard = (id) => { if (flipped.length===2 || flipped.includes(id) || matched.includes(id)) return; const nf=[...flipped,id]; setFlipped(nf); if (nf.length===2) { setMemoryMoves(m=>m+1); const [a,b]=nf; const ca=memoryCards.find(c=>c.id===a); const cb=memoryCards.find(c=>c.id===b); if (ca.emoji===cb.emoji) { setTimeout(()=>{ setMatched(prev=>[...prev,a,b]); setFlipped([]); setSoloPoints(p=>p+10); setPlayMessage('Match! ❤️ +10 Points'); if (matched.length+2===memoryCards.length) setPlayMessage(`You finished Memory in ${memoryMoves+1} moves! Amazing! 🏆 +50 Points`); if (matched.length+2===memoryCards.length) setSoloPoints(p=>p+50); },500); } else setTimeout(()=>setFlipped([]),700); } };
  // SPEED TAP
  const startTap = () => { setTapCount(0); setTapTime(10); setTapActive(true); const iv=setInterval(()=>{ setTapTime(t=>{ if(t<=1){ clearInterval(iv); setTapActive(false); setPlayMessage(`Speed Tap Done! You tapped ${tapCount} times! 🔥`); if(tapCount>=30){ setSoloPoints(p=>p+20); setPlayMessage(`SPEED KING! ${tapCount} taps = +20 Points! ⚡`); } return 0; } return t-1; }); },1000); };
  // HIGHER / LOWER
  const playHigherLower = (guess) => { const next = Math.floor(Math.random()*13)+1; const win = (guess==='higher' && next>cardNum) || (guess==='lower' && next<cardNum); setHigherLowerResult(win ? `Correct! Card was ${next} 🎉 +10 Points` : `Wrong! Card was ${next}. Was ${cardNum}`); if (win) setSoloPoints(p=>p+10); setCardNum(next); };
  // EMOJI QUIZ
  const answerEmoji = (opt) => { const cur=EMOJI_QUIZ[emojiIdx]; if(opt===cur.ans){ setSoloPoints(p=>p+10); setPlayMessage('Correct! Lovely! ❤️ +10 Points'); } else setPlayMessage(`Wrong! It was ${cur.ans}`); setEmojiIdx((emojiIdx+1)%EMOJI_QUIZ.length); };
  // REACTION
  const startReaction = () => { setReactionState('waiting'); setReactionMs(null); setPlayMessage('Wait for GREEN... then TAP fast!'); reactionTimeout.current=setTimeout(()=>{ reactionStart.current=Date.now(); setReactionState('go'); }, 1500+Math.random()*2500); };
  const tapReaction = () => { if (reactionState==='waiting') { clearTimeout(reactionTimeout.current); setReactionState('idle'); setPlayMessage('Too early! Wait for GREEN! 😅'); } else if (reactionState==='go') { const ms=Date.now()-reactionStart.current; setReactionMs(ms); setReactionState('done'); setPlayMessage(ms<300 ? `LIGHTNING! ${ms}ms ⚡ +20 Points!` : `Your reaction: ${ms}ms`); if(ms<300) setSoloPoints(p=>p+20); } };
  const currentQ = SOLO_TRIVIA[currentIdx];

  return (
    <div className="space-y-4">
      <audio ref={audioRef} src={musicUrl} loop />
      <div className="bg-gradient-to-r from-amber-500 via-fuchsia-600 to-purple-700 rounded-2xl p-3.5 flex items-center justify-between shadow-[0_10px_30px_rgba(217,70,239,0.4)]">
        <div><p className="text-[10px] font-black tracking-widest text-white/80">🏆 YOUR POINTS</p><p className="text-2xl font-black text-white">{soloPoints} <span className="text-xs font-bold">pts</span> • {soloScore} wins</p><p className="text-[10px] text-white/80">100 pts = Founder reward in Wallet</p></div>
        <div className="text-4xl animate-bounce">🎮</div>
      </div>
      <div className="zenith-card rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2"><Music className="w-4 h-4 text-amber-400" /><div><p className="text-[10px] text-amber-400 font-extrabold uppercase">Game Jukebox 🎵</p><p className="text-xs font-bold text-white truncate max-w-[180px]">{musicName}</p></div></div>
          <div className="flex items-center gap-1.5"><label className="bg-[#06060c] border border-amber-500/40 px-2.5 py-1.5 rounded-xl text-[10px] font-bold text-amber-300 cursor-pointer flex items-center gap-1"><Upload className="w-3 h-3" /> My Song<input type="file" accept="audio/*" onChange={handleCustomSongUpload} className="hidden" /></label>{musicUrl && (<button onClick={toggleMusic} className="zenith-gold p-2 rounded-xl">{isPlayingMusic ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}</button>)}</div>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">{VIBE_TRACKS.map((t) => (<button key={t.name} onClick={() => selectTrack(t.url, t.name)} className="shrink-0 bg-[#06060c] border border-slate-800 hover:border-amber-500 px-2.5 py-1 rounded-lg text-[10px] font-semibold text-slate-300">▶ {t.name}</button>))}</div>
      </div>
      {playMessage && <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs p-3 rounded-xl font-bold">{playMessage}</div>}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {['all','multi','solo','quick'].map(tab => (<button key={tab} onClick={() => setGameTab(tab)} className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 ${gameTab===tab ? 'zenith-gold' : 'bg-slate-800 text-slate-300'}`}>{tab==='all'?'🎮 All Games':tab==='multi'?'👥 Multiplayer':tab==='solo'?'🧠 Solo':'⚡ Quick Fun'}</button>))}
      </div>
      {activeGame ? (
        <div className="zenith-card rounded-3xl p-5 space-y-4 text-center border-2 border-amber-500/40">
          <div className="flex justify-between items-center"><span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300">{activeGame.is_late_night_18 ? '🌙 VIP LATE-NIGHT LOUNGE (18+, Clean)' : '🎮 LIVE MULTIPLAYER ROOM'}</span><button onClick={() => setActiveGame(null)} className="text-xs text-slate-400 underline">Exit Room</button></div>
          <h3 className="font-black text-base text-amber-400">{activeGame.game_type}</h3>
          <p className="text-[11px] text-slate-400">Host: {activeGame.host_name}</p>
          <div className="bg-gradient-to-br from-purple-900 to-[#06060c] border border-amber-500/30 rounded-2xl p-5 min-h-[120px] flex items-center justify-center"><p className="text-sm font-bold text-white leading-relaxed">{activeGame.current_prompt}</p></div>
          <button onClick={drawNextCard} className="w-full zenith-gold py-3 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-1.5"><RefreshCw className="w-4 h-4" /> Draw Next Live Card</button>
          <button onClick={() => { if (onOpenChat) onOpenChat({ id: activeGame.host_id, full_name: activeGame.host_name, name: activeGame.host_name }); else setPlayMessage('Open Inbox → Chat Privately to message opponent.'); }} className="w-full bg-emerald-500 py-3 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-1.5"><MessageCircle className="w-4 h-4" /> Chat Privately With Opponent — FREE</button>
          <p className="text-[10px] text-slate-400">Tip: Send a Gift in Inbox if they win! 🎁</p>
        </div>
      ) : (
        <>
          {(gameTab==='all'||gameTab==='solo') && (
            <div className="zenith-card rounded-2xl p-4 space-y-2.5 bg-gradient-to-br from-[#1a1a2e] to-[#0a0a14]">
              <div className="flex justify-between items-center"><h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1"><Trophy className="w-4 h-4" /> 🧠 Solo Trivia — Naija + World</h3><span className="text-[11px] text-emerald-400 font-bold">Wins: {soloScore}</span></div>
              <p className="text-xs font-bold text-white text-sm">{currentQ.q}</p>
              <div className="grid grid-cols-3 gap-2">{currentQ.options.map((opt) => (<button key={opt} onClick={() => handleSoloAnswer(opt)} className="bg-[#06060c] border border-slate-700 hover:border-amber-500 hover:scale-105 transition py-2.5 rounded-xl text-xs font-bold">{opt}</button>))}</div>
            </div>
          )}
  const handleSoloAnswer = async (opt) => { const cur = SOLO_TRIVIA[currentIdx]; if (opt === cur.ans) { setSoloScore(s=>s+1); setSoloPoints(p=>p+10); setPlayMessage(`Correct! +10 Points! 🎉`); } else { setPlayMessage(`Wrong! Correct was ${cur.ans}. Try next!`); } let remaining = SOLO_TRIVIA.map((_, i) => i).filter((i) => !askedIndices.includes(i)); if (remaining.length === 0) { remaining = SOLO_TRIVIA.map((_, i) => i).filter((i) => i !== currentIdx); setAskedIndices([]); } const nextIdx = remaining[Math.floor(Math.random() * remaining.length)]; setAskedIndices((prev) => [...prev, nextIdx]); setCurrentIdx(nextIdx); };
          {(gameTab==='all'||gameTab==='quick') && (
            <>
              {/* VISUAL DICE DUEL */}
              <div className="zenith-card rounded-2xl p-4 space-y-3 bg-gradient-to-br from-red-900/40 to-[#0a0a14]">
                <h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1"><Dices className="w-4 h-4" /> 🎲 Dice Duel — Real 3D Dice!</h3>
                <div className="flex justify-center items-center gap-6 bg-[#06060c] rounded-2xl py-4">
                  <div className="text-center"><div className="flex justify-center">{renderDice(diceMe)}</div><p className="text-[10px] text-slate-400 mt-1 font-bold">YOU</p></div>
                  <p className="text-lg font-black text-amber-400 animate-pulse">VS</p>
                  <div className="text-center"><div className="flex justify-center">{renderDice(diceOpp)}</div><p className="text-[10px] text-slate-400 mt-1 font-bold">OPPONENT</p></div>
                </div>
                {diceResult && <p className="text-xs text-center font-black text-amber-300">{diceResult}</p>}
                <button onClick={playDiceDuel} disabled={diceRolling} className="w-full zenith-gold py-2.5 rounded-xl text-xs font-extrabold disabled:opacity-50">{diceRolling ? 'Rolling... 🎲' : '🎲 Roll Dice!'}</button>
              </div>

              {/* VISUAL RPS ARENA */}
              <div className="zenith-card rounded-2xl p-4 space-y-3 bg-gradient-to-br from-blue-900/40 to-[#0a0a14]">
                <h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1"><Scissors className="w-4 h-4" /> ✊✋✌️ Rock Paper Scissors — Battle Arena</h3>
                <div className="flex justify-center items-center gap-4 bg-[#06060c] rounded-2xl py-4">
                  <div className="text-center"><p className={`text-5xl ${rpsFighting ? 'animate-bounce' : ''}`}>{rpsMe==='Rock'?'✊':rpsMe==='Paper'?'✋':rpsMe==='Scissors'?'✌️':'❓'}</p><p className="text-[10px] text-slate-400 font-bold">YOU</p></div>
                  <p className="text-lg font-black text-red-400">⚔️</p>
                  <div className="text-center"><p className={`text-5xl ${rpsFighting ? 'animate-bounce' : ''}`}>{rpsOpp==='Rock'?'✊':rpsOpp==='Paper'?'✋':rpsOpp==='Scissors'?'✌️':'❓'}</p><p className="text-[10px] text-slate-400 font-bold">OPPONENT</p></div>
                </div>
                {rpsResult && <p className="text-xs text-center font-black text-amber-300">{rpsResult}</p>}
                <div className="grid grid-cols-3 gap-2">{['Rock','Paper','Scissors'].map(c => (<button key={c} onClick={() => playRPS(c)} className="bg-[#06060c] border border-slate-700 hover:border-amber-500 hover:scale-105 transition py-3 rounded-xl text-2xl">{c==='Rock'?'✊':c==='Paper'?'✋':'✌️'}<p className="text-[10px] font-bold">{c}</p></button>))}</div>
              </div>

              {/* VISUAL SPIN WHEEL */}
              <div className="zenith-card rounded-2xl p-4 space-y-3 text-center bg-gradient-to-br from-purple-900/40 to-[#0a0a14]">
                <h3 className="text-xs font-extrabold text-amber-400 flex items-center justify-center gap-1"><Sparkles className="w-4 h-4" /> 🎡 Spin & Win — Real Wheel</h3>
                <div className="relative w-36 h-36 mx-auto">
                  <div className="absolute -top-1 left-1/2 -translate-x-1/2 z-10 text-2xl">▼</div>
                  <div className="w-36 h-36 rounded-full border-4 border-amber-400 overflow-hidden shadow-[0_0_25px_rgba(251,191,36,0.5)] transition-transform duration-[1500ms] ease-out" style={{ transform: `rotate(${spinDeg}deg)`, background: 'conic-gradient(#f59e0b 0 45deg, #7c3aed 45deg 90deg, #ef4444 90deg 135deg, #10b981 135deg 180deg, #3b82f6 180deg 225deg, #ec4899 225deg 270deg, #f59e0b 270deg 315deg, #111 315deg 360deg)' }}>
                    <div className="absolute inset-0 flex items-center justify-center"><div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-2xl font-black shadow">⭐</div></div>
                  </div>
                </div>
                <p className="text-2xl font-black text-amber-300">{spinning ? 'Spinning... 🎡' : spinResult !== null ? (spinResult===0 ? '😢 0 Points' : `🎉 +${spinResult} Points!`) : 'Tap Spin!'}</p>
                <button onClick={playSpin} disabled={spinning} className="w-full zenith-royal py-2.5 rounded-xl text-xs font-extrabold disabled:opacity-50">{spinning ? 'Spinning...' : '🎡 Spin Now!'}</button>
              </div>

              {/* MEMORY MATCH */}
              <div className="zenith-card rounded-2xl p-4 space-y-3 bg-gradient-to-br from-pink-900/40 to-[#0a0a14]">
                <div className="flex justify-between items-center"><h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1"><Brain className="w-4 h-4" /> 🧠 Memory Match — Lovely!</h3><button onClick={resetMemory} className="text-[10px] bg-white/10 px-2 py-1 rounded-lg font-bold">Reset</button></div>
                <p className="text-[10px] text-slate-400">Moves: {memoryMoves} • Match all pairs = +50 Bonus</p>
                <div className="grid grid-cols-4 gap-2">{memoryCards.map(c => { const isUp = flipped.includes(c.id) || matched.includes(c.id); return (<button key={c.id} onClick={()=>flipCard(c.id)} className={`h-14 rounded-xl text-2xl transition-all ${isUp ? 'bg-amber-400 scale-100' : 'bg-gradient-to-br from-purple-600 to-fuchsia-700 hover:scale-105'}`}>{isUp ? c.emoji : '✨'}</button>); })}</div>
              </div>

              {/* SPEED TAP */}
              <div className="zenith-card rounded-2xl p-4 space-y-3 text-center bg-gradient-to-br from-emerald-900/40 to-[#0a0a14]">
                <h3 className="text-xs font-extrabold text-amber-400 flex items-center justify-center gap-1"><Zap className="w-4 h-4" /> ⚡ Speed Tap — 10 Sec Challenge!</h3>
                <p className="text-4xl font-black text-white">{tapCount} <span className="text-sm text-slate-400">taps</span></p>
                <p className="text-xs font-bold text-amber-300">Time: {tapTime}s {tapActive ? '— TAP FAST!' : ''}</p>
                {!tapActive ? <button onClick={startTap} className="w-full zenith-gold py-3 rounded-xl text-xs font-extrabold">▶ Start Speed Tap</button> : <button onClick={()=>setTapCount(c=>c+1)} className="w-full bg-red-500 active:scale-95 py-6 rounded-2xl text-2xl font-black animate-pulse">👆 TAP ME!</button>}
                <p className="text-[10px] text-slate-400">30+ taps = +20 Points! Can you beat it?</p>
              </div>

              {/* HIGHER / LOWER */}
              <div className="zenith-card rounded-2xl p-4 space-y-3 text-center bg-gradient-to-br from-amber-900/40 to-[#0a0a14]">
                <h3 className="text-xs font-extrabold text-amber-400 flex items-center justify-center gap-1"><Target className="w-4 h-4" /> 🃏 Higher / Lower</h3>
                <div className="w-20 h-28 mx-auto bg-white rounded-xl flex items-center justify-center shadow-xl"><span className="text-4xl font-black text-black">{cardNum}</span></div>
                <p className="text-xs text-slate-300">Will next card be Higher or Lower than {cardNum}?</p>
                {higherLowerResult && <p className="text-xs font-bold text-amber-300">{higherLowerResult}</p>}
                <div className="grid grid-cols-2 gap-2"><button onClick={()=>playHigherLower('higher')} className="bg-emerald-500 py-2.5 rounded-xl text-xs font-extrabold">▲ Higher</button><button onClick={()=>playHigherLower('lower')} className="bg-red-500 py-2.5 rounded-xl text-xs font-extrabold">▼ Lower</button></div>
              </div>

              {/* EMOJI LOVE QUIZ */}
              <div className="zenith-card rounded-2xl p-4 space-y-3 text-center bg-gradient-to-br from-rose-900/40 to-[#0a0a14]">
                <h3 className="text-xs font-extrabold text-amber-400 flex items-center justify-center gap-1"><Heart className="w-4 h-4" /> ❤️ Emoji Love Quiz</h3>
                <p className="text-5xl">{EMOJI_QUIZ[emojiIdx].emojis}</p>
                <p className="text-[11px] text-slate-400">Hint: {EMOJI_QUIZ[emojiIdx].hint}</p>
                <div className="grid grid-cols-3 gap-2">{EMOJI_QUIZ[emojiIdx].options.map(o => (<button key={o} onClick={()=>answerEmoji(o)} className="bg-[#06060c] border border-slate-700 hover:border-pink-500 py-2 rounded-xl text-xs font-bold">{o}</button>))}</div>
              </div>

              {/* REACTION TIME */}
              <div className="zenith-card rounded-2xl p-4 space-y-3 text-center bg-gradient-to-br from-slate-800 to-[#0a0a14]">
                <h3 className="text-xs font-extrabold text-amber-400 flex items-center justify-center gap-1"><Timer className="w-4 h-4" /> ⏱️ Reaction Time</h3>
                {reactionState==='idle' && <button onClick={startReaction} className="w-full bg-blue-600 py-4 rounded-2xl text-xs font-extrabold">▶ Start — Wait for GREEN</button>}
                {reactionState==='waiting' && <button className="w-full bg-red-600 py-8 rounded-2xl text-sm font-black">🔴 WAIT... DON'T TAP YET</button>}
                {reactionState==='go' && <button onClick={tapReaction} className="w-full bg-emerald-500 py-8 rounded-2xl text-lg font-black animate-pulse">🟢 TAP NOW!</button>}
                {reactionState==='done' && <><p className="text-2xl font-black text-white">{reactionMs}ms</p><button onClick={startReaction} className="w-full zenith-gold py-2.5 rounded-xl text-xs font-extrabold">Try Again</button></>}
                <p className="text-[10px] text-slate-400">Under 300ms = Lightning +20 Points!</p>
              </div>
            </>
          )}
          {(gameTab==='all'||gameTab==='multi') && (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <button onClick={() => requireVip(() => createMultiplayerGame('Global Truth or Dare', false))} className="zenith-royal p-3.5 rounded-2xl text-left space-y-1"><Gamepad2 className="w-5 h-5 text-amber-300" /><p className="font-extrabold text-xs">2+ Player Truth/Dare</p><p className="text-[10px] text-purple-200">Host live multiplayer</p></button>
                <button onClick={() => requireVip(() => createMultiplayerGame('VIP Late-Night Lounge 18+', true))} className="bg-gradient-to-br from-amber-700 to-fuchsia-900 p-3.5 rounded-2xl text-left space-y-1 border border-amber-500/40"><Flame className="w-5 h-5 text-amber-300" /><p className="font-extrabold text-xs">VIP Late-Night Lounge 18+</p><p className="text-[10px] text-amber-200">Clean, Moderated, Fun</p></button>
              </div>
              <div className="space-y-2"><h3 className="text-xs font-bold text-slate-400">🔥 Live Open Game Lobbies</h3>{sessions.length===0 && <p className="text-center text-xs text-slate-500 py-4">No open rooms yet — start one above!</p>}{sessions.map((s) => (<div key={s.id} className="zenith-card p-3 rounded-2xl flex items-center justify-between"><div><p className="font-bold text-xs">{s.game_type}</p><p className="text-[10px] text-slate-400">Host: {s.host_name}</p></div><button onClick={() => requireVip(() => setActiveGame(s))} className="zenith-gold px-3 py-1.5 rounded-xl text-xs font-extrabold">Join Game</button></div>))}</div>
            </>
          )}
        </>
      )}
    </div>
  );
                                                                                                                                                                                                                                                                                                                                                                                                                        }
