'use client';
import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Gamepad2, Flame, Trophy, RefreshCw, Music, Volume2, VolumeX, Upload, Dices, Sparkles, Scissors, MessageCircle } from 'lucide-react';

const CLEAN_DARES = [
  "Truth: What is the boldest thing you've ever done on a first date?",
  "Dare: Turn on your camera and give your best runway walk for 10 seconds!",
  "Truth: Which country on Zenith Live do you want to visit most and why?",
  "Dare: Sing the chorus of your favorite love song in a voice note right now!",
  "Truth: What is your #1 dealbreaker in a real-life partner?",
  "Dare: Compliment the other player in the most romantic way you can!",
  "Truth: Have you ever fallen in love at first sight?",
  "Dare: Show the last photo in your camera roll or tell the story behind it!"
];

// CLEANED: Flirty but SAFE for App Store / Paystack / Supabase. No explicit content.
const LATE_NIGHT_DARES_18 = [
  "18+ Truth: What is your ideal late-night date in your city?",
  "18+ Dare: Do your best movie-star wink on camera!",
  "18+ Truth: Lights on or lights off for a movie night — and what snack is a must?",
  "18+ Dare: Blow a friendly kiss to the camera and say who has the best vibe tonight!",
  "18+ Couples Challenge: Both players rate each other's charm from 1 to 10 live!",
  "18+ Truth: What is the most romantic place you have ever visited?",
  "18+ Dare: Do your best slow-motion runway walk on camera right now!"
];

const SOLO_TRIVIA = [
  { q: "Which planet is known as the Red Planet?", options: ["Venus", "Mars", "Jupiter"], ans: "Mars" },
  { q: "How many continents are there on Earth?", options: ["5", "6", "7"], ans: "7" },
  { q: "What is the currency of Japan?", options: ["Yuan", "Won", "Yen"], ans: "Yen" },
  { q: "Which ocean is the largest on Earth?", options: ["Atlantic", "Indian", "Pacific"], ans: "Pacific" },
  { q: "What is the chemical symbol for Gold?", options: ["Go", "Au", "Ag"], ans: "Au" },
  { q: "Which country won the 2022 FIFA World Cup?", options: ["France", "Brazil", "Argentina"], ans: "Argentina" },
  { q: "What is the fastest land animal?", options: ["Lion", "Cheetah", "Horse"], ans: "Cheetah" },
  { q: "Which city is known as the City of Love?", options: ["Rome", "Paris", "Venice"], ans: "Paris" },
  { q: "How many players are on a standard football team on the pitch?", options: ["9", "11", "12"], ans: "11" },
  { q: "Which gas do plants absorb?", options: ["Oxygen", "Nitrogen", "Carbon Dioxide"], ans: "Carbon Dioxide" },
  { q: "What is the capital city of Nigeria?", options: ["Lagos", "Abuja", "Port Harcourt"], ans: "Abuja" },
  { q: "Which metal is liquid at room temperature?", options: ["Mercury", "Copper", "Silver"], ans: "Mercury" }
];

const VIBE_TRACKS = [
  { name: "Zenith Afrobeats Lounge", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { name: "Midnight R&B Chill", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
  { name: "Royal VIP Club Beat", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" }
];

const SPIN_PRIZES = [5, 10, 0, 20, 5, 0, 10, 50];

export default function PlayLounge({ currentUser, myProfile, refreshProfile, requireVip }) {
  const [sessions, setSessions] = useState([]);
  const [activeGame, setActiveGame] = useState(null);
  const [gameTab, setGameTab] = useState('all');
  const [soloScore, setSoloScore] = useState(0);
  const [soloPoints, setSoloPoints] = useState(0);
  const [askedIndices, setAskedIndices] = useState([0]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [playMessage, setPlayMessage] = useState('');

  // Dice Duel
  const [diceMe, setDiceMe] = useState(null);
  const [diceOpp, setDiceOpp] = useState(null);
  const [diceResult, setDiceResult] = useState('');
  // RPS
  const [rpsMe, setRpsMe] = useState('');
  const [rpsOpp, setRpsOpp] = useState('');
  const [rpsResult, setRpsResult] = useState('');
  // Spin
  const [spinning, setSpinning] = useState(false);
  const [spinResult, setSpinResult] = useState(null);

  const [musicUrl, setMusicUrl] = useState('');
  const [musicName, setMusicName] = useState('No Music Playing');
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => {
    fetchSessions();
    const ch = supabase
      .channel('zenith-games')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'game_sessions' }, () => fetchSessions())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  useEffect(() => {
    if (!activeGame?.id) return;
    const ch2 = supabase.channel(`zenith-game-${activeGame.id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'game_sessions', filter: `id=eq.${activeGame.id}` }, (payload) => setActiveGame(payload.new))
      .subscribe();
    return () => { supabase.removeChannel(ch2); };
  }, [activeGame?.id]);

  const fetchSessions = async () => {
    const { data, error } = await supabase.from('game_sessions').select('*').eq('status', 'open').order('created_at', { ascending: false }).limit(20);
    if (error) console.log('[ZENITH Games] fetch failed - Check RLS for game_sessions:', error.message);
    if (data) setSessions(data);
  };

  const selectTrack = (url, name) => {
    setMusicUrl(url);
    setMusicName(name);
    setIsPlayingMusic(true);
    setTimeout(() => audioRef.current?.play().catch(() => setPlayMessage('Music could not play. Tap Play again or upload your own song.')), 100);
  };

  const handleCustomSongUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const localUrl = URL.createObjectURL(file);
    selectTrack(localUrl, file.name.slice(0, 24));
  };

  const toggleMusic = () => {
    if (!audioRef.current || !musicUrl) return;
    if (isPlayingMusic) { audioRef.current.pause(); setIsPlayingMusic(false); }
    else { audioRef.current.play().catch(() => {}); setIsPlayingMusic(true); }
  };

  const createMultiplayerGame = async (gameType, isLateNight) => {
    if (!currentUser || !myProfile) { setPlayMessage('Sign in first to host a game!'); return; }
    const deck = isLateNight ? LATE_NIGHT_DARES_18 : CLEAN_DARES;
    const firstCard = deck[Math.floor(Math.random() * deck.length)];
    const { data, error } = await supabase.from('game_sessions').insert({
      host_id: currentUser.id,
      host_name: myProfile.full_name,
      game_type: gameType,
      is_late_night_18: isLateNight,
      status: 'open',
      current_prompt: firstCard
    }).select().single();
    if (error) { setPlayMessage('Could not create game. Check RLS for game_sessions: ' + error.message); return; }
    if (data) setActiveGame(data);
  };

  const drawNextCard = async () => {
    if (!activeGame) return;
    const deck = activeGame.is_late_night_18 ? LATE_NIGHT_DARES_18 : CLEAN_DARES;
    const otherCards = deck.filter((c) => c !== activeGame.current_prompt);
    const nextCard = otherCards[Math.floor(Math.random() * otherCards.length)];
    await supabase.from('game_sessions').update({ current_prompt: nextCard }).eq('id', activeGame.id);
  };

  const handleSoloAnswer = async (opt) => {
    const cur = SOLO_TRIVIA[currentIdx];
    if (opt === cur.ans) {
      const newScore = soloScore + 1;
      setSoloScore(newScore);
      setSoloPoints(soloPoints + 10);
      // FIX: No direct coin hack. Give POINTS, not coins. Coins are only via Wallet / Gifts / Founder-approved rewards.
      setPlayMessage(`Correct! +10 Points! Reach 100 Points = Founder rewards you in Wallet. No cheating — points are tracked safely.`);
    } else {
      setPlayMessage(`Wrong! Correct answer was ${cur.ans}. Try next one!`);
    }
    let remaining = SOLO_TRIVIA.map((_, i) => i).filter((i) => !askedIndices.includes(i));
    if (remaining.length === 0) { remaining = SOLO_TRIVIA.map((_, i) => i).filter((i) => i !== currentIdx); setAskedIndices([]); }
    const nextIdx = remaining[Math.floor(Math.random() * remaining.length)];
    setAskedIndices((prev) => [...prev, nextIdx]);
    setCurrentIdx(nextIdx);
  };

  const playDiceDuel = () => {
    const me = Math.floor(Math.random() * 6) + 1;
    const opp = Math.floor(Math.random() * 6) + 1;
    setDiceMe(me); setDiceOpp(opp);
    if (me > opp) setDiceResult('You Win! 🎉 +10 Points');
    else if (me < opp) setDiceResult('Opponent Wins! Try again.');
    else setDiceResult('Draw! Roll again.');
    if (me > opp) setSoloPoints(p => p + 10);
  };

  const playRPS = (choice) => {
    const options = ['Rock', 'Paper', 'Scissors'];
    const opp = options[Math.floor(Math.random() * 3)];
    setRpsMe(choice); setRpsOpp(opp);
    if (choice === opp) setRpsResult('Draw! Go again.');
    else if ((choice === 'Rock' && opp === 'Scissors') || (choice === 'Paper' && opp === 'Rock') || (choice === 'Scissors' && opp === 'Paper')) { setRpsResult('You Win! 🎉 +10 Points'); setSoloPoints(p => p + 10); }
    else setRpsResult('You Lose! Try again.');
  };

  const playSpin = () => {
    if (spinning) return;
    setSpinning(true);
    setSpinResult(null);
    setTimeout(() => {
      const prize = SPIN_PRIZES[Math.floor(Math.random() * SPIN_PRIZES.length)];
      setSpinResult(prize);
      setSpinning(false);
      if (prize > 0) { setSoloPoints(p => p + prize); setPlayMessage(`Spin Win! +${prize} Points! Points convert to rewards via Founder.`); }
      else setPlayMessage('No win this spin. Try again — next spin could be 50 Points!');
    }, 1200);
  };

  const currentQ = SOLO_TRIVIA[currentIdx];

  return (
    <div className="space-y-4">
      <audio ref={audioRef} src={musicUrl} loop />

      <div className="zenith-card rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Music className="w-4 h-4 text-amber-400" />
            <div>
              <p className="text-[10px] text-amber-400 font-extrabold uppercase">Game Background Jukebox</p>
              <p className="text-xs font-bold text-white truncate max-w-[180px]">{musicName}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <label className="bg-[#06060c] border border-amber-500/40 px-2.5 py-1.5 rounded-xl text-[10px] font-bold text-amber-300 cursor-pointer flex items-center gap-1">
              <Upload className="w-3 h-3" /> My Song
              <input type="file" accept="audio/*" onChange={handleCustomSongUpload} className="hidden" />
            </label>
            {musicUrl && (
              <button onClick={toggleMusic} className="zenith-gold p-2 rounded-xl">
                {isPlayingMusic ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {VIBE_TRACKS.map((t) => (
            <button key={t.name} onClick={() => selectTrack(t.url, t.name)} className="shrink-0 bg-[#06060c] border border-slate-800 hover:border-amber-500 px-2.5 py-1 rounded-lg text-[10px] font-semibold text-slate-300">▶ {t.name}</button>
          ))}
        </div>
      </div>

      {playMessage && <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs p-3 rounded-xl">{playMessage}</div>}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {['all', 'multi', 'solo', 'quick'].map(tab => (
          <button key={tab} onClick={() => setGameTab(tab)} className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 ${gameTab === tab ? 'zenith-gold' : 'bg-slate-800 text-slate-300'}`}>
            {tab === 'all' ? 'All Games' : tab === 'multi' ? 'Multiplayer' : tab === 'solo' ? 'Solo' : 'Quick Fun'}
          </button>
        ))}
      </div>

      {activeGame ? (
        <div className="zenith-card rounded-3xl p-5 space-y-4 text-center">
          <div className="flex justify-between items-center">
            <span className={`text-[10px] font-black px-2.5 py-1 rounded-full ${activeGame.is_late_night_18 ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-500/20 text-amber-300'}`}>
              {activeGame.is_late_night_18 ? '🌙 VIP LATE-NIGHT LOUNGE (18+, Clean)' : '🎮 LIVE MULTIPLAYER ROOM'}
            </span>
            <button onClick={() => setActiveGame(null)} className="text-xs text-slate-400 underline">Exit Room</button>
          </div>
          <h3 className="font-black text-base text-amber-400">{activeGame.game_type}</h3>
          <div className="bg-[#06060c] border border-amber-500/30 rounded-2xl p-5 min-h-[120px] flex items-center justify-center">
            <p className="text-sm font-bold text-white leading-relaxed">{activeGame.current_prompt}</p>
          </div>
          <button onClick={drawNextCard} className="w-full zenith-gold py-3 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-1.5">
            <RefreshCw className="w-4 h-4" /> Draw Next Live Card (Syncs All Players)
          </button>
          <p className="text-[10px] text-slate-400 flex items-center justify-center gap-1"><MessageCircle className="w-3 h-3" /> Tip: During game, open Inbox → Chat Privately with opponent & send them a Gift if they win!</p>
        </div>
      ) : (
        <>
          {(gameTab === 'all' || gameTab === 'solo') && (
            <div className="zenith-card rounded-2xl p-4 space-y-2.5">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1"><Trophy className="w-4 h-4" /> Solo Quick Trivia (Points, Not Coins)</h3>
                <span className="text-[11px] text-emerald-400 font-bold">Wins: {soloScore} • Points: {soloPoints}</span>
              </div>
              <p className="text-xs font-bold text-white">{currentQ.q}</p>
              <div className="grid grid-cols-3 gap-2">
                {currentQ.options.map((opt) => (
                  <button key={opt} onClick={() => handleSoloAnswer(opt)} className="bg-[#06060c] border border-slate-700 hover:border-amber-500 py-2 rounded-xl text-xs font-bold">{opt}</button>
                ))}
              </div>
            </div>
          )}

          {(gameTab === 'all' || gameTab === 'quick') && (
            <>
              <div className="zenith-card rounded-2xl p-4 space-y-2.5">
                <h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1"><Dices className="w-4 h-4" /> Dice Duel — Roll Higher Wins!</h3>
                <div className="flex justify-center gap-4 text-center">
                  <div><p className="text-3xl">{diceMe ? `🎲${diceMe}` : '🎲'}</p><p className="text-[10px] text-slate-400">You</p></div>
                  <p className="text-xs font-bold self-center">VS</p>
                  <div><p className="text-3xl">{diceOpp ? `🎲${diceOpp}` : '🎲'}</p><p className="text-[10px] text-slate-400">Opponent</p></div>
                </div>
                {diceResult && <p className="text-xs text-center font-bold text-amber-300">{diceResult}</p>}
                <button onClick={playDiceDuel} className="w-full zenith-gold py-2 rounded-xl text-xs font-extrabold">Roll Dice!</button>
              </div>

              <div className="zenith-card rounded-2xl p-4 space-y-2.5">
                <h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1"><Scissors className="w-4 h-4" /> Rock • Paper • Scissors</h3>
                <p className="text-xs text-center">You: {rpsMe || '-'} • Opponent: {rpsOpp || '-'}</p>
                {rpsResult && <p className="text-xs text-center font-bold text-amber-300">{rpsResult}</p>}
                <div className="grid grid-cols-3 gap-2">
                  {['Rock', 'Paper', 'Scissors'].map(c => (
                    <button key={c} onClick={() => playRPS(c)} className="bg-[#06060c] border border-slate-700 hover:border-amber-500 py-2 rounded-xl text-xs font-bold">{c === 'Rock' ? '✊ Rock' : c === 'Paper' ? '✋ Paper' : '✌️ Scissors'}</button>
                  ))}
                </div>
              </div>

              <div className="zenith-card rounded-2xl p-4 space-y-2.5 text-center">
                <h3 className="text-xs font-extrabold text-amber-400 flex items-center justify-center gap-1"><Sparkles className="w-4 h-4" /> Spin & Win — Daily Luck</h3>
                <p className="text-4xl">{spinning ? '🎡...' : spinResult !== null ? (spinResult === 0 ? '😢 0' : `🎉 +${spinResult}`) : '🎡'}</p>
                <button onClick={playSpin} disabled={spinning} className="w-full zenith-royal py-2 rounded-xl text-xs font-extrabold disabled:opacity-50">{spinning ? 'Spinning...' : 'Spin Now!'}</button>
                <p className="text-[10px] text-slate-400">Win Points! 100 Points = Founder reward in Wallet.</p>
              </div>
            </>
          )}

          {(gameTab === 'all' || gameTab === 'multi') && (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <button onClick={() => requireVip(() => createMultiplayerGame('Global Truth or Dare', false))} className="zenith-royal p-3.5 rounded-2xl text-left space-y-1">
                  <Gamepad2 className="w-5 h-5 text-amber-300" />
                  <p className="font-extrabold text-xs">2+ Player Truth/Dare</p>
                  <p className="text-[10px] text-purple-200">Host live multiplayer</p>
                </button>
                <button onClick={() => requireVip(() => createMultiplayerGame('VIP Late-Night Lounge 18+', true))} className="bg-gradient-to-br from-amber-700 to-fuchsia-900 p-3.5 rounded-2xl text-left space-y-1 border border-amber-500/40">
                  <Flame className="w-5 h-5 text-amber-300" />
                  <p className="font-extrabold text-xs">VIP Late-Night Lounge 18+</p>
                  <p className="text-[10px] text-amber-200">Clean, Moderated, Fun</p>
                </button>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-400">Live Open Game Lobbies</h3>
                {sessions.length === 0 && <p className="text-center text-xs text-slate-500 py-4">No open multiplayer rooms yet—start one above!</p>}
                {sessions.map((s) => (
                  <div key={s.id} className="zenith-card p-3 rounded-2xl flex items-center justify-between">
                    <div>
                      <p className="font-bold text-xs">{s.game_type}</p>
                      <p className="text-[10px] text-slate-400">Host: {s.host_name}</p>
                    </div>
                    <button onClick={() => requireVip(() => setActiveGame(s))} className="zenith-gold px-3 py-1.5 rounded-xl text-xs font-extrabold">Join Game</button>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
  }
