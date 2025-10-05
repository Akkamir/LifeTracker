import { cookies } from 'next/headers';
import { createServerClient as createSb } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';

// Fonction pour les Server Components uniquement
export async function createServerClient() {
  const cookieStore = await cookies();

  // Configuration plus robuste pour App Router
  return createSb(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value;
      },
      set(name: string, value: string, options: any) {
        try {
          cookieStore.set({ name, value, ...options });
        } catch (error) {
          // Ignore les erreurs de set en lecture seule
          console.warn('Failed to set cookie:', name, error);
        }
      },
      remove(name: string, options: any) {
        try {
          cookieStore.set({ name, value: '', ...options });
        } catch (error) {
          // Ignore les erreurs de remove en lecture seule
          console.warn('Failed to remove cookie:', name, error);
        }
      },
    },
  });
}

// Fonction pour les composants clients (utilise les variables d'environnement directement)
export function createClientSideClient() {
  if (typeof window === 'undefined') {
    // En SSR, on ne peut pas accéder aux variables d'environnement côté client
    throw new Error('createClientSideClient should only be called on the client side');
  }
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}


