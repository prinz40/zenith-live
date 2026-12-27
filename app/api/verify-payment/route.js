import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        { ok: false, error: 'Supabase environment variables not configured' },
        { status: 500 }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseKey);

    const { reference, userId, gateway, coinsToAdd, activateVip, amountFiat, txHash } =
      await req.json();

    if (!userId || (!reference && !txHash)) {
      return NextResponse.json(
        { ok: false, error: 'Missing payment details' },
        { status: 400 }
      );
    }

    const finalRef = reference || `CRYPTO_${txHash}`;

    // Verify Paystack transaction strictly on the server
    if (gateway === 'paystack') {
      if (!process.env.PAYSTACK_SECRET_KEY) {
        return NextResponse.json(
          { ok: false, error: 'Paystack server key not configured' },
          { status: 500 }
        );
      }

      const verifyRes = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        {
          headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
        }
      );
      const verifyData = await verifyRes.json();

      if (!verifyData.status || verifyData.data?.status !== 'success') {
        return NextResponse.json(
          { ok: false, error: 'Paystack payment not verified' },
          { status: 400 }
        );
      }
    }

    // Fetch current profile
    const { data: profile, error: profileErr } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (profileErr || !profile) {
      return NextResponse.json(
        { ok: false, error: 'User profile not found' },
        { status: 404 }
      );
    }

    // Prevent duplicate reference reuse
    const { data: existing } = await supabaseAdmin
      .from('transactions')
      .select('id')
      .eq('payment_ref', finalRef)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { ok: false, error: 'Payment reference already credited' },
        { status: 409 }
      );
    }

    // Only credit immediately for verified Paystack payments; hold Crypto until admin review
    if (gateway !== 'crypto') {
      const updates = {};
      if (coinsToAdd > 0) updates.coins = (profile.coins || 0) + Number(coinsToAdd);
      if (activateVip) updates.is_vip = true;

      if (Object.keys(updates).length > 0) {
        const { error: updateErr } = await supabaseAdmin
          .from('profiles')
          .update(updates)
          .eq('id', userId);
        if (updateErr) throw updateErr;
      }
    }

    const { error: txErr } = await supabaseAdmin.from('transactions').insert({
      user_id: userId,
      type: activateVip ? 'vip_upgrade' : 'coin_topup',
      amount_coins: Number(coinsToAdd) || 0,
      amount_fiat: amountFiat || 'Paid',
      payment_ref: finalRef,
      status: gateway === 'crypto' ? 'pending_review' : 'completed',
      note: activateVip
        ? `Royal VIP (${gateway.toUpperCase()})`
        : `+${coinsToAdd} Coins (${gateway.toUpperCase()})`,
    });

    if (txErr) throw txErr;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
