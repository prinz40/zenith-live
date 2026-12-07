'use client';
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { ShieldAlert, Users, Coins, Crown, CheckCircle, XCircle, Ban, BadgeCheck, Search, Gift } from 'lucide-react';

export const FOUNDER_EMAIL = 'adelowokellyt@gmail.com';

export default function AdminHub({ currentUser, users, refreshUsers }) {
  const [allTxs, setAllTxs] = useState([]);
  const [subTab, setSubTab] = useState('payouts');
  const [adminMessage, setAdminMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [grantAmount, setGrantAmount] = useState(100);
  const [busy, setBusy] = useState(false);
  const [verifyQueue, setVerifyQueue] = useState([]);

  useEffect(() => {
    if (currentUser?.email === FOUNDER_EMAIL) { fetchAllTxs(); fetchVerifyQueue(); }
  }, [currentUser]);

  const fetchAllTxs = async () => {
    const { data, error } = await supabase.from('transactions').select('*').order('created_at', { ascending: false }).limit(40);
    if (error) console.log('[ZENITH Admin] fetch tx failed - Check RLS for transactions:', error.message);
    if (data) setAllTxs(data);
  };

  const fetchVerifyQueue = async () => {
    const { data } = await supabase.from('selfie_verifications').select('*').order('created_at', { ascending: false }).limit(50);
    if (data) setVerifyQueue(data);
  };

  const approveFace = async (v) => {
    if (!confirm(`APPROVE ${v.full_name}?\nAge: ${v.age}\nCheck face matches profile photo.`)) return;
    await supabase.from('selfie_verifications').update({ status: 'approved' }).eq('id', v.id);
    await supabase.from('profiles').update({ is_verified: true }).eq('id', v.user_id);
    await supabase.from('notifications').insert({ user_id: v.user_id, title: '✅ You are Verified!', message: 'Your face verification was approved. You now have a Verified badge.' });
    setAdminMessage(`✅ ${v.full_name} APPROVED`);
    fetchVerifyQueue(); refreshUsers?.();
  };

  const rejectFace = async (v) => {
    if (!confirm(`REJECT ${v.full_name}? They will need to re-submit a clearer selfie.`)) return;
    await supabase.from('selfie_verifications').update({ status: 'rejected' }).eq('id', v.id);
    await supabase.from('notifications').insert({ user_id: v.user_id, title: 'Face Verification Rejected', message: 'Your selfie was unclear or did not match. Please submit a clearer face photo.' });
    setAdminMessage(`Rejected ${v.full_name}`);
    fetchVerifyQueue();
  };

  if (currentUser?.email !== FOUNDER_EMAIL) {
    return <div className="text-center py-10 text-xs text-rose-400 font-bold">Restricted: Founder Access Only.</div>;
  }

  const updateTxStatus = async (tx) => {
    const action = tx.status === 'pending' ? 'completed' : tx.status;
    if (!confirm(`Approve this transaction?\n\n${tx.type} • ${tx.note}\nAmount: ${tx.amount_coins}c • ${tx.amount_fiat}\n\nFor CASH-OUT: This will DEDUCT 500c from user after you confirm.\nFor CRYPTO: This will CREDIT coins + VIP after you confirm.\n\nContinue?`)) return;
    setBusy(true);
    try {
      if (tx.type === 'cashout_request') {
        const { data: profile } = await supabase.from('profiles').select('coins').eq('id', tx.user_id).single();
        if ((profile?.coins || 0) < 500) throw new Error('User no longer has 500c. They spent it. Reject instead and ask them to re-request.');
        const { error: deductError } = await supabase.from('profiles').update({ coins: (profile.coins || 0) - 500 }).eq('id', tx.user_id);
        if (deductError) throw deductError;
      }
      if (tx.type === 'crypto_pending' || tx.type === 'topup_pending') {
        const { data: profile } = await supabase.from('profiles').select('coins').eq('id', tx.user_id).single();
        const coinsToAdd = Math.abs(tx.amount_coins || 0) || 100;
        await supabase.from('profiles').update({ coins: (profile?.coins || 0) + coinsToAdd, is_vip: true }).eq('id', tx.user_id);
      }
      const { error } = await supabase.from('transactions').update({ status: 'completed' }).eq('id', tx.id);
      if (error) throw error;
      setAdminMessage('Transaction approved and coins updated!');
      await fetchAllTxs();
      await refreshUsers?.();
    } catch (err) {
      setAdminMessage('Approve failed: ' + err.message);
    } finally {
      setBusy(false);
    }
  };

  const rejectTx = async (tx) => {
    if (!confirm(`Reject this transaction?\n${tx.note}\nNo coins will change.`)) return;
    await supabase.from('transactions').update({ status: 'rejected' }).eq('id', tx.id);
    await fetchAllTxs();
    setAdminMessage('Transaction rejected.');
  };

  const toggleUserField = async (user, field, val) => {
    const label = field === 'is_banned' ? (val ? 'BAN' : 'UNBAN') : field === 'is_vip' ? (val ? 'MAKE VIP' : 'REVOKE VIP') : field === 'is_verified' ? (val ? 'VERIFY' : 'UNVERIFY') : field;
    if (!confirm(`${label} ${user.full_name}?\n${user.email || ''}`)) return;
    const { error } = await supabase.from('profiles').update({ [field]: val }).eq('id', user.id);
    if (error) { setAdminMessage('Update failed: ' + error.message); return; }
    setAdminMessage(`${user.full_name} — ${label} done.`);
    await refreshUsers();
  };

  const grantCoins = async (user) => {
    const amt = Number(grantAmount);
    if (!amt || amt <= 0) { setAdminMessage('Enter valid coin amount to grant.'); return; }
    if (!confirm(`Grant ${amt} Coins to ${user.full_name}?`)) return;
    const { error } = await supabase.from('profiles').update({ coins: (user.coins || 0) + amt }).eq('id', user.id);
    if (error) { setAdminMessage('Grant failed: ' + error.message); return; }
    await supabase.from('transactions').insert({ user_id: user.id, type: 'admin_grant', amount_coins: amt, status: 'completed', note: `Founder granted ${amt} Coins` });
    setAdminMessage(`Granted ${amt}c to ${user.full_name}!`);
    await refreshUsers();
  };

  const vipCount = users.filter((u) => u.is_vip).length;
  const totalCoins = users.reduce((sum, u) => sum + (u.coins || 0), 0);
  const verifiedCount = users.filter((u) => u.is_verified).length;
  const filteredUsers = users.filter(u => (u.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) || (u.country || '').toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="zenith-card rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-black text-sm text-amber-400 flex items-center gap-1.5"><ShieldAlert className="w-4 h-4 text-rose-500" /> ZENITH FOUNDER COMMAND</h2>
          <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full font-bold">LIVE</span>
        </div>
        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="bg-[#06060c] p-2.5 rounded-2xl border border-slate-800"><Users className="w-4 h-4 text-sky-400 mx-auto mb-1" /><p className="font-black text-sm">{users.length}</p><p className="text-[9px] text-slate-400">Members</p></div>
          <div className="bg-[#06060c] p-2.5 rounded-2xl border border-slate-800"><Crown className="w-4 h-4 text-amber-400 mx-auto mb-1" /><p className="font-black text-sm">{vipCount}</p><p className="text-[9px] text-slate-400">VIPs</p></div>
          <div className="bg-[#06060c] p-2.5 rounded-2xl border border-slate-800"><BadgeCheck className="w-4 h-4 text-sky-400 mx-auto mb-1" /><p className="font-black text-sm">{verifiedCount}</p><p className="text-[9px] text-slate-400">Verified</p></div>
          <div className="bg-[#06060c] p-2.5 rounded-2xl border border-slate-800"><Coins className="w-4 h-4 text-emerald-400 mx-auto mb-1" /><p className="font-black text-sm">{totalCoins}</p><p className="text-[9px] text-slate-400">Total Coins</p></div>
        </div>
        {adminMessage && <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs p-3 rounded-xl">{adminMessage}</div>}
      </div>

      <div className="flex gap-2 bg-[#10101e] p-1 rounded-2xl border border-amber-500/20">
        <button onClick={() => setSubTab('payouts')} className={`flex-1 py-2 rounded-xl text-xs font-extrabold ${subTab === 'payouts' ? 'zenith-gold' : 'text-slate-400'}`}>Cash-Outs & Crypto</button>
        <button onClick={() => setSubTab('users')} className={`flex-1 py-2 rounded-xl text-xs font-extrabold ${subTab === 'users' ? 'zenith-gold' : 'text-slate-400'}`}>Manage Users</button>
        <button onClick={() => setSubTab('verify')} className={`flex-1 py-2 rounded-xl text-xs font-extrabold ${subTab === 'verify' ? 'zenith-gold' : 'text-slate-400'}`}>Face Verify {verifyQueue.filter(v=>v.status==='pending').length > 0 && `(${verifyQueue.filter(v=>v.status==='pending').length})`}</button>
      </div>
      {subTab === 'payouts' && (
        <div className="space-y-2.5">
          {allTxs.length === 0 && <p className="text-center text-xs text-slate-500 py-6">No transactions yet. Top-ups, gifts, and cash-outs will appear here.</p>}
          {allTxs.map((t) => (
            <div key={t.id} className="zenith-card p-3 rounded-2xl space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] font-bold uppercase text-amber-400">{t.type} • {t.status}</span>
                  <p className="text-xs font-bold text-white mt-0.5">{t.note}</p>
                  {t.payment_ref && <p className="text-[10px] text-slate-400 break-all">Ref: {t.payment_ref}</p>}
                  <p className="text-[10px] text-slate-500">{new Date(t.created_at).toLocaleString()}</p>
                </div>
                <span className="text-xs font-black text-emerald-400">{t.amount_fiat} • {t.amount_coins}c</span>
              </div>
              {t.status !== 'completed' && t.status !== 'rejected' && (
                <div className="flex gap-2 pt-1">
                  <button disabled={busy} onClick={() => updateTxStatus(t)} className="flex-1 bg-emerald-600 py-1.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1 disabled:opacity-50"><CheckCircle className="w-3.5 h-3.5" /> Approve + Update Coins</button>
                  <button disabled={busy} onClick={() => rejectTx(t)} className="flex-1 bg-rose-700 py-1.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1 disabled:opacity-50"><XCircle className="w-3.5 h-3.5" /> Reject</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {subTab === 'users' && (
        <div className="space-y-2">
          <div className="flex gap-2">
            <div className="flex-1 flex items-center gap-1 bg-[#06060c] border border-slate-700 rounded-xl px-3"><Search className="w-3 h-3 text-slate-400" /><input placeholder="Search name or country..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="flex-1 bg-transparent py-2 text-xs outline-none" /></div>
            <div className="flex items-center gap-1 bg-[#06060c] border border-slate-700 rounded-xl px-2"><Gift className="w-3 h-3 text-amber-400" /><input type="number" value={grantAmount} onChange={(e) => setGrantAmount(e.target.value)} className="w-16 bg-transparent py-2 text-xs outline-none" /><span className="text-[10px] text-slate-400">c grant</span></div>
          </div>
          {filteredUsers.map((u) => (
            <div key={u.id} className="zenith-card p-3 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-xs flex items-center gap-1">{u.full_name} ({u.country}) {u.is_verified && <BadgeCheck className="w-3 h-3 text-sky-400" />} {u.is_vip && <Crown className="w-3 h-3 text-amber-400" />}</p>
                  <p className="text-[10px] text-slate-400">{u.coins}c • {u.is_vip ? 'VIP' : 'Free'} • {u.is_verified ? 'Verified' : 'Not Verified'} {u.is_banned ? '• BANNED' : ''}</p>
                </div>
                <button onClick={() => grantCoins(u)} className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">+ Grant {grantAmount}c</button>
              </div>
              <div className="flex gap-1.5">
                <button onClick={() => toggleUserField(u, 'is_verified', !u.is_verified)} className="flex-1 px-2 py-1.5 rounded-lg bg-sky-500/20 text-sky-300 text-[10px] font-bold">{u.is_verified ? 'Unverify' : 'Verify ✅'}</button>
                <button onClick={() => toggleUserField(u, 'is_vip', !u.is_vip)} className="flex-1 px-2 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 text-[10px] font-bold">{u.is_vip ? 'Revoke VIP' : 'Make VIP'}</button>
                <button onClick={() => toggleUserField(u, 'is_banned', !u.is_banned)} className="flex-1 px-2 py-1.5 rounded-lg bg-rose-900/50 text-rose-300 text-[10px] font-bold flex items-center justify-center gap-1"><Ban className="w-3 h-3" /> {u.is_banned ? 'Unban' : 'Ban'}</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'verify' && (
        <div className="space-y-2.5">
          <p className="text-[11px] text-slate-400">Only YOU see this. Users only see Approved / Rejected, never who approved.</p>
          {verifyQueue.length === 0 && <p className="text-center text-xs text-slate-500 py-6">No face verifications yet.</p>}
          {verifyQueue.map((v) => (
            <div key={v.id} className="zenith-card p-3 rounded-2xl space-y-2">
              <div className="flex gap-3">
                <img src={v.selfie_url} className="w-20 h-20 object-cover rounded-xl border border-amber-500/30" />
                <div className="flex-1">
                  <p className="text-xs font-bold">{v.full_name} • Age {v.age}</p>
                  <p className="text-[10px] text-slate-400">Status: {v.status} • {new Date(v.created_at).toLocaleString()}</p>
                  <p className="text-[10px] text-slate-500">User ID: {v.user_id?.slice(0,8)}...</p>
                </div>
              </div>
              {v.status === 'pending' && (
                <div className="flex gap-2">
                  <button onClick={() => approveFace(v)} className="flex-1 bg-emerald-600 py-2 rounded-xl text-xs font-extrabold">✅ Approve + Verify</button>
                  <button onClick={() => rejectFace(v)} className="flex-1 bg-rose-700 py-2 rounded-xl text-xs font-extrabold">❌ Reject</button>
                </div>
              )}
              {v.status !== 'pending' && <p className="text-[11px] text-center font-bold text-slate-400">Already {v.status}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
        }
