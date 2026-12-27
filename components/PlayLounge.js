'use client';
import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import {
  Gamepad2, Flame, Trophy, RefreshCw, Music, Play, Pause, Square,
  Upload, Dices, Sparkles, Scissors, MessageCircle, Brain, Zap,
  Timer, Heart, Target, Crown, Lock, Award, CheckCircle2, XCircle, Wallet
} from 'lucide-react';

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
  { grade: 1, q: "Which planet is known as the Red Planet?", options: ["Venus", "Mars", "Jupiter", "Saturn"], ans: "Mars" },
  { grade: 1, q: "Capital city of Nigeria?", options: ["Lagos", "Abuja", "Port Harcourt", "Kano"], ans: "Abuja" },
  { grade: 1, q: "Which city is the capital of Edo State?", options: ["Benin City", "Auchi", "Ekpoma", "Uromi"], ans: "Benin City" },
  { grade: 1, q: "Which Nigerian artist sang 'Calm Down'?", options: ["Burna Boy", "Rema", "Davido", "Wizkid"], ans: "Rema" },
  { grade: 1, q: "What is the currency of Japan?", options: ["Yuan", "Won", "Yen", "Ringgit"], ans: "Yen" },
  { grade: 1, q: "Chemical symbol for Gold?", options: ["Go", "Au", "Ag", "Gd"], ans: "Au" },
  { grade: 1, q: "Which country won the 2022 FIFA World Cup?", options: ["France", "Brazil", "Argentina", "Croatia"], ans: "Argentina" },
  { grade: 1, q: "Who sang 'Unavailable' with Musa Keys?", options: ["Davido", "Wizkid", "Asake", "Omah Lay"], ans: "Davido" },
  { grade: 2, q: "In what year did Nigeria gain independence?", options: ["1957", "1960", "1963", "1966"], ans: "1960" },
  { grade: 2, q: "Which river is the longest in Africa?", options: ["Niger", "Congo", "Nile", "Zambezi"], ans: "Nile" },
  { grade: 2, q: "What is the smallest prime number greater than 20?", options: ["21", "23", "27", "29"], ans: "23" },
  { grade: 2, q: "Which Nigerian won the Grammy for 'Twice As Tall'?", options: ["Wizkid", "Burna Boy", "Tems", "Davido"], ans: "Burna Boy" },
  { grade: 2, q: "Which element has the atomic number 1?", options: ["Helium", "Oxygen", "Hydrogen", "Carbon"], ans: "Hydrogen" },
  { grade: 2, q: "How many states are in Nigeria (excluding FCT)?", options: ["35", "36", "37", "38"], ans: "36" },
  { grade: 2, q: "Which planet has the most moons in our solar system?", options: ["Jupiter", "Saturn", "Uranus", "Neptune"], ans: "Saturn" },
  { grade: 2, q: "What is 17 x 6?", options: ["92", "98", "102", "112"], ans: "102" },
  { grade: 3, q: "Who was Nigeria's first Prime Minister?", options: ["Nnamdi Azikiwe", "Abubakar Tafawa Balewa", "Obafemi Awolowo", "Ahmadu Bello"], ans: "Abubakar Tafawa Balewa" },
  { grade: 3, q: "What is the speed of light in vacuum (approx)?", options: ["300,000 km/s", "150,000 km/s", "30,000 km/s", "3,000 km/s"], ans: "300,000 km/s" },
  { grade: 3, q: "Which African country was never colonized?", options: ["Ghana", "Ethiopia", "Kenya", "Senegal"], ans: "Ethiopia" },
  { grade: 3, q: "What is the square root of 729?", options: ["23", "26", "27", "29"], ans: "27" },
  { grade: 3, q: "Which layer of Earth's atmosphere contains the ozone layer?", options: ["Troposphere", "Stratosphere", "Mesosphere", "Thermosphere"], ans: "Stratosphere" },
  { grade: 3, q: "In which year did Nigeria become a Republic?", options: ["1960", "1962", "1963", "1967"], ans: "1963" },
  { grade: 3, q: "Which organ produces insulin in the human body?", options: ["Liver", "Pancreas", "Kidney", "Spleen"], ans: "Pancreas" },
  { grade: 3, q: "What is the capital of Australia?", options: ["Sydney", "Melbourne", "Canberra", "Perth"], ans: "Canberra" },
];

const EMOJI_QUIZ = [
  { emojis: "🦁👑", hint: "King of the jungle + Crown", options: ["Lion King", "Tiger King", "Cat King", "Jungle Prince"], ans: "Lion King" },
  { emojis: "❤️🔥", hint: "Passionate romance", options: ["Burning Love", "Cold Heart", "Sweet Kiss", "Hot Summer"], ans: "Burning Love" },
  { emojis: "🌙⭐", hint: "Midnight sky", options: ["Sunny Day", "Starry Night", "Rainy Cloud", "Full Moon"], ans: "Starry Night" },
  { emojis: "🇳🇬⚽🦅", hint: "Nigerian football pride", options: ["Super Eagles", "Black Stars", "Indomitable Lions", "Atlas Lions"], ans: "Super Eagles" },
  { emojis: "💎💍👰", hint: "Big wedding question", options: ["Proposal", "Birthday", "Graduation", "Anniversary"], ans: "Proposal" },
  { emojis: "🌍✈️🧳", hint: "Exploring the world", options: ["World Tour", "Staycation", "Road Trip", "Space Flight"], ans: "World Tour" },
];

const WORD_SCRAMBLES = [
  { grade: 1, scrambled: "S O G A L", hint: "Nigeria's commercial heartbeat", ans: "LAGOS" },
  { grade: 1, scrambled: "H T I N E Z", hint: "Our live social platform", ans: "ZENITH" },
  { grade: 1, scrambled: "D N O M A I D", hint: "Precious gemstone", ans: "DIAMOND" },
  { grade: 2, scrambled: "A B U J A", hint: "Federal Capital Territory", ans: "ABUJA" },
  { grade: 2, scrambled: "S T A E B O R F A", hint: "Global Nigerian music genre", ans: "AFROBEATS" },
  { grade: 2, scrambled: "E C N A M O R", hint: "Love & affection", ans: "ROMANCE" },
  { grade: 3, scrambled: "N O I P M A H C", hint: "Undefeated winner", ans: "CHAMPION" },
  { grade: 3, scrambled: "Y T I S R E V I N U", hint: "Higher institution of learning", ans: "UNIVERSITY" },
];

const VIBE_TRACKS = [
  { name: "Zenith Afrobeats Lounge", url: "https://soundhelix.com" },
  { name: "Midnight R&B Chill", url: "https://soundhelix.com" },
  { name: "Royal VIP Club Beat", url: "https://soundhelix.com" }
];

const SPIN_PRIZES = Array.of(5, 0, 10, 0, 15, 0, 20, 40);
const MEMORY_EMOJIS = ['❤️', '🔥', '⭐', '🎵', '🌙', '💎', '🦁', '👑'];
const DICE_DOTS = {
  1: Array.of(4),
  2: Array.of(0, 8),
  3: Array.of(0, 4, 8),
  4: Array.of(0, 2, 6, 8),
  5: Array.of(0, 2, 4, 6, 8),
  6: Array.of(0, 2, 3, 5, 6, 8),
};

const GRADE_CONFIG = {
  1: { label: "Grade 1 • Rookie", triviaTime: 15, memoryMaxMoves: 18, tapTarget: 45, hlStreakTarget: 3, reactionMaxMs: 280, rewardMult: 1 },
  2: { label: "Grade 2 • Pro", triviaTime: 10, memoryMaxMoves: 14, tapTarget: 55, hlStreakTarget: 4, reactionMaxMs: 245, rewardMult: 1.5 },
  3: { label: "Grade 3 • Master", triviaTime: 7, memoryMaxMoves: 12, tapTarget: 65, hlStreakTarget: 5, reactionMaxMs: 215, rewardMult: 2 },
};

const SIMON_COLORS = [
  { id: 0, name: "Gold", bg: "bg-amber-400", dim: "bg-amber-500/25 border-amber-500/40" },
  { id: 1, name: "Purple", bg: "bg-purple-500", dim: "bg-purple-500/25 border-purple-500/40" },
  { id: 2, name: "Emerald", bg: "bg-emerald-400", dim: "bg-emerald-500/25 border-emerald-500/40" },
  { id: 3, name: "Rose", bg: "bg-rose-500", dim: "bg-rose-500/25 border-rose-500/40" },
];

export default function PlayLounge({ currentUser, myProfile, refreshProfile, requireVip, onOpenChat, onOpenWallet }) {
  const [sessions, setSessions] = useState([]);
  const [activeGame, setActiveGame] = useState(null);
  const [gameTab, setGameTab] = useState('all');

  const [selectedGrade, setSelectedGrade] = useState(1);
  const [soloScore, setSoloScore] = useState(0);
  const [soloPoints, setSoloPoints] = useState(0);
  const [walletCoins, setWalletCoins] = useState(myProfile?.coins ?? 0);
  const [savingCoins, setSavingCoins] = useState(false);
  const [playMessage, setPlayMessage] = useState('');

  const [currentIdx, setCurrentIdx] = useState(0);
  const [triviaTimeLeft, setTriviaTimeLeft] = useState(15);
  const [triviaStreak, setTriviaStreak] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [triviaLocked, setTriviaLocked] = useState(false);

  const [musicUrl, setMusicUrl] = useState('');
  const [musicName, setMusicName] = useState('No Music Playing');
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const [musicProgress, setMusicProgress] = useState(0);
  const [musicDuration, setMusicDuration] = useState(0);
  const audioRef = useRef(null);

  const [diceMe, setDiceMe] = useState(null);
  const [diceOpp, setDiceOpp] = useState(null);
  const [diceRoundMe, setDiceRoundMe] = useState(0);
  const [diceRoundOpp, setDiceRoundOpp] = useState(0);
  const [diceResult, setDiceResult] = useState('');
  const [diceRolling, setDiceRolling] = useState(false);

  const [rpsMe, setRpsMe] = useState('');
  const [rpsOpp, setRpsOpp] = useState('');
  const [rpsMeWins, setRpsMeWins] = useState(0);
  const [rpsOppWins, setRpsOppWins] = useState(0);
  const [rpsResult, setRpsResult] = useState('');
  const [rpsFighting, setRpsFighting] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [spinResult, setSpinResult] = useState(null);
  const [spinDeg, setSpinDeg] = useState(0);

  const [memoryCards, setMemoryCards] = useState(new Array());
  const [flipped, setFlipped] = useState(new Array());
  const [matched, setMatched] = useState(new Array());
  const [memoryMoves, setMemoryMoves] = useState(0);
  const [memoryFailed, setMemoryFailed] = useState(false);

  const [tapCount, setTapCount] = useState(0);
  const [tapActive, setTapActive] = useState(false);
  const [tapTime, setTapTime] = useState(10);
  const tapCountRef = useRef(0);

  const [cardNum, setCardNum] = useState(7);
  const [hlStreak, setHlStreak] = useState(0);
  const [higherLowerResult, setHigherLowerResult] = useState('');

  const [emojiIdx, setEmojiIdx] = useState(0);

  const [reactionState, setReactionState] = useState('idle');
  const [reactionMs, setReactionMs] = useState(null);
  const reactionTimeout = useRef(null);
  const reactionStart = useRef(0);

  const [vaultSecret, setVaultSecret] = useState(() => String(Math.floor(100 + Math.random() * 900)));
  const [vaultGuess, setVaultGuess] = useState('');
  const [vaultHistory, setVaultHistory] = useState(new Array());
  const [vaultSolved, setVaultSolved] = useState(false);

  const [simonSeq, setSimonSeq] = useState(new Array());
  const [simonUserIdx, setSimonUserIdx] = useState(0);
  const [simonLit, setSimonLit] = useState(null);
  const [simonStatus, setSimonStatus] = useState('idle');
  const [simonRound, setSimonRound] = useState(0);

  const [scrambleIdx, setScrambleIdx] = useState(0);
  const [scrambleInput, setScrambleInput] = useState('');
  const [scrambleFeedback, setScrambleFeedback] = useState('');

  useEffect(() => {
    if (typeof myProfile?.coins === 'number') {
      setWalletCoins(myProfile.coins);
    }
  }, [myProfile?.coins]);

  useEffect(() => {
    const key = `zenith_play_stats_${currentUser?.id || 'guest'}`;
    try {
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      if (saved) {
        if (typeof saved.soloPoints === 'number') setSoloPoints(saved.soloPoints);
        if (typeof saved.soloScore === 'number') setSoloScore(saved.soloScore);
        if (typeof saved.selectedGrade === 'number') setSelectedGrade(saved.selectedGrade);
      }
    } catch (e) {}
  }, [currentUser?.id]);

  useEffect(() => {
    const key = `zenith_play_stats_${currentUser?.id || 'guest'}`;
    try {
      localStorage.setItem(key, JSON.stringify({ soloPoints, soloScore, selectedGrade }));
    } catch (e) {}
  }, [soloPoints, soloScore, selectedGrade, currentUser?.id]);

  const gradeCfg = GRADE_CONFIG[selectedGrade];
  const playerLevel = Math.min(20, Math.floor(soloPoints / 50) + 1);
  const levelProgress = (soloPoints % 50) * 2;

  const awardCoins = async (basePts, msg) => {
    const earned = Math.round(basePts * gradeCfg.rewardMult);
    const nextPts = soloPoints + earned;
    const nextWins = soloScore + 1;
    setSoloPoints(nextPts);
    setSoloScore(nextWins);

    if (currentUser?.id) {
      setSavingCoins(true);
      const currentBalance = typeof walletCoins === 'number' ? walletCoins : (myProfile?.coins || 0);
      const updatedCoins = currentBalance + earned;
      setWalletCoins(updatedCoins);
      const { error } = await supabase
        .from('profiles')
        .update({ coins: updatedCoins })
        .eq('id', currentUser.id);
      if (!error && refreshProfile) {
        await refreshProfile();
      }
      setSavingCoins(false);
      setPlayMessage(`${msg} (+${earned} Zenith Coins saved to Wallet! 🪙)`);
    } else {
      setPlayMessage(`${msg} (+${earned} pts • Sign in to save to Wallet)`);
    }
  };
    const gradeQuestions = SOLO_TRIVIA.filter((item) => item.grade <= selectedGrade);
  const currentQ = gradeQuestions[currentIdx % gradeQuestions.length] || SOLO_TRIVIA[0];

  const gradeScrambles = WORD_SCRAMBLES.filter((w) => w.grade <= selectedGrade);
  const currentScramble = gradeScrambles[scrambleIdx % gradeScrambles.length] || WORD_SCRAMBLES[0];

  useEffect(() => {
    setTriviaTimeLeft(gradeCfg.triviaTime);
    setSelectedAnswer(null);
    setTriviaLocked(false);
  }, [selectedGrade, currentIdx]);

  useEffect(() => {
    if (triviaLocked || activeGame) return;
    if (gameTab !== 'all' && gameTab !== 'solo') return;
    const timer = setInterval(() => {
      setTriviaTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setTriviaLocked(true);
          setTriviaStreak(0);
          setPlayMessage(`⏰ Time's up! Correct answer was "${currentQ.ans}". Streak reset!`);
          setTimeout(() => {
            setCurrentIdx((i) => (i + 1) % gradeQuestions.length);
          }, 1400);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [currentIdx, triviaLocked, selectedGrade, activeGame, gameTab]);

  const handleSoloAnswer = (opt) => {
    if (triviaLocked) return;
    setTriviaLocked(true);
    setSelectedAnswer(opt);
    if (opt === currentQ.ans) {
      const nextStreak = triviaStreak + 1;
      setTriviaStreak(nextStreak);
      const streakBonus = nextStreak >= 3 ? 10 : 5;
      awardCoins(streakBonus, nextStreak >= 3 ? `🔥 ${nextStreak}x Trivia Streak!` : `✅ Correct!`);
    } else {
      setTriviaStreak(0);
      setPlayMessage(`❌ Wrong! "${opt}" is incorrect — Answer: ${currentQ.ans}`);
    }
    setTimeout(() => {
      setCurrentIdx((i) => (i + 1) % gradeQuestions.length);
    }, 1200);
  };

  useEffect(() => { resetMemory(); }, [selectedGrade]);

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
    const ch2 = supabase
      .channel(`zenith-game-${activeGame.id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'game_sessions', filter: `id=eq.${activeGame.id}` }, (payload) => setActiveGame(payload.new))
      .subscribe();
    return () => { supabase.removeChannel(ch2); };
  }, [activeGame?.id]);

  const fetchSessions = async () => {
    const { data, error } = await supabase.from('game_sessions').select('*').eq('status', 'open').order('created_at', { ascending: false }).limit(20);
    if (error) console.log('[ZENITH Games] fetch failed:', error.message);
    if (data) setSessions(data);
  };

  const selectTrack = (url, name) => {
    setMusicUrl(url);
    setMusicName(name);
    setMusicProgress(0);
    setIsPlayingMusic(true);
    setTimeout(() => {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {
          setIsPlayingMusic(false);
          setPlayMessage('Tap Play ▶️ in the Jukebox to start music.');
        });
      }
    }, 100);
  };

  const handleCustomSongUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const localUrl = URL.createObjectURL(file);
    selectTrack(localUrl, file.name.slice(0, 26));
  };

  const toggleMusic = () => {
    if (!audioRef.current || !musicUrl) return;
    if (isPlayingMusic) {
      audioRef.current.pause();
      setIsPlayingMusic(false);
    } else {
      audioRef.current.play().then(() => setIsPlayingMusic(true)).catch(() => {});
    }
  };

  const stopMusic = () => {
    if (!audioRef.current) return;
    audioRef.current.pause();
    audioRef.current.currentTime = 0;
    setIsPlayingMusic(false);
    setMusicProgress(0);
  };

  const formatSecs = (s) => {
    if (!s || isNaN(s)) return '0:00';
    const mins = Math.floor(s / 60);
    const secs = Math.floor(s % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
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
    if (error) { setPlayMessage('Could not create game: ' + error.message); return; }
    if (data) setActiveGame(data);
  };

  const drawNextCard = async () => {
    if (!activeGame) return;
    const deck = activeGame.is_late_night_18 ? LATE_NIGHT_DARES_18 : CLEAN_DARES;
    const otherCards = deck.filter((c) => c !== activeGame.current_prompt);
    const nextCard = otherCards[Math.floor(Math.random() * otherCards.length)];
    await supabase.from('game_sessions').update({ current_prompt: nextCard }).eq('id', activeGame.id);
  };

  const playDiceDuel = () => {
    if (diceRolling) return;
    setDiceRolling(true);
    setDiceResult('Rolling... 🎲');
    let ticks = 0;
    const iv = setInterval(() => {
      setDiceMe(Math.floor(Math.random() * 6) + 1);
      setDiceOpp(Math.floor(Math.random() * 6) + 1);
      ticks++;
      if (ticks > 8) {
        clearInterval(iv);
        const me = Math.floor(Math.random() * 6) + 1;
        const oppRaw = Math.floor(Math.random() * 6) + 1;
        const opp = selectedGrade >= 2 && oppRaw < 5 && Math.random() < 0.35 ? oppRaw + 1 : oppRaw;
        setDiceMe(me);
        setDiceOpp(opp);
        setDiceRolling(false);

        if (me > opp) {
          const nextMe = diceRoundMe + 1;
          if (nextMe >= 2) {
            setDiceRoundMe(0);
            setDiceRoundOpp(0);
            setDiceResult('🏆 Match Won (2 Rounds)! Coins Awarded!');
            awardCoins(12, '🎲 Dice Champion!');
          } else {
            setDiceRoundMe(nextMe);
            setDiceResult(`Round Won! (${nextMe} - ${diceRoundOpp}) Win 1 more round!`);
          }
        } else if (me < opp) {
          const nextOpp = diceRoundOpp + 1;
          if (nextOpp >= 2) {
            setDiceRoundMe(0);
            setDiceRoundOpp(0);
            setDiceResult('💀 House Won Best-of-3! Match Reset.');
          } else {
            setDiceRoundOpp(nextOpp);
            setDiceResult(`Opponent took round (${diceRoundMe} - ${nextOpp})`);
          }
        } else {
          setDiceResult('Tie Roll! Roll again.');
        }
      }
    }, 95);
  };

  const renderDice = (val) => {
    if (!val) return <div className="w-16 h-16 rounded-2xl bg-white/95 flex items-center justify-center text-2xl shadow-lg">🎲</div>;
    return (
      <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br from-white to-slate-200 grid grid-cols-3 grid-rows-3 p-2.5 shadow-[0_8px_20px_rgba(0,0,0,0.6)] border border-white ${diceRolling ? 'animate-bounce' : ''}`}>
        {Array.from({ length: 9 }).map((_, i) => (
          <span key={i} className={`w-2.5 h-2.5 rounded-full self-center justify-self-center ${DICE_DOTS[val].includes(i) ? 'bg-slate-900 shadow-inner' : 'bg-transparent'}`} />
        ))}
      </div>
    );
  };
    const playRPS = (choice) => {
    if (rpsFighting) return;
    setRpsFighting(true);
    setRpsMe(choice);
    setRpsOpp('...');
    setRpsResult('Clashing... ⚔️');
    setTimeout(() => {
      const options = ['Rock', 'Paper', 'Scissors'];
      const counter = { Rock: 'Paper', Paper: 'Scissors', Scissors: 'Rock' };
      const smartChance = selectedGrade === 1 ? 0.33 : selectedGrade === 2 ? 0.45 : 0.55;
      const opp = Math.random() < smartChance ? counter[choice] : options[Math.floor(Math.random() * 3)];
      setRpsOpp(opp);
      setRpsFighting(false);

      if (choice === opp) {
        setRpsResult('Draw! Strike again.');
      } else if ((choice === 'Rock' && opp === 'Scissors') || (choice === 'Paper' && opp === 'Rock') || (choice === 'Scissors' && opp === 'Paper')) {
        const nextW = rpsMeWins + 1;
        if (nextW >= 2) {
          setRpsMeWins(0);
          setRpsOppWins(0);
          setRpsResult('🏆 Battle Won (2-0 / 2-1)!');
          awardCoins(10, '⚔️ Arena Victor!');
        } else {
          setRpsMeWins(nextW);
          setRpsResult(`Point You! (${nextW} - ${rpsOppWins})`);
        }
      } else {
        const nextL = rpsOppWins + 1;
        if (nextL >= 2) {
          setRpsMeWins(0);
          setRpsOppWins(0);
          setRpsResult('💀 Opponent Won the Series! Try again.');
        } else {
          setRpsOppWins(nextL);
          setRpsResult(`Opponent scored (${rpsMeWins} - ${nextL})`);
        }
      }
    }, 550);
  };

  const playSpin = () => {
    if (spinning) return;
    setSpinning(true);
    setSpinResult(null);
    const extra = 1800 + Math.floor(Math.random() * 360);
    setSpinDeg((d) => d + extra);
    setTimeout(() => {
      const prize = SPIN_PRIZES[Math.floor(Math.random() * SPIN_PRIZES.length)];
      setSpinResult(prize);
      setSpinning(false);
      if (prize > 0) {
        awardCoins(prize, `🎡 Wheel Jackpot`);
      } else {
        setPlayMessage('😢 Empty slot! Spin again to try your luck.');
      }
    }, 1600);
  };

  const resetMemory = () => {
    const deck = [...MEMORY_EMOJIS, ...MEMORY_EMOJIS].map((e, i) => ({ id: i, emoji: e })).sort(() => Math.random() - 0.5);
    setMemoryCards(deck);
    setFlipped([]);
    setMatched([]);
    setMemoryMoves(0);
    setMemoryFailed(false);
  };

  const flipCard = (id) => {
    if (memoryFailed || flipped.length === 2 || flipped.includes(id) || matched.includes(id)) return;
    const nf = [...flipped, id];
    setFlipped(nf);
    if (nf.length === 2) {
      const nextMoves = memoryMoves + 1;
      setMemoryMoves(nextMoves);
      const [a, b] = nf;
      const ca = memoryCards.find((c) => c.id === a);
      const cb = memoryCards.find((c) => c.id === b);
      if (ca.emoji === cb.emoji) {
        setTimeout(() => {
          const newMatched = [...matched, a, b];
          setMatched(newMatched);
          setFlipped([]);
          if (newMatched.length === memoryCards.length) {
            awardCoins(30, `🧠 Memory Cleared in ${nextMoves} moves!`);
          } else if (nextMoves >= gradeCfg.memoryMaxMoves) {
            setMemoryFailed(true);
            setPlayMessage(`❌ Out of moves (${gradeCfg.memoryMaxMoves} max)! Tap Reset to retry.`);
          }
        }, 420);
      } else {
        setTimeout(() => {
          setFlipped([]);
          if (nextMoves >= gradeCfg.memoryMaxMoves) {
            setMemoryFailed(true);
            setPlayMessage(`❌ Out of moves (${gradeCfg.memoryMaxMoves} max)! Tap Reset to retry.`);
          }
        }, 650);
      }
    }
  };

  const startTap = () => {
    setTapCount(0);
    tapCountRef.current = 0;
    setTapTime(10);
    setTapActive(true);
    const iv = setInterval(() => {
      setTapTime((t) => {
        if (t <= 1) {
          clearInterval(iv);
          setTapActive(false);
          const finalTaps = tapCountRef.current;
          if (finalTaps >= gradeCfg.tapTarget) {
            awardCoins(20, `⚡ ${finalTaps} taps cleared ${gradeCfg.tapTarget} target!`);
          } else {
            setPlayMessage(`⏱️ ${finalTaps} taps — Need ${gradeCfg.tapTarget}+ on ${gradeCfg.label} for coins!`);
          }
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  const playHigherLower = (guess) => {
    const next = Math.floor(Math.random() * 13) + 1;
    const win = (guess === 'higher' && next > cardNum) || (guess === 'lower' && next < cardNum);
    if (win) {
      const nextStreak = hlStreak + 1;
      if (nextStreak >= gradeCfg.hlStreakTarget) {
        setHlStreak(0);
        setHigherLowerResult(`🔥 ${nextStreak}-Card Streak Completed! Card was ${next}`);
        awardCoins(20, `🃏 High-Low Streak Master!`);
      } else {
        setHlStreak(nextStreak);
        setHigherLowerResult(`✅ Card was ${next}! Streak: ${nextStreak}/${gradeCfg.hlStreakTarget}`);
      }
    } else {
      setHlStreak(0);
      setHigherLowerResult(`❌ Busted! Card was ${next} (previous ${cardNum}). Streak reset!`);
    }
    setCardNum(next);
  };

  const answerEmoji = (opt) => {
    const cur = EMOJI_QUIZ[emojiIdx];
    if (opt === cur.ans) {
      awardCoins(8, '❤️ Emoji Decoded!');
    } else {
      setPlayMessage(`❌ Wrong! "${cur.emojis}" means ${cur.ans}`);
    }
    setEmojiIdx((emojiIdx + 1) % EMOJI_QUIZ.length);
  };

  const startReaction = () => {
    setReactionState('waiting');
    setReactionMs(null);
    setPlayMessage('Wait for GREEN... then TAP fast!');
    reactionTimeout.current = setTimeout(() => {
      reactionStart.current = Date.now();
      setReactionState('go');
    }, 1600 + Math.random() * 2600);
  };

  const tapReaction = () => {
    if (reactionState === 'waiting') {
      clearTimeout(reactionTimeout.current);
      setReactionState('idle');
      setPlayMessage('Too early! Wait for GREEN! 😅');
    } else if (reactionState === 'go') {
      const ms = Date.now() - reactionStart.current;
      setReactionMs(ms);
      setReactionState('done');
      if (ms <= gradeCfg.reactionMaxMs) {
        awardCoins(20, `⚡ Lightning ${ms}ms!`);
      } else {
        setPlayMessage(`⏱️ ${ms}ms — Beat ${gradeCfg.reactionMaxMs}ms on ${gradeCfg.label} to win coins!`);
      }
    }
  };

  const submitVaultGuess = () => {
    if (vaultSolved || vaultGuess.length !== 3 || !/^\d{3}$/.test(vaultGuess)) {
      setPlayMessage('Enter a 3-digit number (e.g., 472)');
      return;
    }
    if (vaultGuess === vaultSecret) {
      setVaultSolved(true);
      setVaultHistory([...vaultHistory, { code: vaultGuess, exact: 3, close: 0 }]);
      awardCoins(35, `🔐 Vault Cracked (${vaultSecret})!`);
      return;
    }
    let exact = 0;
    let close = 0;
    const secArr = vaultSecret.split('');
    const gusArr = vaultGuess.split('');
    const usedSec = [false, false, false];
    const usedGus = [false, false, false];

    for (let i = 0; i < 3; i++) {
      if (gusArr[i] === secArr[i]) {
        exact++;
        usedSec[i] = true;
        usedGus[i] = true;
      }
    }
    for (let i = 0; i < 3; i++) {
      if (usedGus[i]) continue;
      for (let j = 0; j < 3; j++) {
        if (!usedSec[j] && gusArr[i] === secArr[j]) {
          close++;
          usedSec[j] = true;
          break;
        }
      }
    }
    const nextHist = [...vaultHistory, { code: vaultGuess, exact, close }];
    setVaultHistory(nextHist);
    setVaultGuess('');
    if (nextHist.length >= 6) {
      setVaultSolved(true);
      setPlayMessage(`🚨 Vault Locked! Secret code was ${vaultSecret}. Tap New Code!`);
    }
  };

  const resetVault = () => {
    setVaultSecret(String(Math.floor(100 + Math.random() * 900)));
    setVaultGuess('');
    setVaultHistory([]);
    setVaultSolved(false);
  };

  const playSimonSequence = (seq) => {
    setSimonStatus('showing');
    setSimonUserIdx(0);
    seq.forEach((padId, step) => {
      setTimeout(() => setSimonLit(padId), step * 600 + 250);
      setTimeout(() => setSimonLit(null), step * 600 + 520);
    });
    setTimeout(() => setSimonStatus('input'), seq.length * 600 + 300);
  };

  const startSimon = () => {
    const startLen = selectedGrade + 2;
    const initial = Array.from({ length: startLen }, () => Math.floor(Math.random() * 4));
    setSimonSeq(initial);
    setSimonRound(1);
    playSimonSequence(initial);
  };

  const handleSimonTap = (padId) => {
    if (simonStatus !== 'input') return;
    setSimonLit(padId);
    setTimeout(() => setSimonLit(null), 180);

    if (padId !== simonSeq[simonUserIdx]) {
      setSimonStatus('fail');
      setPlayMessage('❌ Wrong pad! Pattern broken — tap Start to retry.');
      return;
    }

    const nextIdx = simonUserIdx + 1;
    if (nextIdx === simonSeq.length) {
      if (simonRound >= 2) {
        setSimonStatus('idle');
        awardCoins(25, `🌈 Pattern Master (${simonSeq.length}-step sequence)!`);
      } else {
        const extended = [...simonSeq, Math.floor(Math.random() * 4)];
        setSimonSeq(extended);
        setSimonRound(2);
        setPlayMessage('✅ Round 1 cleared! Watch the longer pattern...');
        setTimeout(() => playSimonSequence(extended), 800);
      }
    } else {
      setSimonUserIdx(nextIdx);
    }
  };

  const checkScramble = () => {
    if (!scrambleInput.trim()) return;
    if (scrambleInput.trim().toUpperCase() === currentScramble.ans) {
      setScrambleFeedback(`✅ Solved: ${currentScramble.ans}!`);
      awardCoins(15, `🔤 Deciphered "${currentScramble.ans}"!`);
      setScrambleInput('');
      setTimeout(() => {
        setScrambleFeedback('');
        setScrambleIdx((i) => (i + 1) % gradeScrambles.length);
      }, 1100);
    } else {
      setScrambleFeedback(`❌ Not quite — Hint: ${currentScramble.hint}`);
    }
  };
    return (
    <div className="space-y-4 pb-6">
      <audio
        ref={audioRef}
        src={musicUrl}
        loop
        onTimeUpdate={(e) => setMusicProgress(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setMusicDuration(e.currentTarget.duration)}
      />

      {/* LIVE WALLET COINS + LEVEL / GRADE HEADER CARD */}
      <div className="bg-gradient-to-br from-amber-500 via-fuchsia-600 to-indigo-800 rounded-3xl p-4 shadow-[0_12px_35px_rgba(192,38,211,0.45)] border border-white/15 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5 text-amber-200" />
              <p className="text-[10px] font-black tracking-widest text-amber-100 uppercase">Level {playerLevel} • {gradeCfg.label}</p>
            </div>
            <p className="text-2xl font-black text-white mt-0.5">{soloPoints} <span className="text-xs font-bold">XP</span> • {soloScore} wins</p>
            <p className="text-[10px] text-white/85">Every win saves coins straight to your Wallet!</p>
          </div>
                    <button
            type="button"
            onClick={() => onOpenWallet && onOpenWallet()}
            className="bg-black/35 hover:bg-black/50 active:scale-95 transition backdrop-blur px-3 py-2 rounded-2xl border border-amber-300/40 text-right shrink-0 cursor-pointer"
          >
            <p className="text-[9px] font-black uppercase tracking-wider text-amber-300 flex items-center justify-end gap-1">
              <Wallet className="w-3 h-3" /> Wallet Coins →
            </p>
            <p className="text-xl font-black text-white">🪙 {walletCoins}</p>
            <p className="text-[9px] text-emerald-300 font-bold">{savingCoins ? 'Saving...' : 'Tap to Open ✓'}</p>
          </button>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[10px] font-bold text-white/85">
            <span>Level {playerLevel} Progress</span>
            <span>{soloPoints % 50} / 50 XP to Level {playerLevel + 1}</span>
          </div>
          <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-amber-300 to-emerald-300 rounded-full transition-all duration-500" style={{ width: `${levelProgress}%` }} />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5 pt-1">
          {[1, 2, 3].map((g) => (
            <button
              key={g}
              onClick={() => { setSelectedGrade(g); setPlayMessage(`Switched to ${GRADE_CONFIG[g].label} (${GRADE_CONFIG[g].rewardMult}x Coins)`); }}
              className={`py-1.5 px-2 rounded-xl text-[10px] font-black transition border ${
                selectedGrade === g
                  ? 'bg-white text-slate-950 border-white shadow-md scale-[1.02]'
                  : 'bg-black/35 text-white/80 border-white/15 hover:bg-black/50'
              }`}
            >
              Grade {g} ({GRADE_CONFIG[g].rewardMult}x)
            </button>
          ))}
        </div>
      </div>

      {/* GAME JUKEBOX WITH PLAY / PAUSE / STOP */}
      <div className="zenith-card rounded-2xl p-3.5 space-y-2.5 border border-amber-500/20 bg-gradient-to-r from-[#12121f] to-[#0a0a12]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${isPlayingMusic ? 'bg-amber-500 text-black animate-pulse' : 'bg-slate-800 text-amber-400'}`}>
              <Music className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] text-amber-400 font-extrabold uppercase tracking-wider">Game Jukebox 🎵</p>
              <p className="text-xs font-bold text-white truncate">{musicName}</p>
              {musicUrl && (
                <p className="text-[10px] text-slate-400">{formatSecs(musicProgress)} / {formatSecs(musicDuration)}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <label className="bg-[#06060c] border border-amber-500/40 px-2.5 py-1.5 rounded-xl text-[10px] font-bold text-amber-300 cursor-pointer flex items-center gap-1 hover:border-amber-400">
              <Upload className="w-3 h-3" /> My Song
              <input type="file" accept="audio/*" onChange={handleCustomSongUpload} className="hidden" />
            </label>

            {musicUrl && (
              <>
                <button
                  onClick={toggleMusic}
                  title={isPlayingMusic ? 'Pause Music' : 'Resume Music'}
                  className="zenith-gold px-3 py-1.5 rounded-xl flex items-center gap-1 text-[11px] font-black shadow"
                >
                  {isPlayingMusic ? <><Pause className="w-3.5 h-3.5" /> Pause</> : <><Play className="w-3.5 h-3.5" /> Play</>}
                </button>
                <button
                  onClick={stopMusic}
                  title="Stop Music"
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 p-2 rounded-xl"
                >
                  <Square className="w-3 h-3" />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {VIBE_TRACKS.map((t) => {
            const active = musicName === t.name;
            return (
              <button
                key={t.name}
                onClick={() => (active ? toggleMusic() : selectTrack(t.url, t.name))}
                className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-semibold border transition flex items-center gap-1 ${
                  active ? 'bg-amber-500/20 border-amber-400 text-amber-300' : 'bg-[#06060c] border-slate-800 hover:border-amber-500 text-slate-300'
                }`}
              >
                {active && isPlayingMusic ? '⏸' : '▶'} {t.name}
              </button>
            );
          })}
        </div>
      </div>

      {playMessage && (
        <div className="bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs p-3 rounded-xl font-bold shadow">
          {playMessage}
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { id: 'all', label: '🎮 All Games' },
          { id: 'solo', label: '🧠 Brain & Solo' },
          { id: 'quick', label: '⚡ Quick Arcade' },
          { id: 'multi', label: '👥 Multiplayer' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setGameTab(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 transition ${
              gameTab === tab.id ? 'zenith-gold shadow-md' : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeGame ? (
        <div className="zenith-card rounded-3xl p-5 space-y-4 text-center border-2 border-amber-500/40">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300">
              {activeGame.is_late_night_18 ? '🌙 VIP LATE-NIGHT LOUNGE (18+, Clean)' : '🎮 LIVE MULTIPLAYER ROOM'}
            </span>
            <button onClick={() => setActiveGame(null)} className="text-xs text-slate-400 underline">Exit Room</button>
          </div>
          <h3 className="font-black text-base text-amber-400">{activeGame.game_type}</h3>
          <p className="text-[11px] text-slate-400">Host: {activeGame.host_name}</p>
          <div className="bg-gradient-to-br from-purple-900 to-[#06060c] border border-amber-500/30 rounded-2xl p-5 min-h-[120px] flex items-center justify-center">
            <p className="text-sm font-bold text-white leading-relaxed">{activeGame.current_prompt}</p>
          </div>
          <button onClick={drawNextCard} className="w-full zenith-gold py-3 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-1.5">
            <RefreshCw className="w-4 h-4" /> Draw Next Live Card
          </button>
          <button
            onClick={() => {
              if (onOpenChat) onOpenChat({ id: activeGame.host_id, full_name: activeGame.host_name, name: activeGame.host_name });
              else setPlayMessage('Open Inbox → Chat Privately to message opponent.');
            }}
            className="w-full bg-emerald-500 py-3 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" /> Chat Privately With Opponent — FREE
          </button>
          <p className="text-[10px] text-slate-400">Tip: Send a Gift in Inbox if they win! 🎁</p>
        </div>
      ) : (
        <>
          {(gameTab === 'all' || gameTab === 'solo') && (
            <>
              <div className="zenith-card rounded-3xl p-4 space-y-3 bg-gradient-to-br from-[#1c1b33] via-[#121224] to-[#090912] border border-indigo-500/30 shadow-lg">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1.5">
                    <Trophy className="w-4 h-4" /> 🧠 Solo Trivia — Naija + World
                  </h3>
                  <div className="flex items-center gap-2">
                    {triviaStreak > 0 && (
                      <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full font-black">
                        🔥 {triviaStreak}x
                      </span>
                    )}
                    <span className={`text-[11px] font-black px-2 py-0.5 rounded-full ${triviaTimeLeft <= 4 ? 'bg-red-500/30 text-red-300 animate-pulse' : 'bg-emerald-500/20 text-emerald-300'}`}>
                      ⏱ {triviaTimeLeft}s
                    </span>
                  </div>
                </div>
                <p className="text-sm font-extrabold text-white leading-snug">{currentQ.q}</p>

                <div className="grid grid-cols-2 gap-2">
                  {currentQ.options.map((opt) => {
                    const isPicked = selectedAnswer === opt;
                    const isRight = opt === currentQ.ans;
                    let btnStyle = 'bg-[#080812] border-slate-700 hover:border-amber-400 text-white';
                    if (triviaLocked) {
                      if (isRight) btnStyle = 'bg-emerald-600/90 border-emerald-400 text-white';
                      else if (isPicked) btnStyle = 'bg-red-600/90 border-red-400 text-white';
                      else btnStyle = 'bg-[#080812]/60 border-slate-800 text-slate-500';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={triviaLocked}
                        onClick={() => handleSoloAnswer(opt)}
                        className={`border py-3 px-2.5 rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center justify-center gap-1.5 ${btnStyle}`}
                      >
                        {triviaLocked && isRight && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                        {triviaLocked && isPicked && !isRight && <XCircle className="w-3.5 h-3.5 shrink-0" />}
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="zenith-card rounded-3xl p-4 space-y-3 bg-gradient-to-br from-cyan-950/60 via-[#0f172a] to-[#090912] border border-cyan-500/30">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-extrabold text-cyan-300 flex items-center gap-1.5">
                    <Lock className="w-4 h-4" /> 🔐 Cyber Vault Cracker (3-Digit Code)
                  </h3>
                  <button onClick={resetVault} className="text-[10px] bg-white/10 hover:bg-white/20 px-2.5 py-1 rounded-lg font-bold">New Code</button>
                </div>
                <p className="text-[11px] text-slate-300">Crack the secret 3-digit PIN in 6 tries! (+35 Base Coins)</p>

                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={3}
                    inputMode="numeric"
                    value={vaultGuess}
                    disabled={vaultSolved}
                    onChange={(e) => setVaultGuess(e.target.value.replace(/\D/g, ''))}
                    placeholder="e.g. 482"
                    className="flex-1 bg-[#06060c] border border-cyan-500/40 rounded-xl px-3 py-2.5 text-center text-base font-black tracking-[0.4em] text-white outline-none"
                  />
                  <button
                    onClick={submitVaultGuess}
                    disabled={vaultSolved}
                    className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black px-4 rounded-xl text-xs disabled:opacity-40"
                  >
                    Crack
                  </button>
                </div>

                {vaultHistory.length > 0 && (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {vaultHistory.map((h, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-black/45 px-3 py-1.5 rounded-xl text-xs border border-white/5">
                        <span className="font-mono font-black tracking-widest text-amber-300">#{idx + 1} • {h.code}</span>
                        <span className="text-[11px] font-bold">
                          <span className="text-emerald-400">🟢 {h.exact} Exact</span> • <span className="text-amber-400">🟡 {h.close} Wrong Spot</span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="zenith-card rounded-3xl p-4 space-y-3 text-center bg-gradient-to-br from-violet-950/60 to-[#0a0a14] border border-violet-500/30">
                <h3 className="text-xs font-extrabold text-violet-300 flex items-center justify-center gap-1.5">
                  <Award className="w-4 h-4" /> 🔤 Naija & World Word Decipher
                </h3>
                <div className="bg-black/50 border border-violet-500/30 rounded-2xl py-3 px-2">
                  <p className="text-xl font-black tracking-[0.25em] text-amber-300">{currentScramble.scrambled}</p>
                  <p className="text-[11px] text-slate-400 mt-1">Hint: {currentScramble.hint}</p>
                </div>
                {scrambleFeedback && <p className="text-xs font-bold text-amber-300">{scrambleFeedback}</p>}
                <div className="flex gap-2">
                  <input
                    value={scrambleInput}
                    onChange={(e) => setScrambleInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && checkScramble()}
                    placeholder="Type unscrambled word..."
                    className="flex-1 bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white uppercase outline-none"
                  />
                  <button onClick={checkScramble} className="zenith-gold px-4 py-2 rounded-xl text-xs font-black">Solve</button>
                </div>
              </div>
            </>
          )}
                    {(gameTab === 'all' || gameTab === 'quick') && (
            <>
              <div className="zenith-card rounded-3xl p-4 space-y-3 text-center bg-gradient-to-br from-fuchsia-950/50 to-[#0a0a14] border border-fuchsia-500/30">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-extrabold text-fuchsia-300 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" /> 🌈 Neon Pattern Memory
                  </h3>
                  <span className="text-[10px] font-bold text-slate-400">
                    {simonStatus === 'showing' ? '👀 Watch...' : simonStatus === 'input' ? `👆 Your Turn (${simonUserIdx}/${simonSeq.length})` : `Round ${simonRound}/2`}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 max-w-[240px] mx-auto">
                  {SIMON_COLORS.map((pad) => (
                    <button
                      key={pad.id}
                      type="button"
                      onClick={() => handleSimonTap(pad.id)}
                      className={`h-16 rounded-2xl border-2 transition-all duration-150 font-black text-xs ${
                        simonLit === pad.id
                          ? `${pad.bg} text-slate-950 scale-105 shadow-[0_0_25px_rgba(255,255,255,0.8)] border-white`
                          : `${pad.dim} text-white/80`
                      }`}
                    >
                      {pad.name}
                    </button>
                  ))}
                </div>
                {(simonStatus === 'idle' || simonStatus === 'fail') && (
                  <button onClick={startSimon} className="w-full zenith-royal py-2.5 rounded-xl text-xs font-extrabold">
                    {simonStatus === 'fail' ? '🔄 Try Pattern Again' : '▶ Start Pattern Challenge'}
                  </button>
                )}
              </div>

              <div className="zenith-card rounded-3xl p-4 space-y-3 bg-gradient-to-br from-red-950/50 to-[#0a0a14] border border-red-500/25">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1"><Dices className="w-4 h-4" /> 🎲 Dice Duel — Best of 3</h3>
                  <span className="text-[10px] font-black text-amber-300 bg-black/40 px-2.5 py-0.5 rounded-full">Score: {diceRoundMe} - {diceRoundOpp}</span>
                </div>
                <div className="flex justify-center items-center gap-6 bg-[#06060c] rounded-2xl py-4 border border-white/5">
                  <div className="text-center"><div className="flex justify-center">{renderDice(diceMe)}</div><p className="text-[10px] text-slate-400 mt-1.5 font-bold">YOU ({diceRoundMe})</p></div>
                  <p className="text-lg font-black text-amber-400 animate-pulse">VS</p>
                  <div className="text-center"><div className="flex justify-center">{renderDice(diceOpp)}</div><p className="text-[10px] text-slate-400 mt-1.5 font-bold">HOUSE ({diceRoundOpp})</p></div>
                </div>
                {diceResult && <p className="text-xs text-center font-black text-amber-300">{diceResult}</p>}
                <button onClick={playDiceDuel} disabled={diceRolling} className="w-full zenith-gold py-2.5 rounded-xl text-xs font-extrabold disabled:opacity-50">
                  {diceRolling ? 'Rolling... 🎲' : '🎲 Roll Dice (First to 2 Wins)'}
                </button>
              </div>

              <div className="zenith-card rounded-3xl p-4 space-y-3 bg-gradient-to-br from-blue-950/50 to-[#0a0a14] border border-blue-500/25">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1"><Scissors className="w-4 h-4" /> ✊✋✌️ Rock Paper Scissors — Best of 3</h3>
                  <span className="text-[10px] font-black text-blue-300 bg-black/40 px-2.5 py-0.5 rounded-full">{rpsMeWins} - {rpsOppWins}</span>
                </div>
                <div className="flex justify-center items-center gap-4 bg-[#06060c] rounded-2xl py-4 border border-white/5">
                  <div className="text-center"><p className={`text-5xl ${rpsFighting ? 'animate-bounce' : ''}`}>{rpsMe === 'Rock' ? '✊' : rpsMe === 'Paper' ? '✋' : rpsMe === 'Scissors' ? '✌️' : '❓'}</p><p className="text-[10px] text-slate-400 font-bold mt-1">YOU ({rpsMeWins})</p></div>
                  <p className="text-lg font-black text-red-400">⚔️</p>
                  <div className="text-center"><p className={`text-5xl ${rpsFighting ? 'animate-bounce' : ''}`}>{rpsOpp === 'Rock' ? '✊' : rpsOpp === 'Paper' ? '✋' : rpsOpp === 'Scissors' ? '✌️' : '❓'}</p><p className="text-[10px] text-slate-400 font-bold mt-1">HOUSE ({rpsOppWins})</p></div>
                </div>
                {rpsResult && <p className="text-xs text-center font-black text-amber-300">{rpsResult}</p>}
                <div className="grid grid-cols-3 gap-2">
                  {['Rock', 'Paper', 'Scissors'].map((c) => (
                    <button key={c} onClick={() => playRPS(c)} className="bg-[#06060c] border border-slate-700 hover:border-amber-500 hover:scale-105 transition py-3 rounded-xl text-2xl">
                      {c === 'Rock' ? '✊' : c === 'Paper' ? '✋' : '✌️'}
                      <p className="text-[10px] font-bold">{c}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="zenith-card rounded-3xl p-4 space-y-3 text-center bg-gradient-to-br from-purple-950/50 to-[#0a0a14] border border-purple-500/25">
                <h3 className="text-xs font-extrabold text-amber-400 flex items-center justify-center gap-1"><Sparkles className="w-4 h-4" /> 🎡 Spin & Win — High Stakes Wheel</h3>
                <div className="relative w-36 h-36 mx-auto">
                  <div className="absolute -top-1 left-1/2 -translate-x-1/2 z-10 text-2xl">▼</div>
                  <div className="w-36 h-36 rounded-full border-4 border-amber-400 overflow-hidden shadow-[0_0_25px_rgba(251,191,36,0.5)] transition-transform duration-[1600ms] ease-out" style={{ transform: `rotate(${spinDeg}deg)`, background: 'conic-gradient(#f59e0b 0 45deg, #7c3aed 45deg 90deg, #ef4444 90deg 135deg, #10b981 135deg 180deg, #3b82f6 180deg 225deg, #ec4899 225deg 270deg, #f59e0b 270deg 315deg, #111 315deg 360deg)' }}>
                    <div className="absolute inset-0 flex items-center justify-center"><div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-2xl font-black shadow">⭐</div></div>
                  </div>
                </div>
                <p className="text-xl font-black text-amber-300">{spinning ? 'Spinning... 🎡' : spinResult !== null ? (spinResult === 0 ? '😢 Empty Slot (0 pts)' : `🎉 +${Math.round(spinResult * gradeCfg.rewardMult)} Zenith Coins!`) : 'Tap Spin!'}</p>
                <button onClick={playSpin} disabled={spinning} className="w-full zenith-royal py-2.5 rounded-xl text-xs font-extrabold disabled:opacity-50">{spinning ? 'Spinning...' : '🎡 Spin Now!'}</button>
              </div>

              <div className="zenith-card rounded-3xl p-4 space-y-3 bg-gradient-to-br from-pink-950/50 to-[#0a0a14] border border-pink-500/25">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1"><Brain className="w-4 h-4" /> 🧠 Memory Match — Move Limit!</h3>
                  <button onClick={resetMemory} className="text-[10px] bg-white/10 hover:bg-white/20 px-2.5 py-1 rounded-lg font-bold">Reset</button>
                </div>
                <p className={`text-[11px] font-bold ${memoryMoves >= gradeCfg.memoryMaxMoves - 3 ? 'text-red-400' : 'text-slate-300'}`}>
                  Moves: {memoryMoves} / {gradeCfg.memoryMaxMoves} max • Clear board = +{Math.round(30 * gradeCfg.rewardMult)} Coins
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {memoryCards.map((c) => {
                    const isUp = flipped.includes(c.id) || matched.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        onClick={() => flipCard(c.id)}
                        className={`h-14 rounded-xl text-2xl transition-all ${
                          matched.includes(c.id)
                            ? 'bg-emerald-500/80 border border-emerald-300 scale-95'
                            : isUp
                            ? 'bg-amber-400 scale-100'
                            : 'bg-gradient-to-br from-purple-600 to-fuchsia-700 hover:scale-105'
                        }`}
                      >
                        {isUp ? c.emoji : '✨'}
                      </button>
                    );
                  })}
                </div>
              </div>
                            <div className="zenith-card rounded-3xl p-4 space-y-3 text-center bg-gradient-to-br from-emerald-950/50 to-[#0a0a14] border border-emerald-500/25">
                <h3 className="text-xs font-extrabold text-amber-400 flex items-center justify-center gap-1"><Zap className="w-4 h-4" /> ⚡ Speed Tap — 10 Sec Challenge!</h3>
                <p className="text-4xl font-black text-white">{tapCount} <span className="text-sm text-slate-400">/ {gradeCfg.tapTarget} target</span></p>
                <p className="text-xs font-bold text-amber-300">Time: {tapTime}s {tapActive ? '— TAP FAST!' : ''}</p>
                {!tapActive ? (
                  <button onClick={startTap} className="w-full zenith-gold py-3 rounded-xl text-xs font-extrabold">▶ Start Speed Tap</button>
                ) : (
                  <button
                    onClick={() => {
                      tapCountRef.current += 1;
                      setTapCount((c) => c + 1);
                    }}
                    className="w-full bg-red-500 active:scale-95 py-6 rounded-2xl text-2xl font-black animate-pulse"
                  >
                    👆 TAP ME!
                  </button>
                )}
                <p className="text-[10px] text-slate-400">Hit {gradeCfg.tapTarget}+ taps in 10s = +{Math.round(20 * gradeCfg.rewardMult)} Zenith Coins!</p>
              </div>

              <div className="zenith-card rounded-3xl p-4 space-y-3 text-center bg-gradient-to-br from-amber-950/50 to-[#0a0a14] border border-amber-500/25">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1"><Target className="w-4 h-4" /> 🃏 Higher / Lower Streak</h3>
                  <span className="text-[10px] font-black text-amber-300 bg-black/40 px-2.5 py-0.5 rounded-full">Streak: {hlStreak}/{gradeCfg.hlStreakTarget}</span>
                </div>
                <div className="w-20 h-28 mx-auto bg-gradient-to-b from-white to-slate-200 rounded-2xl flex items-center justify-center shadow-xl border-2 border-amber-400"><span className="text-4xl font-black text-black">{cardNum}</span></div>
                <p className="text-xs text-slate-300">Guess {gradeCfg.hlStreakTarget} cards in a row to win +{Math.round(20 * gradeCfg.rewardMult)} Zenith Coins!</p>
                {higherLowerResult && <p className="text-xs font-bold text-amber-300">{higherLowerResult}</p>}
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => playHigherLower('higher')} className="bg-emerald-500 hover:bg-emerald-400 py-2.5 rounded-xl text-xs font-extrabold">▲ Higher</button>
                  <button onClick={() => playHigherLower('lower')} className="bg-red-500 hover:bg-red-400 py-2.5 rounded-xl text-xs font-extrabold">▼ Lower</button>
                </div>
              </div>

              <div className="zenith-card rounded-3xl p-4 space-y-3 text-center bg-gradient-to-br from-rose-950/50 to-[#0a0a14] border border-rose-500/25">
                <h3 className="text-xs font-extrabold text-amber-400 flex items-center justify-center gap-1"><Heart className="w-4 h-4" /> ❤️ Emoji Decipher Quiz</h3>
                <p className="text-5xl py-1">{EMOJI_QUIZ[emojiIdx].emojis}</p>
                <p className="text-[11px] text-slate-400">Hint: {EMOJI_QUIZ[emojiIdx].hint}</p>
                <div className="grid grid-cols-2 gap-2">
                  {EMOJI_QUIZ[emojiIdx].options.map((o) => (
                    <button key={o} onClick={() => answerEmoji(o)} className="bg-[#06060c] border border-slate-700 hover:border-pink-500 py-2.5 rounded-xl text-xs font-bold">{o}</button>
                  ))}
                </div>
              </div>

              <div className="zenith-card rounded-3xl p-4 space-y-3 text-center bg-gradient-to-br from-slate-800/80 to-[#0a0a14] border border-slate-600/30">
                <h3 className="text-xs font-extrabold text-amber-400 flex items-center justify-center gap-1"><Timer className="w-4 h-4" /> ⏱️ Reflex Lightning Test</h3>
                {reactionState === 'idle' && <button onClick={startReaction} className="w-full bg-blue-600 hover:bg-blue-500 py-4 rounded-2xl text-xs font-extrabold">▶ Start — Wait for GREEN</button>}
                {reactionState === 'waiting' && <button onClick={tapReaction} className="w-full bg-red-600 py-8 rounded-2xl text-sm font-black">🔴 WAIT... DON'T TAP YET</button>}
                {reactionState === 'go' && <button onClick={tapReaction} className="w-full bg-emerald-500 py-8 rounded-2xl text-lg font-black animate-pulse">🟢 TAP NOW!</button>}
                {reactionState === 'done' && (
                  <>
                    <p className="text-2xl font-black text-white">{reactionMs}ms</p>
                    <button onClick={startReaction} className="w-full zenith-gold py-2.5 rounded-xl text-xs font-extrabold">Try Again</button>
                  </>
                )}
                <p className="text-[10px] text-slate-400">Under {gradeCfg.reactionMaxMs}ms = Lightning +{Math.round(20 * gradeCfg.rewardMult)} Zenith Coins!</p>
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
                <h3 className="text-xs font-bold text-slate-400">🔥 Live Open Game Lobbies</h3>
                {sessions.length === 0 && <p className="text-center text-xs text-slate-500 py-4">No open rooms yet — start one above!</p>}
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


