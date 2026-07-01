// supabase/functions/ipay-webhook/index.ts
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createHmac } from 'https://deno.land/std@0.168.0/node/crypto.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

serve(async (req) => {
  // Le webhook n'a pas besoin de CORS (appel serveur → serveur)
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const supabaseAdmin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  let payload: any;

  try {
    payload = await req.json();
  } catch {
    return new Response('Invalid JSON', { status: 400 });
  }

  // ── 1. Log du webhook brut ───────────────────────────────────
  await supabaseAdmin.from('webhook_logs').insert({
    provider: 'ipay_money',
    event_type: payload?.event || 'unknown',
    payload: payload,
    processed: false,
  });

  try {
    // ── 2. Vérifie la signature iPay Money ─────────────────────
    const ipaySecret   = Deno.env.get('IPAY_MONEY_WEBHOOK_SECRET')!;
    const signature    = req.headers.get('X-iPay-Signature') || payload?.signature || '';
    const reference    = payload?.reference || '';
    const amount       = payload?.amount?.toString() || '';
    const status       = payload?.status || '';

    // Calcul HMAC-SHA256 : reference + amount + status + secret
    const expectedSig = createHmac('sha256', ipaySecret)
      .update(`${reference}${amount}${status}`)
      .digest('hex');

    if (signature !== expectedSig) {
      console.error('Signature iPay invalide:', { signature, expectedSig });
      // Log l'erreur mais retourne 200 pour éviter les retries
      await supabaseAdmin.from('webhook_logs').update({
        processed: false,
        error: 'Signature invalide',
      }).eq('payload->>reference', reference);

      return new Response(
        JSON.stringify({ success: false, error: 'Signature invalide' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // ── 3. Vérifie que le paiement est confirmé ────────────────
    if (payload.event !== 'payment.success' || payload.status !== 'paid') {
      // Paiement non réussi (annulé, échoué, etc.)
      if (reference) {
        await supabaseAdmin
          .from('orders')
          .update({ payment_status: payload.status === 'failed' ? 'failed' : 'expired' })
          .eq('payment_reference', reference)
          .eq('payment_status', 'pending');
      }

      return new Response(
        JSON.stringify({ success: true, message: 'Événement ignoré' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // ── 4. Retrouve la commande ────────────────────────────────
    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('payment_reference', reference)
      .single();

    if (orderError || !order) {
      console.error('Commande introuvable:', reference);
      return new Response(
        JSON.stringify({ success: false, error: 'Commande introuvable' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Évite le double traitement
    if (order.payment_status === 'paid') {
      return new Response(
        JSON.stringify({ success: true, message: 'Déjà traité' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // ── 5. Vérifie le montant ──────────────────────────────────
    if (Number(payload.amount) !== Number(order.amount)) {
      console.error('Montant incorrect:', { reçu: payload.amount, attendu: order.amount });
      await supabaseAdmin
        .from('orders')
        .update({ payment_status: 'failed' })
        .eq('id', order.id);

      return new Response(
        JSON.stringify({ success: false, error: 'Montant incorrect' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // ── 6. Marque la commande comme payée ──────────────────────
    await supabaseAdmin
      .from('orders')
      .update({
        payment_status: 'paid',
        ipay_transaction_id: payload.transaction_id || null,
        paid_at: payload.paid_at || new Date().toISOString(),
      })
      .eq('id', order.id);

    // ── 7. Attribution TRANSACTIONNELLE du ticket ──────────────
    const { data: assignResult, error: assignError } = await supabaseAdmin
      .rpc('assign_ticket_to_order', { p_order_id: order.id });

    if (assignError || !assignResult?.success) {
      console.error('Erreur attribution ticket:', assignError || assignResult?.error);

      // Notifie pour traitement manuel
      await supabaseAdmin.from('webhook_logs').insert({
        provider: 'ipay_money',
        event_type: 'ticket_assignment_failed',
        payload: {
          order_id: order.id,
          error: assignError?.message || assignResult?.error,
          reference: reference,
        },
        processed: false,
        error: 'Attribution ticket échouée',
      });

      return new Response(
        JSON.stringify({ success: false, error: 'Attribution ticket échouée' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // ── 8. Marque le log webhook comme traité ──────────────────
    await supabaseAdmin
      .from('webhook_logs')
      .update({ processed: true })
      .eq('payload->>reference', reference);

    console.log(`✅ Ticket ${assignResult.ticket_code} attribué à commande ${order.id}`);

    return new Response(
      JSON.stringify({
        success: true,
        ticket_code: assignResult.ticket_code,
        order_id: order.id,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Erreur webhook:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Erreur serveur interne' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
