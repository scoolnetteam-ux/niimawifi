// hooks/useMyTickets.ts
import { supabase } from '@/lib/supabase';
import { WifiTicket } from '@/types';
import { useCallback, useEffect, useState } from 'react';

export function useMyTickets() {
  const [tickets, setTickets] = useState<WifiTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from('wifi_tickets')
        .select(`
          *,
          ticket_categories (
            id, name, description, duration,
            price, data_limit, speed
          )
        `)
        .eq('status', 'sold')
        .order('sold_at', { ascending: false });

      if (error) throw error;
      setTickets(data || []);
    } catch (err: any) {
      setError(err.message || 'Erreur chargement tickets');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTickets();

    // Realtime : écoute les nouveaux tickets attribués
    const subscription = supabase
      .channel('my_tickets')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'wifi_tickets',
          filter: `status=eq.sold`,
        },
        () => {
          fetchTickets();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [fetchTickets]);

  return { tickets, loading, error, refetch: fetchTickets };
}
