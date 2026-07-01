// supabase/functions/create-payment/index.ts
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // ── 1. Auth utilisateur ──────────────────────────────────
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, error: 'Non autorisé' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Récupère l'utilisateur connecté
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(
        JSON.stringify({ success: false, error: 'Utilisateur introuvable' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // ── 2. Récupère les données de la requête ────────────────
    const { category_id, customer_phone } = await req.json();

    if (!category_id) {
      return new Response(
        JSON.stringify({ success: false, error: 'category_id manquant' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // ── 3. Vérifie la catégorie ──────────────────────────────
    const { data: category, error: catError } = await supabaseAdmin
      .from('ticket_categories')
      .select('*')
      .eq('id', category_id)
      .eq('is_active', true)
      .single();

    if (catError || !category) {
      return new Response(
        JSON.stringify({ success: false, error: 'Catégorie introuvable' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // ── 4. Vérifie stock disponible ──────────────────────────
    const { count } = await supabaseAdmin
      .from('wifi_tickets')
      .select('*', { count: 'exact', head: true })
      .eq('category_id', category_id)
      .eq('status', 'available');

    if (!count || count === 0) {
      return new Response(
        JSON.stringify({ success: false, error: 'Stock épuisé pour ce forfait. Réessaie plus tard.' }),
        { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // ── 5. Génère une référence unique ───────────────────────
    const reference = `NIIMATA-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    // ── 6. Crée la commande dans Supabase ────────────────────
    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .insert({
        user_id: user.id,
        category_id: category.id,
        amount: category.price,
        currency: 'XOF',
        payment_status: 'pending',
        payment_provider: 'ipay_money',
        payment_reference: reference,
        expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      })
      .select()
      .single();

    if (orderError || !order) {
      console.error('Erreur création commande:', orderError);
      return new Response(
        JSON.stringify({ success: false, error: 'Erreur création commande' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // ── 7. Appel API iPay Money ──────────────────────────────
    const ipayApiKey    = Deno.env.get('IPAY_MONEY_API_KEY')!;
    const ipayApiSecret = Deno.env.get('IPAY_MONEY_API_SECRET')!;
    const ipayBaseUrl   = Deno.env.get('IPAY_MONEY_BASE_URL') || 'https://api.ipaymoney.com';
    const webhookUrl    = `${Deno.env.get('SUPABASE_URL')}/functions/v1/ipay-webhook`;
    const appReturnUrl  = 'niima1:///(tabs)/shop';

    const ipayPayload = {
      amount: category.price,
      currency: 'XOF',
      description: `Ticket WiFi NIIMA'TA - ${category.name}`,
      reference: reference,
      customer_email: user.email,
      customer_phone: customer_phone || '',
      callback_url: webhookUrl,
      return_url: appReturnUrl,
      cancel_url: appReturnUrl,
    };

    const ipayResponse = await fetch(`${ipayBaseUrl}/v1/payments/initialize`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ipayApiKey}`,
        'X-Api-Secret': ipayApiSecret,
      },
      body: JSON.stringify(ipayPayload),
    });

    const ipayData = await ipayResponse.json();

    if (!ipayResponse.ok || !ipayData.payment_url) {
      // Annule la commande si iPay échoue
      await supabaseAdmin
        .from('orders')
        .update({ payment_status: 'failed' })
        .eq('id', order.id);

      console.error('Erreur iPay Money:', ipayData);
      return new Response(
        JSON.stringify({ success: false, error: 'Erreur initialisation paiement iPay Money' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // ── 8. Met à jour la commande avec l'URL de paiement ────
    await supabaseAdmin
      .from('orders')
      .update({
        payment_url: ipayData.payment_url,
        ipay_transaction_id: ipayData.transaction_id || null,
      })
      .eq('id', order.id);

    // ── 9. Retourne la réponse à l'app ───────────────────────
    return new Response(
      JSON.stringify({
        success: true,
        order_id: order.id,
        payment_url: ipayData.payment_url,
        payment_reference: reference,
        amount: category.price,
        expires_at: order.expires_at,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Erreur inattendue:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Erreur serveur interne' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
