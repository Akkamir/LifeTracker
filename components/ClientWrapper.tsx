"use client";
import dynamic from 'next/dynamic';

// Dynamic import with SSR disabled for browser-only components
const AuthExchangeOnLoad = dynamic(() => import('./AuthExchangeOnLoad').then(m => m.AuthExchangeOnLoad), {
  ssr: false,
  loading: () => null, // No loading state needed
});

export default function ClientWrapper() {
  return <AuthExchangeOnLoad />;
}
