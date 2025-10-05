"use client";
import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";

export function AuthExchangeOnLoad() {
  const [exchangeState, setExchangeState] = useState<'idle' | 'exchanging' | 'success' | 'error'>('idle');
  const [exchangeError, setExchangeError] = useState<string>('');

  useEffect(() => {
    // Vérifier si on a des paramètres PKCE dans l'URL
    const urlParams = new URLSearchParams(window.location.search);
    const hasCode = urlParams.has('code');
    const hasCodeVerifier = urlParams.has('code_verifier');

    if (!hasCode) {
      setExchangeState('idle');
      return;
    }

    setExchangeState('exchanging');

    // Vérifier que les variables d'environnement sont définies
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error('Variables d\'environnement Supabase manquantes');
      setExchangeState('error');
      setExchangeError('Configuration manquante');
      return;
    }

    const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);

    console.log('Tentative d\'échange PKCE:', {
      hasCode,
      hasCodeVerifier,
      url: window.location.href
    });

    // Échange le code présent dans l'URL contre une session
    supabase.auth.exchangeCodeForSession(urlParams.get('code') || '')
      .then(({ data, error }) => {
        if (error) {
          console.error('Erreur échange code:', error);
          setExchangeState('error');
          setExchangeError(error.message);
        } else {
          console.log('Session échangée avec succès:', data);
          setExchangeState('success');

          // Nettoyer l'URL après succès
          const cleanUrl = window.location.pathname;
          window.history.replaceState({}, '', cleanUrl);
        }
      })
      .catch((e) => {
        console.error('Erreur échange code (catch):', e);
        setExchangeState('error');
        setExchangeError(String(e));
      });
  }, []);

  // Afficher un indicateur visuel si échange en cours
  if (exchangeState === 'exchanging') {
    return (
      <div className="fixed top-4 right-4 bg-blue-100 border border-blue-300 rounded-lg p-3 shadow-lg z-50">
        <p className="text-sm text-blue-800">Échange PKCE en cours...</p>
      </div>
    );
  }

  if (exchangeState === 'error') {
    return (
      <div className="fixed top-4 right-4 bg-red-100 border border-red-300 rounded-lg p-3 shadow-lg z-50">
        <p className="text-sm text-red-800">Erreur PKCE: {exchangeError}</p>
      </div>
    );
  }

  return null;
}
