"use client";
import { useState, useEffect } from "react";
import { createClient } from "../../lib/supabase/client";

export default function LoginPage() {
  const [supabase, setSupabase] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    try {
      const client = createClient();
      setSupabase(client);
    } catch (error) {
      console.error('Failed to create Supabase client:', error);
    }
  }, []);

  async function signIn() {
    if (!supabase) {
      alert('Client Supabase non disponible');
      return;
    }

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/dashboard`,
        },
      });

      if (!error) {
        setSent(true);
        // Rediriger immédiatement vers dashboard pour l'échange PKCE global
        setTimeout(() => {
          window.location.href = '/dashboard';
        }, 1000);
      } else {
        alert(error.message);
      }
    } catch (err) {
      console.error('Erreur signIn:', err);
      alert('Erreur lors de la connexion');
    }
  }

  if (!supabase) {
    return (
      <div className="max-w-sm mx-auto p-6">
        <h1 className="text-xl font-semibold mb-3">Chargement...</h1>
        <p>Initialisation du client Supabase...</p>
      </div>
    );
  }

  return (
    <div className="max-w-sm mx-auto p-6">
      <h1 className="text-xl font-semibold mb-3">Connexion</h1>

      <div className="mb-4 p-3 bg-yellow-100 border border-yellow-300 rounded">
        <p className="text-sm text-yellow-800 mb-2">🔧 Mode Développement - Test rapide</p>
        <button
          className="bg-green-500 text-white px-3 py-1 rounded text-sm mr-2"
          onClick={() => {
            // Simulation de connexion directe en dev
            window.location.href = `/dashboard?dev_login=true`;
          }}
        >
          Connexion directe (dev)
        </button>
        <p className="text-xs text-yellow-700 mt-1">Contourne l'auth PKCE pour les tests</p>
      </div>

      <input
        className="border p-2 w-full mb-3"
        placeholder="email@exemple.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <button className="border px-4 py-2 rounded" onClick={signIn}>
        Recevoir un lien magique
      </button>
      {sent && <p className="mt-3">Vérifie ta boîte mail.</p>}
    </div>
  );
}


