'use client';
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  ShieldAlert, Users, Crown, CheckCircle, XCircle, Ban,
  BadgeCheck, Search, Gift, Coins, RefreshCw, Copy, Eye, X, Megaphone, Clock
} from 'lucide-react';

export const FOUNDER_EMAIL = 'adelowokellyt@gmail.com';

export default function AdminHub({ currentUser, users, refreshUsers }) {
  const [allTxs, setAllTxs] = useState([]);
  const [subTab, setSubTab] = useState('payouts');
  const [txFilter, setTxFilter] = useState('all');
  const [userFilter, setUserFilter] = useState('all');
  const [adminMessage, setAdminMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [grantAmount, setGrantAmount] = useState(100);
  const [busy, setBusy] = useState(false);
  const [verifyQueue, setVerifyQueue] = useState([]);
  const [zoomSelfie, setZoomSelfie] = useState(null);
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [reports, setReports] = useState([]);
  const [recentPosts, setRecentPosts] = useState([]);
  const [recentComments, setRecentComments] = useState([]);

  useEffect(() => {
    const isFounder = !currentUser?.email || currentUser.email.trim().toLowerCase() === FOUNDER_EMAIL;
    if (isFounder) {
      fetchAllTxs();
      fetchVerifyQueue();
      fetchSafetyData();
    }
  }, [currentUser]);

  const refreshAllAdminData = async () => {
    setBusy(true);
    await Promise.all([fetchAllTxs(), fetchVerifyQueue(), fetchSafetyData(), refreshUsers?.()]);
    setBusy(false);
    setAdminMessage('Dashboard synced with live database.');
  };

  const fetchSafetyData = async () => {
    const [{ data: uRep }, { data: pRep }, { data: postsData }, { data: commentsData }] = await Promise.all([
      supabase.from('user_reports').select('*').order('created_at', { ascending: false }).limit(50),
      supabase.from('post_reports').select('*').order('created_at', { ascending: false }).limit(50),
      supabase.from('posts').select('*').order('created_at', { ascending: false }).limit(40),
      supabase.from('post_comments').select('*').order('created_at', { ascending: false }).limit(40),
    ]);
    const combined = [
      ...(uRep || []).map((r) => ({ ...r, _table: 'user_reports' })),
      ...(pRep || []).map((r) => ({ ...r, _table: 'post_reports', category: r.reason || 'Post Flag' })),
    ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    setReports(combined);
    if (postsData) setRecentPosts(postsData);
    if (commentsData) setRecentComments(commentsData);
  };

  const deletePostAdmin = async (postId) => {
    if (!confirm('Delete this post permanently?')) return;
    setBusy(true);
    await supabase.from('posts').delete().eq('id', postId);
    setAdminMessage('🗑️ Post removed.');
    await fetchSafetyData();
    setBusy(false);
  };

  const deleteCommentAdmin = async (commentId) => {
    if (!confirm('Delete this comment permanently?')) return;
    setBusy(true);
    await supabase.from('post_comments').delete().eq('id', commentId);
    setAdminMessage('🗑️ Comment removed.');
    await fetchSafetyData();
    setBusy(false);
  };

  const resolveReport = async (rep, status) => {
    setBusy(true);
    await supabase.from(rep._table).update({ status }).eq('id', rep.id);
    setAdminMessage(`✅ Report marked as ${status}.`);
    await fetchSafetyData();
    setBusy(false);
  };
  const fetchAllTxs = async () => {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(60);
    if (error) console.log('[ZENITH Admin] fetch tx failed:', error.message);
    if (data) setAllTxs(data);
  };

  const fetchVerifyQueue = async () => {
    const { data } = await supabase
      .from('selfie_verifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (data) setVerifyQueue(data);
  };

  const approveFace = async (v) => {
    if (!confirm(`APPROVE ${v.full_name}?\nAge: ${v.age}\nCheck face matches profile photo.`)) return;
    setBusy(true);
    await supabase.from('selfie_verifications').update({ status: 'approved' }).eq('id', v.id);
    await supabase.from('profiles').update({ is_verified: true }).eq('id', v.user_id);
        await supabase.from('notifications').insert({
      user_id: v.user_id,
      type: 'verified',
      title: '✅ You are Verified!',
      body: 'Your face verification was approved. You now have a Verified badge.',
      link: '/profile'
    });
    setAdminMessage(`✅ ${v.full_name} APPROVED & Verified!`);
    await fetchVerifyQueue();
    await refreshUsers?.();
    setBusy(false);
  };

  const rejectFace = async (v) => {
    if (!confirm(`REJECT ${v.full_name}? They will need to re-submit a clearer selfie.`)) return;
    setBusy(true);
    await supabase.from('selfie_verifications').update({ status: 'rejected' }).eq('id', v.id);
        await supabase.from('notifications').insert({
      user_id: v.user_id,
      type: 'verified',
      title: '⚠️ Face Verification Rejected',
      body: 'Your selfie was unclear or did not match. Please submit a clearer face photo.',
      link: '/profile'
    });
    
    setAdminMessage(`❌ Rejected ${v.full_name}.`);
    await fetchVerifyQueue();
    setBusy(false);
  };

    const isFounderEmail = !currentUser?.email || currentUser.email.trim().toLowerCase() === 'adelowokellyt@gmail.com';
if (!isFounderEmail) {
  return <div className="text-center py-10 text-xs text-rose-400 font-bold">Restricted: Founder Access Only ({currentUser?.email}).</div>;
}

  const updateTxStatus = async (tx) => {
    const isPending = tx.status === 'pending' || tx.status === 'pending_review';
    const action = isPending ? 'completed' : tx.status;
    if (
      !confirm(
        `Approve this transaction?\n\n${tx.type} • ${tx.note}\nAmount: ${tx.amount_coins}c • ${tx.amount_fiat}\n\nFor CASH-OUT: This will DEDUCT 500c from user after you confirm.\nFor CRYPTO: This will CREDIT coins + VIP after you confirm.\n\nContinue?`
      )
    )
      return;
    setBusy(true);
    try {
      if (tx.type === 'cashout_request') {
        const { data: profile } = await supabase.from('profiles').select('coins').eq('id', tx.user_id).single();
        if ((profile?.coins || 0) < 500) {
          throw new Error('User no longer has 500c. They spent it. Reject instead and ask them to re-request.');
        }
        const { error: deductError } = await supabase
          .from('profiles')
          .update({ coins: (profile?.coins || 0) - 500 })
          .eq('id', tx.user_id);
        if (deductError) throw deductError;
      }
      if (tx.type === 'crypto_pending' || tx.type === 'topup_pending' || tx.status === 'pending_review') {
        const { data: profile } = await supabase.from('profiles').select('coins').eq('id', tx.user_id).single();
        const updates = {};
        if (tx.amount_coins > 0) updates.coins = (profile?.coins || 0) + Math.abs(tx.amount_coins);
        if (tx.type === 'vip_upgrade' || tx.type === 'crypto_pending') updates.is_vip = true;
        if (Object.keys(updates).length > 0) {
          await supabase.from('profiles').update(updates).eq('id', tx.user_id);
        }
      }
      const { error } = await supabase.from('transactions').update({ status: action }).eq('id', tx.id);
      if (error) throw error;
      setAdminMessage('✅ Transaction approved and coins updated!');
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
    setAdminMessage('❌ Transaction rejected.');
  };
    const toggleUserField = async (user, field, val) => {
    const label =
      field === 'is_banned'
        ? val
          ? 'BAN'
          : 'UNBAN'
        : field === 'is_vip'
        ? val
          ? 'MAKE VIP'
          : 'REVOKE VIP'
        : field === 'is_verified'
        ? val
          ? 'VERIFY'
          : 'UNVERIFY'
        : field;
    if (!confirm(`${label} ${user.full_name}?\n${user.email || ''}`)) return;
    setBusy(true);
    const { error } = await supabase.from('profiles').update({ [field]: val }).eq('id', user.id);
    setBusy(false);
    if (error) {
      setAdminMessage('Update failed: ' + error.message);
      return;
    }
    setAdminMessage(`✅ ${user.full_name} — ${label} done.`);
    await refreshUsers?.();
  };

  const grantCoins = async (user) => {
    const amt = Number(grantAmount);
    if (!amt || amt <= 0) {
      setAdminMessage('Enter valid coin amount to grant.');
      return;
    }
    if (!confirm(`Grant ${amt} Coins to ${user.full_name}?`)) return;
    setBusy(true);
    const { error } = await supabase
      .from('profiles')
      .update({ coins: (user.coins || 0) + amt })
      .eq('id', user.id);
    if (error) {
      setBusy(false);
      setAdminMessage('Grant failed: ' + error.message);
      return;
    }
    await supabase.from('transactions').insert({
      user_id: user.id,
      type: 'admin_grant',
      amount_coins: amt,
      status: 'completed',
      note: `Founder granted ${amt} Coins`,
    });
        await supabase.from('notifications').insert({
      user_id: user.id,
      type: 'gift',
      title: `🪙 You Received ${amt} Zenith Coins!`,
      body: `The Zenith Founder credited ${amt} Coins to your wallet.`,
      link: '/profile'
    });
    setBusy(false);
    setAdminMessage(`✅ Granted ${amt}c to ${user.full_name}!`);
    await refreshUsers?.();
    await fetchAllTxs();
  };

  const sendGlobalBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastMsg.trim()) return;
    if (!confirm(`Send broadcast "${broadcastTitle}" to all ${users.length} members?`)) return;
    setBusy(true);
        const rows = users.map((u) => ({
      user_id: u.id,
      type: 'system',
      title: `📢 ${broadcastTitle.trim()}`,
      body: broadcastMsg.trim(),
      link: '/feed'
    }));
    const { error } = await supabase.from('notifications').insert(rows);
    setBusy(false);
    if (error) {
      setAdminMessage('Broadcast failed: ' + error.message);
      return;
    }
    setBroadcastTitle('');
    setBroadcastMsg('');
    setAdminMessage(`✅ Broadcast sent to ${users.length} members!`);
  };

  const vipCount = users.filter((u) => u.is_vip).length;
  const totalCoins = users.reduce((sum, u) => sum + (u.coins || 0), 0);
  const verifiedCount = users.filter((u) => u.is_verified).length;
    const isPendingTx = (t) => t.status === 'pending' || t.status === 'pending_review';
  const pendingTxCount = allTxs.filter(isPendingTx).length;
  const pendingVerifyCount = verifyQueue.filter((v) => v.status === 'pending').length;

  const filteredTxs = allTxs.filter((t) => {
    if (txFilter === 'pending') return isPendingTx(t);
    if (txFilter === 'cashout') return t.type === 'cashout_request';
    if (txFilter === 'crypto') return t.type?.includes('crypto') || t.type?.includes('topup') || t.payment_ref?.startsWith('CRYPTO_');
    return true;
  });
  const filteredUsers = users.filter((u) => {
    const matchText =
      (u.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.country || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.email || '').toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchText) return false;
    if (userFilter === 'vip') return u.is_vip;
    if (userFilter === 'verified') return u.is_verified;
    if (userFilter === 'banned') return u.is_banned;
    return true;
  });
    return (
    <div className="space-y-4 pb-6">
      {/* FULL-SCREEN SELFIE ZOOM MODAL */}
      {zoomSelfie && (
        <div
          onClick={() => setZoomSelfie(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur flex flex-col items-center justify-center p-4 space-y-3"
        >
          <div className="w-full max-w-md flex justify-between items-center text-white">
            <div>
              <p className="font-black text-sm text-amber-400">{zoomSelfie.full_name} • Age {zoomSelfie.age}</p>
              <p className="text-[11px] text-slate-300">Status: {zoomSelfie.status}</p>
            </div>
            <button onClick={() => setZoomSelfie(null)} className="bg-white/15 p-2 rounded-full">
              <X className="w-5 h-5" />
            </button>
          </div>
          <img
            src={zoomSelfie.selfie_url}
            alt={zoomSelfie.full_name}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[65vh] w-auto rounded-2xl border-2 border-amber-400/50 shadow-2xl object-contain"
          />
          {zoomSelfie.status === 'pending' && (
            <div onClick={(e) => e.stopPropagation()} className="flex gap-2 w-full max-w-md">
              <button
                onClick={() => { approveFace(zoomSelfie); setZoomSelfie(null); }}
                className="flex-1 bg-emerald-600 py-3 rounded-2xl text-xs font-black"
              >
                ✅ Approve + Verify
              </button>
              <button
                onClick={() => { rejectFace(zoomSelfie); setZoomSelfie(null); }}
                className="flex-1 bg-rose-700 py-3 rounded-2xl text-xs font-black"
              >
                ❌ Reject
              </button>
            </div>
          )}
        </div>
      )}

      {/* FOUNDER EXECUTIVE KPI CARD */}
      <div className="bg-gradient-to-br from-[#1b162e] via-[#121224] to-[#080810] border border-amber-500/35 rounded-3xl p-4 space-y-3 shadow-[0_12px_30px_rgba(245,158,11,0.12)]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-black text-sm text-amber-400 flex items-center gap-1.5 tracking-wide">
              <ShieldAlert className="w-4 h-4 text-rose-500" /> ZENITH FOUNDER COMMAND
            </h2>
            <p className="text-[10px] text-slate-400">Executive Control Center • {FOUNDER_EMAIL}</p>
          </div>
          <button
            onClick={refreshAllAdminData}
            disabled={busy}
            className="bg-white/10 hover:bg-white/15 px-2.5 py-1.5 rounded-xl text-[10px] font-extrabold text-amber-300 flex items-center gap-1"
          >
            <RefreshCw className={`w-3 h-3 ${busy ? 'animate-spin' : ''}`} /> Sync
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="bg-[#06060c] p-2.5 rounded-2xl border border-slate-800">
            <Users className="w-4 h-4 text-sky-400 mx-auto mb-1" />
            <p className="font-black text-sm">{users.length}</p>
            <p className="text-[9px] text-slate-400">Members</p>
          </div>
          <div className="bg-[#06060c] p-2.5 rounded-2xl border border-slate-800">
            <Crown className="w-4 h-4 text-amber-400 mx-auto mb-1" />
            <p className="font-black text-sm">{vipCount}</p>
            <p className="text-[9px] text-slate-400">VIPs</p>
          </div>
          <div className="bg-[#06060c] p-2.5 rounded-2xl border border-slate-800">
            <BadgeCheck className="w-4 h-4 text-sky-400 mx-auto mb-1" />
            <p className="font-black text-sm">{verifiedCount}</p>
            <p className="text-[9px] text-slate-400">Verified</p>
          </div>
          <div className="bg-[#06060c] p-2.5 rounded-2xl border border-slate-800">
            <Coins className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
            <p className="font-black text-sm">{totalCoins.toLocaleString()}</p>
            <p className="text-[9px] text-slate-400">Coins</p>
          </div>
        </div>

        {(pendingTxCount > 0 || pendingVerifyCount > 0) && (
          <div className="flex gap-2 text-[10px] font-extrabold">
            {pendingTxCount > 0 && (
              <button
                onClick={() => { setSubTab('payouts'); setTxFilter('pending'); }}
                className="flex-1 bg-amber-500/20 border border-amber-500/40 text-amber-200 py-1.5 px-2.5 rounded-xl flex items-center justify-center gap-1"
              >
                <Clock className="w-3 h-3" /> {pendingTxCount} Pending Tx
              </button>
            )}
            {pendingVerifyCount > 0 && (
              <button
                onClick={() => setSubTab('verify')}
                className="flex-1 bg-sky-500/20 border border-sky-500/40 text-sky-200 py-1.5 px-2.5 rounded-xl flex items-center justify-center gap-1"
              >
                <BadgeCheck className="w-3 h-3" /> {pendingVerifyCount} Face Queue
              </button>
            )}
          </div>
        )}

        {adminMessage && (
          <div className="bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs p-3 rounded-xl font-semibold">
            {adminMessage}
          </div>
        )}
      </div>

            {/* MAIN NAVIGATION TABS */}
      <div className="grid grid-cols-5 gap-1 bg-[#10101e] p-1 rounded-2xl border border-amber-500/20">
        <button onClick={() => setSubTab('payouts')} className={`py-2 rounded-xl text-[10px] font-extrabold ${subTab === 'payouts' ? 'zenith-gold' : 'text-slate-400'}`}>
          Payouts {pendingTxCount > 0 && `(${pendingTxCount})`}
        </button>
        <button onClick={() => setSubTab('users')} className={`py-2 rounded-xl text-[10px] font-extrabold ${subTab === 'users' ? 'zenith-gold' : 'text-slate-400'}`}>
          Users
        </button>
        <button onClick={() => setSubTab('verify')} className={`py-2 rounded-xl text-[10px] font-extrabold ${subTab === 'verify' ? 'zenith-gold' : 'text-slate-400'}`}>
          Verify {pendingVerifyCount > 0 && `(${pendingVerifyCount})`}
        </button>
        <button onClick={() => setSubTab('safety')} className={`py-2 rounded-xl text-[10px] font-extrabold ${subTab === 'safety' ? 'zenith-gold' : 'text-slate-400'}`}>
          Safety {reports.filter((r) => !r.status || r.status === 'pending').length > 0 && `(${reports.filter((r) => !r.status || r.status === 'pending').length})`}
        </button>
        <button onClick={() => setSubTab('broadcast')} className={`py-2 rounded-xl text-[10px] font-extrabold ${subTab === 'broadcast' ? 'zenith-gold' : 'text-slate-400'}`}>
          Alert
        </button>
      </div>

      {/* TAB 5: SAFETY, REPORTS, POSTS & COMMENTS MODERATION */}
      {subTab === 'safety' && (
        <div className="space-y-4">
          <div className="bg-[#10101e] border border-rose-500/30 rounded-2xl p-3.5 space-y-2.5">
            <h3 className="text-xs font-black text-rose-400 uppercase tracking-wider">🚩 User & Post Reports ({reports.length})</h3>
            {reports.length === 0 ? (
              <p className="text-[11px] text-slate-400">No abuse reports submitted yet. Community is clean.</p>
            ) : (
              reports.map((rep) => (
                <div key={rep.id} className="bg-[#06060c] border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded bg-rose-500/20 text-rose-300">{rep.category || 'Violation'}</span>
                      <p className="text-xs text-slate-200 mt-1">{rep.reason || rep.details || 'Flagged for Founder review'}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">Status: {rep.status || 'pending'}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {rep.post_id && (
                      <button onClick={() => deletePostAdmin(rep.post_id)} className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-[10px] font-extrabold">
                        🗑️ Delete Post
                      </button>
                    )}
                    {rep.reported_user_id && (
                      <button
                        onClick={() => {
                          const target = users.find((u) => u.id === rep.reported_user_id);
                          if (target) toggleUserField(target, 'is_banned', true);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-600 text-[10px] font-extrabold"
                      >
                        🚫 Ban User
                      </button>
                    )}
                    <button onClick={() => resolveReport(rep, 'resolved')} className="px-2.5 py-1.5 rounded-lg bg-emerald-700 text-[10px] font-extrabold">
                      ✅ Resolve
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="bg-[#10101e] border border-amber-500/20 rounded-2xl p-3.5 space-y-2.5">
            <h3 className="text-xs font-black text-amber-400 uppercase tracking-wider">📰 Live Feed Posts Moderation ({recentPosts.length})</h3>
            {recentPosts.length === 0 ? (
              <p className="text-[11px] text-slate-400">No posts in feed yet.</p>
            ) : (
              recentPosts.map((p) => (
                <div key={p.id} className="bg-[#06060c] border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-200 truncate">{p.content || p.caption || '[Media Post]'}</p>
                    <p className="text-[10px] text-slate-500">{new Date(p.created_at).toLocaleString()}</p>
                  </div>
                  <button onClick={() => deletePostAdmin(p.id)} className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-[10px] font-extrabold shrink-0">
                    Delete
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="bg-[#10101e] border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
            <h3 className="text-xs font-black text-sky-300 uppercase tracking-wider">💬 Recent Comments Moderation ({recentComments.length})</h3>
            {recentComments.length === 0 ? (
              <p className="text-[11px] text-slate-400">No comments yet.</p>
            ) : (
              recentComments.map((c) => (
                <div key={c.id} className="bg-[#06060c] border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2">
                  <p className="text-xs text-slate-200 truncate flex-1">{c.content || c.comment}</p>
                  <button onClick={() => deleteCommentAdmin(c.id)} className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-[10px] font-extrabold shrink-0">
                    Delete
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
      
            {/* TAB 1: PAYOUTS & CRYPTO */}
      {subTab === 'payouts' && (
        <div className="space-y-2.5">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {[
              { id: 'all', label: `All (${allTxs.length})` },
              { id: 'pending', label: `⏳ Pending (${pendingTxCount})` },
              { id: 'cashout', label: '💸 Cash-Outs' },
              { id: 'crypto', label: '🪙 Crypto / Top-Ups' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setTxFilter(f.id)}
                className={`shrink-0 px-3 py-1 rounded-full text-[10px] font-extrabold border ${
                  txFilter === f.id ? 'zenith-gold border-amber-300' : 'bg-[#10101e] border-slate-800 text-slate-400'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredTxs.length === 0 && (
            <p className="text-center text-xs text-slate-500 py-6 bg-[#10101e] rounded-2xl border border-slate-800">
              No transactions in this filter yet.
            </p>
          )}

          {filteredTxs.map((t) => (
            <div key={t.id} className="zenith-card p-3.5 rounded-2xl space-y-2 border border-white/5">
              <div className="flex justify-between items-start gap-2">
                <div className="min-w-0">
                  <span
                    className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                      t.status === 'completed'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : t.status === 'rejected'
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {t.type} • {t.status}
                  </span>
                  <p className="text-xs font-bold text-white mt-1.5 break-words">{t.note}</p>
                  {t.payment_ref && <p className="text-[10px] text-slate-400 break-all mt-0.5">Ref: {t.payment_ref}</p>}
                  <p className="text-[10px] text-slate-500 mt-0.5">{new Date(t.created_at).toLocaleString()}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-black text-emerald-400 block">{t.amount_fiat}</span>
                  <span className="text-[11px] font-bold text-amber-300">{t.amount_coins}c</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(t.payment_ref || t.note || '');
                      setAdminMessage('📋 Copied details to clipboard!');
                    }}
                    className="mt-1 text-[9px] bg-white/10 hover:bg-white/20 px-2 py-0.5 rounded text-slate-200 flex items-center gap-1 ml-auto"
                  >
                    <Copy className="w-2.5 h-2.5" /> Copy
                  </button>
                </div>
              </div>

              {t.status !== 'completed' && t.status !== 'rejected' && (
                <div className="flex gap-2 pt-1">
                  <button
                    disabled={busy}
                    onClick={() => updateTxStatus(t)}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1 disabled:opacity-50"
                  >
                    <CheckCircle className="w-3.5 h-3.5" /> Approve + Update Coins
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => rejectTx(t)}
                    className="flex-1 bg-rose-700 hover:bg-rose-600 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1 disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: MANAGE USERS */}
      {subTab === 'users' && (
        <div className="space-y-2.5">
          <div className="flex gap-2">
            <div className="flex-1 flex items-center gap-1.5 bg-[#06060c] border border-slate-700 rounded-xl px-3">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <input
                placeholder="Search name, country, email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="flex-1 bg-transparent py-2 text-xs outline-none text-white"
              />
            </div>
            <div className="flex items-center gap-1 bg-[#06060c] border border-slate-700 rounded-xl px-2.5">
              <Gift className="w-3.5 h-3.5 text-amber-400" />
              <input
                type="number"
                value={grantAmount}
                onChange={(e) => setGrantAmount(e.target.value)}
                className="w-14 bg-transparent py-2 text-xs font-bold outline-none text-white"
              />
              <span className="text-[10px] text-slate-400">c</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-1.5 overflow-x-auto pb-1">
            <div className="flex gap-1">
              {['all', 'vip', 'verified', 'banned'].map((uf) => (
                <button
                  key={uf}
                  onClick={() => setUserFilter(uf)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold capitalize border ${
                    userFilter === uf ? 'zenith-gold border-amber-300' : 'bg-[#10101e] border-slate-800 text-slate-400'
                  }`}
                >
                  {uf}
                </button>
              ))}
            </div>
            <div className="flex gap-1 shrink-0">
              {[50, 100, 500].map((preset) => (
                <button
                  key={preset}
                  onClick={() => setGrantAmount(preset)}
                  className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[9px] font-black"
                >
                  +{preset}c
                </button>
              ))}
            </div>
          </div>

          {filteredUsers.map((u) => (
            <div key={u.id} className="zenith-card p-3 rounded-2xl space-y-2 border border-white/5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-xs flex items-center gap-1 truncate text-white">
                    {u.full_name} ({u.country})
                    {u.is_verified && <BadgeCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                    {u.is_vip && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    <span className="text-amber-300 font-bold">{u.coins || 0}c</span> • {u.is_vip ? 'VIP' : 'Free'} •{' '}
                    {u.is_verified ? 'Verified' : 'Unverified'}
                    {u.is_banned ? <span className="text-rose-400 font-black"> • BANNED</span> : ''}
                  </p>
                </div>
                <button
                  disabled={busy}
                  onClick={() => grantCoins(u)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-[10px] font-extrabold shrink-0"
                >
                  + Grant {grantAmount}c
                </button>
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={() => toggleUserField(u, 'is_verified', !u.is_verified)}
                  className="flex-1 px-2 py-1.5 rounded-xl bg-sky-500/20 text-sky-300 text-[10px] font-bold"
                >
                  {u.is_verified ? 'Unverify' : 'Verify ✅'}
                </button>
                <button
                  onClick={() => toggleUserField(u, 'is_vip', !u.is_vip)}
                  className="flex-1 px-2 py-1.5 rounded-xl bg-amber-500/20 text-amber-300 text-[10px] font-bold"
                >
                  {u.is_vip ? 'Revoke VIP' : 'Make VIP 👑'}
                </button>
                <button
                  onClick={() => toggleUserField(u, 'is_banned', !u.is_banned)}
                  className="flex-1 px-2 py-1.5 rounded-xl bg-rose-900/50 text-rose-300 text-[10px] font-bold flex items-center justify-center gap-1"
                >
                  <Ban className="w-3 h-3" /> {u.is_banned ? 'Unban' : 'Ban'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: FACE VERIFY QUEUE */}
      {subTab === 'verify' && (
        <div className="space-y-2.5">
          <p className="text-[11px] text-slate-400">
            Confidential Founder Review — Tap any selfie to zoom in before approving.
          </p>
          {verifyQueue.length === 0 && (
            <p className="text-center text-xs text-slate-500 py-6 bg-[#10101e] rounded-2xl border border-slate-800">
              No face verifications in queue.
            </p>
          )}
          {verifyQueue.map((v) => (
            <div key={v.id} className="zenith-card p-3.5 rounded-2xl space-y-2.5 border border-white/5">
              <div className="flex gap-3 items-center">
                <button
                  type="button"
                  onClick={() => setZoomSelfie(v)}
                  className="relative group shrink-0"
                >
                  <img
                    src={v.selfie_url}
                    alt={v.full_name}
                    className="w-20 h-20 object-cover rounded-2xl border border-amber-500/40"
                 />
                                    <span className="absolute bottom-1 right-1 bg-black/75 p-1 rounded-lg text-amber-300">
                    <Eye className="w-3 h-3" />
                  </span>
                </button>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-extrabold text-white">{v.full_name} • Age {v.age}</p>
                  <p className="text-[10px] text-slate-400">
                    Status: <b className="uppercase text-amber-300">{v.status}</b>
                  </p>
                  <p className="text-[10px] text-slate-500">{new Date(v.created_at).toLocaleString()}</p>
                  <button
                    type="button"
                    onClick={() => setZoomSelfie(v)}
                    className="mt-1 text-[10px] text-sky-400 font-bold underline"
                  >
                    Inspect Full Selfie
                  </button>
                </div>
              </div>

              {v.status === 'pending' ? (
                <div className="flex gap-2">
                  <button
                    disabled={busy}
                    onClick={() => approveFace(v)}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 py-2 rounded-xl text-xs font-extrabold"
                  >
                    ✅ Approve + Verify
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => rejectFace(v)}
                    className="flex-1 bg-rose-700 hover:bg-rose-600 py-2 rounded-xl text-xs font-extrabold"
                  >
                    ❌ Reject
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-center font-bold text-slate-400 uppercase">Already {v.status}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: GLOBAL BROADCAST ALERT */}
      {subTab === 'broadcast' && (
        <form onSubmit={sendGlobalBroadcast} className="zenith-card rounded-2xl p-4 space-y-3 border border-amber-500/25">
          <h3 className="text-xs font-extrabold text-amber-400 flex items-center gap-1.5">
            <Megaphone className="w-4 h-4 text-fuchsia-400" /> Global Member Announcement
          </h3>
          <p className="text-[11px] text-slate-400">
            Send an official notification alert directly to all {users.length} Zenith Live members.
          </p>
          <input
            required
            placeholder="Announcement Title (e.g., Weekend 2x Game Coins Event!)"
            value={broadcastTitle}
            onChange={(e) => setBroadcastTitle(e.target.value)}
            className="w-full bg-[#06060c] border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white"
          />
          <textarea
            required
            rows={3}
            placeholder="Write your message to all members..."
            value={broadcastMsg}
            onChange={(e) => setBroadcastMsg(e.target.value)}
            className="w-full bg-[#06060c] border border-slate-700 rounded-xl p-3 text-xs text-white"
          />
          <button
            disabled={busy || users.length === 0}
            type="submit"
            className="w-full zenith-gold py-2.5 rounded-xl text-xs font-extrabold disabled:opacity-50"
          >
            📢 Send Broadcast to All {users.length} Members
          </button>
        </form>
      )}
    </div>
  );
}
