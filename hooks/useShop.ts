// hooks/useShop.ts
import { supabase } from '@/lib/supabase';
import { CreatePaymentResponse, TicketCategory } from '@/types';
import { useEffect, useState } from 'react';

export function useTicketCategories() {
  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from('ticket_categories')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (error) throw error;
      setCategories(data || []);
    } catch (err: any) {
      setError(err.message || 'Erreur chargement forfaits');
    } finally {
      setLoading(false);
    }
  };

  return { categories, loading, error, refetch: fetchCategories };
}

export function useCreatePayment() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createPayment = async (
    category_id: string,
    customer_phone?: string
  ): Promise<CreatePaymentResponse | null> => {
    setLoading(true);
    setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Non connecté');

      const response = await fetch(
        `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/create-payment`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
            'apikey': process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
          },
          body: JSON.stringify({ category_id, customer_phone }),
        }
      );

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Erreur création paiement');
      }

      return data as CreatePaymentResponse;
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la création du paiement');
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { createPayment, loading, error };
}
