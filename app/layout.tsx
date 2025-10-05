import './globals.css';
import React from 'react';
import ClientWrapper from '../components/ClientWrapper';

export const metadata = {
  title: 'LifeTrack Dashboard',
  description: 'Self-awareness engine built on Notion + Supabase',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-screen bg-gray-50 text-gray-900">
        <ClientWrapper />
        {children}
      </body>
    </html>
  );
}


