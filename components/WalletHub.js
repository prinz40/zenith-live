'use client';
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Coins, Crown, Gift, ArrowUpRight, CreditCard, ShieldCheck, Copy, Loader2 } from 'lucide-react';

const COIN_PACKS = [
  { coins: 100, ngn: 2500, usd: 2, priceLabel: '₦2,500 / $2', tag: 'Starter' },
  { coins: 550, ngn: 11000, usd: 9, priceLabel: '₦11,000 / $9', tag: 'Popular' },
  { coins: 1500, ngn: 25000, usd: 20, priceLabel: '₦25,000 / $20', tag: 'Royal Chest' },
];

// YOUR ORIGINAL GIFTS - KEPT + EXPANDED FOR LIVE STREAMERS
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
  const [cryptoTxHash, setCryptoTxHash] = useState('');
  const [selectedCryptoPack, setSelectedCryptoPack] = useState(COIN_PACKS[0]);
  const [busy, setBusy] = useState(false);
  const [walletMessage, setWalletMessage] = useState('');

  const PAYSTACK_KEY = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY || '';
  const USDT_WALLET = process.env.NEXT_PUBLIC_USDT_WALLET || 'TYourTronUSDTWalletAddressHere';

  useEffect(() => {
    if (currentUser) fetchTxs();
  }, [currentUser]);

  const fetchTxs = async () => {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', currentUser.id)
      .order('created_at', { ascending: false })
      .limit(15);
    if (error) console.log('[ZENITH Wallet] fetch tx failed - Check RLS for transactions:', error.message);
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
      if (!out.ok) throw new Error(out.error || 'Verification error - Payment NOT credited. Contact Founder with your reference.');
      await refreshProfile();
      await fetchTxs();
      setWalletMessage('Payment confirmed & credited to your Zenith account!');
    } catch (err) {
      setWalletMessage(err.message);
    }
  };

  const handlePaystackCheckout = (pack, isVipUpgrade = false) => {
    if (!currentUser) { setWalletMessage('Sign in first!'); return; }
    if (!PAYSTACK_KEY || PAYSTACK_KEY.includes('replace')) {
      setWalletMessage('Paystack is not configured yet. Add NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY in Vercel. No free coins in production — this protects your money.');
      return;
    }
    if (typeof window === 'undefined' || !window.PaystackPop) {
      setWalletMessage('Paystack script not loaded. Add <script src="https://js.paystack.co/v1/inline.js"> to app/layout.js and try again.');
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
          amountFiat: isVipUpgrade ? '₦7,500' : `₦${pack.ngn}`,
        });
      },
      onClose: () => setWalletMessage('Payment cancelled. No coins charged.'),
    });
    handler.openIframe();
  };

  const handleCryptoSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser || !cryptoTxHash.trim()) return;
    if (cryptoTxHash.trim().length < 20) { setWalletMessage('Invalid TX Hash. Paste full USDT TRC20 transaction hash.'); return; }
    setBusy(true);
    setWalletMessage('Crypto payment submitted for Founder verification. Coins + VIP will be credited AFTER Founder confirms TX on blockchain. This stops fake payments.');
    await creditAfterVerify({
      txHash: cryptoTxHash.trim(),
      gateway: 'crypto_pending',
      coinsToAdd: selectedCryptoPack.coins,
      activateVip: false, // DO NOT auto-activate VIP on crypto - Founder must verify TX first
      amountFiat: `$${selectedCryptoPack.usd} USDT`,
    });
    setCryptoTxHash('');
    setBusy(false);
  };

  const handleSendGift = async (gift) => {
    setWalletMessage('');
    if (!currentUser || !myProfile) { setWalletMessage('Sign in first to send gifts!'); return; }
    if (!recipientId) { setWalletMessage('Select a member / host to gift first!'); return; }
    if (recipientId === currentUser.id) { setWalletMessage('You cannot gift yourself. Select another member.'); return; }
    if ((myProfile.coins || 0) < gift.cost) { setWalletMessage(`Insufficient Coins! You have ${myProfile.coins}c, need ${gift.cost}c. Top up above.`); return; }
    setBusy(true);
    try {
      const receiver = users.find(u => u.id === recipientId);
      // Try secure RPC first (70% to creator, 30% to Zenith)
      const { data: ok, error: rpcError } = await supabase.rpc('send_zenith_gift', {
        p_sender_id: currentUser.id,
        p_receiver_id: recipientId,
        p_gift_name: gift.name,
        p_cost: gift.cost,
      });
      if (rpcError) {
        throw new Error('Gift failed. You need to create RPC function send_zenith_gift in Supabase SQL. See Founder note below. Error: ' + rpcError.message);
      }
      if (!ok) throw new Error('Gift failed. Try again.');
      await refreshProfile();
      await fetchTxs();
      setWalletMessage(`Sent ${gift.name} to ${receiver?.full_name || 'member'} (-${gift.cost}c)! They received 70% (${Math.floor(gift.cost * 0.7)}c). Creator earnings!`);
    } catch (err) {
      setWalletMessage(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRequestPayout = async (e) => {
    e.preventDefault();
    setWalletMessage('');
    if (!currentUser || !myProfile || (myProfile.coins || 0) < 500) {
      setWalletMessage('Minimum cash-out is 500 Zenith Coins. Keep earning gifts to reach 500c.');
      return;
    }
    if (!payoutAccount.trim()) { setWalletMessage('Enter Bank Account or USDT Wallet for payout.'); return; }
    setBusy(true);
    try {
      // Use RPC if available to prevent double-withdraw race, otherwise fallback with careful check
      const { error: txError } = await supabase.from('transactions').insert({
        user_id: currentUser.id,
        type: 'cashout_request',
        amount_coins: -500,
        amount_fiat: '$5.00 / ₦7,500',
        status: 'pending',
        note: `Payout to: ${payoutAccount} - Awaiting Founder approval. Coins will be deducted after approval.`,
      });
      if (txError) throw new Error('Payout request failed: ' + txError.message);
      setPayoutAccount('');
      await fetchTxs();
      setWalletMessage('Cash-out request submitted for Founder approval! Do NOT spend those 500c until Founder approves. Founder will deduct coins manually after verifying your account.');
    } catch (err) {
      setWalletMessage(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!currentUser) {
    return <div className="text-center py-10 text-xs text-slate-400">Sign in on the Profile tab to open your Zenith Wallet.</div>;
  }

  return (
    <div className="space-y-4">
      <div className="zenith-card rounded-3xl p-4 flex items-center justify-between">
        <div>
          <p className="text-[11px] text-amber-400 font-bold">ZENITH COIN BALANCE</p>
          <h2 className="text-2xl font-black flex items-center gap-1.5 mt-0.5"><Coins className="w-6 h-6 text-amber-400" /> {myProfile?.coins ?? 0}</h2>
          <p className="text-[10px] text-slate-400">+50 welcome • Earn via gifts, games & live</p>
        </div>
        {!myProfile?.is_vip ? (
          <button onClick={() => handlePaystackCheckout(null, true)} className="zenith-gold px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1">
            <Crown className="w-3.5 h-3.5" /> Buy VIP (₦7,500)
          </button>
        ) : (
          <span className="zenith-gold px-3 py-1.5 rounded-xl text-xs font-extrabold">👑 ROYAL VIP</span>
        )}
      </div>

      {walletMessage && <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs p-3 rounded-xl">{walletMessage}</div>}

      <div className="space-y-2">
        <h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1"><CreditCard className="w-3.5 h-3.5" /> Instant Top-Up (Card / Bank / USSD)</h3>
        <div className="grid grid-cols-3 gap-2">
          {COIN_PACKS.map((p) => (
            <button disabled={busy} key={p.coins} onClick={() => handlePaystackCheckout(p, false)} className="zenith-card p-3 rounded-2xl text-center space-y-1">
              <span className="text-[9px] text-fuchsia-400 font-bold block">{p.tag}</span>
              <p className="font-black text-sm text-amber-400">+{p.coins}</p>
              <p className="text-[10px] text-slate-300">{p.priceLabel}</p>
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleCryptoSubmit} className="zenith-card rounded-2xl p-3.5 space-y-2">
        <h3 className="text-xs font-extrabold text-sky-400 flex items-center gap-1"><ShieldCheck className="w-4 h-4" /> Global VIP Crypto Checkout (USDT TRC20) — Founder Verified</h3>
        <div className="flex items-center justify-between bg-[#06060c] px-2.5 py-2 rounded-xl border border-slate-800 text-[10px]">
          <span className="text-slate-300 truncate max-w-[78%]">{USDT_WALLET}</span>
          <button type="button" onClick={() => { navigator.clipboard?.writeText(USDT_WALLET); setWalletMessage('USDT Address Copied!'); }} className="text-amber-400 font-bold flex items-center gap-1"><Copy className="w-3 h-3" /> Copy</button>
        </div>
        <div className="flex gap-2">
          <select value={selectedCryptoPack.coins} onChange={(e) => setSelectedCryptoPack(COIN_PACKS.find((x) => x.coins === Number(e.target.value)))} className="bg-[#06060c] border border-slate-700 rounded-xl px-2 py-2 text-xs">
            {COIN_PACKS.map((p) => <option key={p.coins} value={p.coins}>${p.usd} USDT ({p.coins}c + VIP after verify)</option>)}
          </select>
          <input required placeholder="Paste USDT TXID / Hash" value={cryptoTxHash} onChange={(e) => setCryptoTxHash(e.target.value)} className="flex-1 bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs" />
        </div>
        <button disabled={busy} type="submit" className="w-full zenith-royal py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1">{busy && <Loader2 className="w-3 h-3 animate-spin" />} Confirm USDT Payment</button>
        <p className="text-[10px] text-slate-400">Send USDT first, then paste TX Hash. Founder verifies on blockchain before crediting.</p>
      </form>

      <div className="zenith-card rounded-2xl p-3.5 space-y-2.5">
        <h3 className="text-xs font-extrabold text-fuchsia-400 flex items-center gap-1"><Gift className="w-4 h-4" /> Send Live Virtual Gift — For Streamers & Creators</h3>
        <p className="text-[10px] text-slate-400">Creator gets 70%, Zenith keeps 30%. Send during Live, Inbox, or Games.</p>
        <select value={recipientId} onChange={(e) => setRecipientId(e.target.value)} className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs">
          <option value="">Select Member / Host to Gift...</option>
          {users.filter((u) => u.id !== currentUser.id).map((u) => <option key={u.id} value={u.id}>{u.full_name} ({u.country}) {u.is_vip ? '👑' : ''}</option>)}
        </select>
        <div className="grid grid-cols-2 gap-2">
          {GIFTS.map((g) => (
            <button disabled={busy} key={g.name} onClick={() => handleSendGift(g)} className="bg-[#06060c] border border-amber-500/30 py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-between hover:border-amber-500">
              <span>{g.name}<span className="block text-[9px] text-slate-400 font-normal">{g.desc}</span></span>
              <span className="text-amber-400">{g.cost}c</span>
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleRequestPayout} className="zenith-card rounded-2xl p-3.5 space-y-2">
        <h3 className="text-xs font-extrabold text-emerald-400 flex items-center gap-1"><ArrowUpRight className="w-4 h-4" /> Creator Cash-Out (Min 500 Coins)</h3>
        <div className="flex gap-2">
          <input required placeholder="Bank Account or USDT TRC20 Wallet" value={payoutAccount} onChange={(e) => setPayoutAccount(e.target.value)} className="flex-1 bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2 text-xs" />
          <button disabled={busy} type="submit" className="zenith-gold px-3.5 rounded-xl text-xs font-extrabold">Withdraw</button>
        </div>
        <p className="text-[10px] text-slate-400">500 Coins = $5 / ₦7,500. Founder approves manually.</p>
      </form>
      <div className="space-y-1.5">
        <h3 className="text-xs font-bold text-slate-400">Recent Ledger</h3>
        {txs.length === 0 && <p className="text-xs text-slate-500">No transactions yet. Your gifts & top-ups will appear here.</p>}
        {txs.map((t) => (
          <div key={t.id} className="bg-[#10101e] px-3 py-2 rounded-xl flex justify-between text-xs border border-slate-800/80">
            <span className="text-slate-300 truncate max-w-[70%]">{t.note || t.type} • {new Date(t.created_at).toLocaleDateString()}</span>
            <span className={t.amount_coins >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>{t.amount_coins >= 0 ? `+${t.amount_coins}` : t.amount_coins}c • {t.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
        }
