"use client";
import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import Link from "next/link";

export default function AuthCallback() {
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [msg, setMsg] = useState<string>("");
  const [debug, setDebug] = useState<any>({});

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const codeVerifier = urlParams.get('code_verifier');

    setDebug({
      hasCode: !!code,
      hasCodeVerifier: !!codeVerifier,
      url: window.location.href,
      params: Object.fromEntries(urlParams.entries())
    });

    if (!code) {
      setState("error");
      setMsg("Code d'autorisation manquant dans l'URL");
      return;
    }

    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    // Échange le code contre une session
    supabase.auth.exchangeCodeForSession(code)
      .then(({ data, error }) => {
        if (error) {
          setState("error");
          setMsg(error.message);
          console.error('Erreur échange:', error);
        } else {
          setState("ok");
          setDebug((prev: any) => ({ ...prev, session: !!data.session, user: !!data.user }));
          console.log('Session échangée:', data);
        }
      })
      .catch((e) => {
        setState("error");
        setMsg(String(e));
        console.error('Erreur échange:', e);
      });
  }, []);

  return (
    <div className="max-w-lg mx-auto p-6">
      <h1 className="text-xl font-semibold mb-3">Connexion…</h1>

      <div className="mb-4 p-3 bg-gray-100 rounded">
        <h3 className="font-medium mb-2">Debug Info:</h3>
        <pre className="text-xs overflow-x-auto">{JSON.stringify(debug, null, 2)}</pre>
      </div>

      {state === "loading" && <p className="text-blue-600">Initialisation de la session…</p>}
      {state === "ok" && (
        <div className="text-green-600">
          <p>Session créée ✅</p>
          <p className="mt-2">
            <Link href="/dashboard" className="underline hover:no-underline">
              Continuer vers le dashboard →
            </Link>
          </p>
        </div>
      )}
      {state === "error" && (
        <div className="text-red-600">
          <p className="font-medium">Erreur d'échange de code</p>
          <p className="mt-2 text-sm">{msg}</p>
          <p className="mt-3 text-sm">
            <Link href="/login" className="underline hover:no-underline">
              ← Retour à la connexion
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
