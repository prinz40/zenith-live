'use client';
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  Coins, Crown, Gift, ArrowUpRight, CreditCard, ShieldCheck,
  Copy, Check, Loader2, Sparkles, AlertCircle, CheckCircle2, Wallet
} from 'lucide-react';

const COIN_PACKS = [
  { coins: 100, ngn: 2500, usd: 2, priceLabel: '₦2,500 / $2', tag: 'Starter' },
  { coins: 550, ngn: 11000, usd: 9, priceLabel: '₦11,000 / $9', tag: 'Popular 🔥' },
  { coins: 1500, ngn: 25000, usd: 20, priceLabel: '₦25,000 / $20', tag: 'Royal Chest 👑' },
];

const GIFTS = [
  { name: 'Heart ❤️', cost: 5, desc: 'Show love' },
  { name: 'Golden Rose 🌹', cost: 10, desc: 'Classic love' },
  { name: 'Fire 🔥', cost: 25, desc: 'You are hot!' },
  { name: 'Royal Crown 👑', cost: 50, desc: 'You are Royal' },
  { name: 'Diamond 💎', cost: 100, desc: 'Rare & precious' },
  { name: 'Sports Car 🏎️', cost: 200, desc: 'Big flex' },
  { name: 'Rocket 🚀', cost: 300, desc: 'To the moon!' },
  { name: 'Zenith Yacht 🛥️', cost: 500, desc: 'Ultimate gift' },
];

export default function WalletHub({ currentUser, myProfile, users, refreshProfile }) {
  const [txs, setTxs] = useState([]);
  const [recipientId, setRecipientId] = useState('');
  const [payoutAccount, setPayoutAccount] = useState('');
  const [payoutMethod, setPayoutMethod] = useState('Bank Transfer (NGN)');
  const [cryptoTxHash, setCryptoTxHash] = useState('');
  const [selectedCryptoPack, setSelectedCryptoPack] = useState(COIN_PACKS[0]);
  const [busy, setBusy] = useState(false);
  const [copiedUsdt, setCopiedUsdt] = useState(false);
  const [paystackReady, setPaystackReady] = useState(false);
  const [walletMessage, setWalletMessage] = useState('');
  const [walletMsgType, setWalletMsgType] = useState('info'); // info | success | error

  const PAYSTACK_KEY = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY || '';
  const USDT_WALLET = process.env.NEXT_PUBLIC_USDT_WALLET || 'TYourTronUSDTWalletAddressHere';

  const isPaystackConfigured = Boolean(PAYSTACK_KEY && !PAYSTACK_KEY.includes('replace'));
  const isUsdtConfigured = Boolean(USDT_WALLET && !USDT_WALLET.includes('YourTron'));

  const showMsg = (msg, type = 'info') => {
    setWalletMessage(msg);
    setWalletMsgType(type);
  };

  // Auto-load Paystack Inline JS so checkout works even if not in layout.js
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.PaystackPop) {
      setPaystackReady(true);
      return;
    }
    const existing = document.querySelector('script[src="https://js.paystack.co/v1/inline.js"]');
    if (existing) {
      existing.addEventListener('load', () => setPaystackReady(true));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://js.paystack.co/v1/inline.js';
    script.async = true;
    script.onload = () => setPaystackReady(true);
    document.body.appendChild(script);
  }, []);

  useEffect(() => {
    if (currentUser) fetchTxs();
  }, [currentUser]);

  const fetchTxs = async () => {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', currentUser.id)
      .order('created_at', { ascending: false })
      .limit(20);
    if (error) console.log('[ZENITH Wallet] fetch tx failed:', error.message);
    if (data) setTxs(data);
  };

  const creditAfterVerify = async (payload) => {
    setWalletMessage('');
    try {
      const res = await fetch('/api/verify-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id, ...payload }),
      });
      const out = await res.json();
      if (!out.ok) {
        throw new Error(out.error || 'Verification error — Payment NOT credited. Contact Founder with your reference.');
      }
      if (refreshProfile) await refreshProfile();
      await fetchTxs();
      showMsg('✅ Payment confirmed & credited to your Zenith Wallet!', 'success');
    } catch (err) {
      showMsg(err.message, 'error');
    }
  };

  const handlePaystackCheckout = (pack, isVipUpgrade = false) => {
    if (!currentUser) {
      showMsg('Sign in first to purchase coins or VIP!', 'error');
      return;
    }
    if (!isPaystackConfigured) {
      showMsg(
        '⚙️ Paystack Key Needed: Add NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY in Vercel → Settings → Environment Variables, then redeploy.',
        'error'
      );
      return;
    }
    if (typeof window === 'undefined' || !window.PaystackPop) {
      showMsg('Paystack checkout is still loading — wait 2 seconds and tap again.', 'info');
      return;
    }

    const amountKobo = isVipUpgrade ? 7500 * 100 : pack.ngn * 100;
    const ref = `ZEN_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

    const handler = window.PaystackPop.setup({
      key: PAYSTACK_KEY,
      email: currentUser.email,
      amount: amountKobo,
      currency: 'NGN',
      ref,
      callback: () => {
        creditAfterVerify({
          reference: ref,
          gateway: 'paystack',
          coinsToAdd: isVipUpgrade ? 0 : pack.coins,
          activateVip: isVipUpgrade,
          amountFiat: isVipUpgrade ? '₦7,500' : `₦${pack.ngn.toLocaleString()}`,
        });
      },
      onClose: () => showMsg('Checkout closed — no funds charged.', 'info'),
    });
    handler.openIframe();
  };

  const handleCopyUsdt = () => {
    navigator.clipboard?.writeText(USDT_WALLET);
    setCopiedUsdt(true);
    showMsg('📋 USDT (TRC20) wallet address copied! Send on TRON network only.', 'success');
    setTimeout(() => setCopiedUsdt(false), 2500);
  };

  const handleCryptoSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser || !cryptoTxHash.trim()) return;
    if (cryptoTxHash.trim().length < 20) {
      showMsg('Invalid TX Hash. Paste the full USDT TRC20 transaction hash (20+ chars).', 'error');
      return;
    }
    setBusy(true);
    await creditAfterVerify({
      txHash: cryptoTxHash.trim(),
      gateway: 'crypto_pending',
      coinsToAdd: selectedCryptoPack.coins,
      activateVip: false,
      amountFiat: `$${selectedCryptoPack.usd} USDT`,
    });
    showMsg(
      '⏳ USDT payment submitted! Coins + VIP will be credited after Founder verifies your TX Hash on TRON.',
      'info'
    );
    setCryptoTxHash('');
    setBusy(false);
  };
    const handleSendGift = async (gift) => {
    setWalletMessage('');
    if (!currentUser || !myProfile) {
      showMsg('Sign in first to send gifts!', 'error');
      return;
    }
    if (!recipientId) {
      showMsg('Select a member or live host to gift first!', 'error');
      return;
    }
    if (recipientId === currentUser.id) {
      showMsg('You cannot gift yourself. Pick another member!', 'error');
      return;
    }
    if ((myProfile.coins || 0) < gift.cost) {
      showMsg(`Insufficient Coins! You have ${myProfile.coins || 0}c, need ${gift.cost}c. Top up above.`, 'error');
      return;
    }

    setBusy(true);
    try {
      const receiver = users.find((u) => u.id === recipientId);
      const { data: ok, error: rpcError } = await supabase.rpc('send_zenith_gift', {
        p_sender_id: currentUser.id,
        p_receiver_id: recipientId,
        p_gift_name: gift.name,
        p_cost: gift.cost,
      });
      if (rpcError) {
        throw new Error('Gift failed: ' + rpcError.message);
      }
      if (!ok) throw new Error('Gift failed. Try again.');
      if (refreshProfile) await refreshProfile();
      await fetchTxs();
      showMsg(
        `🎁 Sent ${gift.name} to ${receiver?.full_name || 'member'} (-${gift.cost}c)! Creator earned 70% (${Math.floor(gift.cost * 0.7)}c).`,
        'success'
      );
    } catch (err) {
      showMsg(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRequestPayout = async (e) => {
    e.preventDefault();
    setWalletMessage('');
    const bal = myProfile?.coins || 0;
    if (!currentUser || !myProfile || bal < 500) {
      showMsg(`Minimum cash-out is 500 Zenith Coins (you have ${bal}c). Keep earning gifts & game wins!`, 'error');
      return;
    }
    if (!payoutAccount.trim()) {
      showMsg('Enter your Bank Account details or USDT TRC20 Wallet address.', 'error');
      return;
    }

    setBusy(true);
    try {
      const { error: txError } = await supabase.from('transactions').insert({
        user_id: currentUser.id,
        type: 'cashout_request',
        amount_coins: -500,
        amount_fiat: '$5.00 / ₦7,500',
        status: 'pending',
        note: `${payoutMethod}: ${payoutAccount.trim()} — Awaiting Founder approval.`,
      });
      if (txError) throw new Error('Payout request failed: ' + txError.message);
      setPayoutAccount('');
      await fetchTxs();
      showMsg(
        '✅ Cash-out request (500c = $5 / ₦7,500) submitted! Keep at least 500c in your wallet until Founder approves.',
        'success'
      );
    } catch (err) {
      showMsg(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (!currentUser) {
    return <div className="text-center py-10 text-xs text-slate-400">Sign in on the Profile tab to open your Zenith Wallet.</div>;
  }

  const currentCoins = myProfile?.coins ?? 0;
  const estUsd = (currentCoins / 100).toFixed(2);
  const estNgn = (currentCoins * 15).toLocaleString();
  const cashoutPct = Math.min(100, Math.round((currentCoins / 500) * 100));

  return (
    <div className="space-y-4 pb-6">
      {/* MAIN BALANCE CARD */}
      <div className="bg-gradient-to-br from-[#1a182e] via-[#121224] to-[#0a0a14] border border-amber-500/35 rounded-3xl p-4 shadow-[0_12px_30px_rgba(245,158,11,0.15)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] text-amber-400 font-black uppercase tracking-widest flex items-center gap-1">
              <Wallet className="w-3.5 h-3.5" /> Zenith Coin Balance
            </p>
            <h2 className="text-3xl font-black flex items-center gap-2 mt-1 text-white">
              <Coins className="w-7 h-7 text-amber-400" /> {currentCoins.toLocaleString()}
            </h2>
            <p className="text-[11px] text-emerald-300 font-bold mt-0.5">
              ≈ ${estUsd} USD • ₦{estNgn} NGN
            </p>
          </div>

          {!myProfile?.is_vip ? (
            <button
              onClick={() => handlePaystackCheckout(null, true)}
              className="zenith-gold px-3.5 py-2.5 rounded-2xl text-xs font-black flex items-center gap-1.5 shadow-lg active:scale-95 transition"
            >
              <Crown className="w-4 h-4" /> Buy VIP (₦7,500)
            </button>
          ) : (
            <span className="zenith-gold px-3.5 py-2 rounded-2xl text-xs font-black shadow">👑 ROYAL VIP</span>
          )}
        </div>

        {/* Gateway Status Strip */}
        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-white/10 text-[10px] font-bold">
          <span className={`px-2 py-0.5 rounded-full flex items-center gap-1 ${isPaystackConfigured ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>
            {isPaystackConfigured ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
            Paystack: {isPaystackConfigured ? (paystackReady ? 'Ready' : 'Loading...') : 'Add Vercel Key'}
          </span>
          <span className={`px-2 py-0.5 rounded-full flex items-center gap-1 ${isUsdtConfigured ? 'bg-sky-500/20 text-sky-300' : 'bg-amber-500/15 text-amber-300'}`}>
            {isUsdtConfigured ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
            USDT TRC20: {isUsdtConfigured ? 'Active' : 'Set Wallet Env'}
          </span>
        </div>
      </div>

      {walletMessage && (
        <div
          className={`text-xs p-3 rounded-2xl border font-semibold ${
            walletMsgType === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
              : walletMsgType === 'error'
              ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
              : 'bg-amber-500/15 border-amber-500/40 text-amber-200'
          }`}
        >
          {walletMessage}
        </div>
      )}

      {/* PAYSTACK INSTANT TOP-UP */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1.5">
            <CreditCard className="w-4 h-4" /> Instant Top-Up (Card / Bank / USSD)
          </h3>
          <span className="text-[10px] text-slate-400 font-bold">Powered by Paystack</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {COIN_PACKS.map((p) => (
            <button
              disabled={busy}
              key={p.coins}
              onClick={() => handlePaystackCheckout(p, false)}
              className="zenith-card p-3 rounded-2xl text-center space-y-1 border border-amber-500/20 hover:border-amber-400 active:scale-95 transition"
            >
              <span className="text-[9px] text-fuchsia-400 font-extrabold block">{p.tag}</span>
              <p className="font-black text-base text-amber-400">+{p.coins}</p>
              <p className="text-[10px] text-slate-300 font-semibold">{p.priceLabel}</p>
            </button>
          ))}
        </div>
      </div>

      {/* GLOBAL USDT TRC20 CHECKOUT */}
{false && (
      <form onSubmit={handleCryptoSubmit} className="zenith-card rounded-2xl p-4 space-y-2.5 border border-sky-500/25">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-sky-400 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> Global Crypto Checkout (USDT TRC20)
          </h3>
          <span className="text-[9px] bg-sky-500/20 text-sky-300 px-2 py-0.5 rounded-full font-black">TRON NETWORK ONLY</span>
        </div>

        <div className="flex items-center justify-between bg-[#06060c] px-3 py-2.5 rounded-xl border border-slate-800 text-[11px]">
          <span className="text-slate-200 font-mono truncate max-w-[75%]">{USDT_WALLET}</span>
          <button
            type="button"
            onClick={handleCopyUsdt}
            className="text-amber-400 hover:text-amber-300 font-extrabold flex items-center gap-1 shrink-0"
          >
            {copiedUsdt ? <><Check className="w-3.5 h-3.5 text-emerald-400" /> Copied</> : <><Copy className="w-3.5 h-3.5" /> Copy</>}
          </button>
        </div>

        <div className="flex gap-2">
          <select
            value={selectedCryptoPack.coins}
            onChange={(e) => setSelectedCryptoPack(COIN_PACKS.find((x) => x.coins === Number(e.target.value)))}
            className="bg-[#06060c] border border-slate-700 rounded-xl px-2.5 py-2 text-xs font-bold text-white"
          >
            {COIN_PACKS.map((p) => (
              <option key={p.coins} value={p.coins}>
                ${p.usd} USDT → {p.coins}c
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Paste TRON TXID / Hash"
            value={cryptoTxHash}
            onChange={(e) => setCryptoTxHash(e.target.value)}
            className="flex-1 bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
          />
        </div>

        <button
          disabled={busy}
          type="submit"
          className="w-full zenith-royal py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5"
        >
          {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Submit USDT Payment for Verification
        </button>
        <p className="text-[10px] text-slate-400">
          1. Copy address & send exact USDT on <b className="text-sky-300">TRC20</b>. 2. Paste TX Hash above. Founder verifies & credits your coins.
        </p>
      </form>
 )}

      {/* VIRTUAL GIFTING */}
      <div className="zenith-card rounded-2xl p-4 space-y-2.5 border border-fuchsia-500/20">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-fuchsia-400 flex items-center gap-1.5">
            <Gift className="w-4 h-4" /> Send Live Virtual Gift
          </h3>
                    <span className="text-[10px] text-slate-400 font-bold">Creator gets 70%</span>
        </div>

        <select
          value={recipientId}
          onChange={(e) => setRecipientId(e.target.value)}
          className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white"
        >
          <option value="">Select Member / Live Host to Gift...</option>
          {users
            .filter((u) => u.id !== currentUser.id)
            .map((u) => (
              <option key={u.id} value={u.id}>
                {u.full_name} ({u.country}) {u.is_vip ? '👑' : ''}
              </option>
            ))}
        </select>

        <div className="grid grid-cols-2 gap-2">
          {GIFTS.map((g) => (
            <button
              disabled={busy}
              key={g.name}
              onClick={() => handleSendGift(g)}
              className="bg-[#06060c] border border-amber-500/30 py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-between hover:border-amber-400 active:scale-95 transition"
            >
              <span className="text-left">
                {g.name}
                <span className="block text-[9px] text-slate-400 font-normal">
                  {g.desc} (+{Math.floor(g.cost * 0.7)}c)
                </span>
              </span>
              <span className="text-amber-400 font-black">{g.cost}c</span>
            </button>
          ))}
        </div>
      </div>

      {/* CREATOR CASH-OUT */}
      <form onSubmit={handleRequestPayout} className="zenith-card rounded-2xl p-4 space-y-2.5 border border-emerald-500/25">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-emerald-400 flex items-center gap-1.5">
            <ArrowUpRight className="w-4 h-4" /> Creator Cash-Out (Min 500 Coins)
          </h3>
          <span className="text-[10px] font-black text-emerald-300">
            {currentCoins} / 500c ({cashoutPct}%)
          </span>
        </div>

        <div className="w-full h-2 bg-black/50 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 rounded-full transition-all"
            style={{ width: `${cashoutPct}%` }}
          />
        </div>

        <div className="flex gap-2">
          <select
            value={payoutMethod}
            onChange={(e) => setPayoutMethod(e.target.value)}
            className="bg-[#06060c] border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-white"
          >
            <option value="Bank Transfer (NGN)">Bank (NGN)</option>
            <option value="USDT TRC20">USDT TRC20</option>
          </select>
          <input
            required
            placeholder={payoutMethod === 'USDT TRC20' ? 'Enter your TRON USDT address' : 'Bank Name + Account Number + Name'}
            value={payoutAccount}
            onChange={(e) => setPayoutAccount(e.target.value)}
            className="flex-1 bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
          />
        </div>

        <button
          disabled={busy || currentCoins < 500}
          type="submit"
          className="w-full zenith-gold py-2.5 rounded-xl text-xs font-extrabold disabled:opacity-45"
        >
          {currentCoins >= 500 ? 'Withdraw 500 Coins ($5 / ₦7,500)' : `Earn ${500 - currentCoins} More Coins to Unlock Cash-Out`}
        </button>
      </form>

      {/* RECENT LEDGER */}
      <div className="space-y-1.5">
        <h3 className="text-xs font-bold text-slate-400">Recent Wallet Ledger</h3>
        {txs.length === 0 && (
          <p className="text-xs text-slate-500">No transactions yet. Top-ups, gifts, and cash-outs will appear here.</p>
        )}
        {txs.map((t) => (
          <div
            key={t.id}
            className="bg-[#10101e] px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-xs border border-slate-800/80"
          >
            <div className="min-w-0">
              <p className="text-slate-200 font-semibold truncate">{t.note || t.type}</p>
              <p className="text-[10px] text-slate-500">{new Date(t.created_at).toLocaleDateString()}</p>
            </div>
            <div className="text-right shrink-0">
              <span className={t.amount_coins >= 0 ? 'text-emerald-400 font-black block' : 'text-rose-400 font-black block'}>
                {t.amount_coins >= 0 ? `+${t.amount_coins}` : t.amount_coins}c
              </span>
              <span className="text-[9px] uppercase font-bold text-slate-400">{t.status}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
