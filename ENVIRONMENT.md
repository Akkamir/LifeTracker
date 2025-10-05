# Variables d’environnement

Créez un fichier `.env.local` à la racine du projet avec les clés suivantes:

- NEXT_PUBLIC_SUPABASE_URL=
- NEXT_PUBLIC_SUPABASE_ANON_KEY=
- NEXT_SUPABASE_SERVICE_ROLE_KEY=  (server-only)
- NOTION_API_KEY=             (server-only)
- NOTION_DATABASE_ID=         (optionnel si stocké par utilisateur)

Notes:
- `NEXT_PUBLIC_*` est accessible au navigateur; ne mettez jamais votre service role ici.
- `SUPABASE_SERVICE_ROLE_KEY` et les secrets Notion sont utilisés par les Edge Functions et certains appels côté serveur.
- Si vous gérez `NOTION_DATABASE_ID` par utilisateur, insérez-le dans `public.profiles`.

## Étapes de configuration

1) Notion
- Créez une intégration (Internal), récupérez `NOTION_API_KEY`.
- Partagez votre base avec l’intégration.
- Récupérez l’ID de base et renseignez `NOTION_DATABASE_ID` (ou stockez par utilisateur).

2) Supabase
- Créez le projet, récupérez `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SERVICE_ROLE_KEY`.
- Exécutez la migration SQL: `supabase/migrations/0001_init.sql`.
- Activez un provider d’auth.

3) Edge Functions
- Déployez `notion_sync` et `compute_cycle_metrics`.
- Ajoutez les secrets nécessaires (URL, Service Role, Notion) dans l’environnement des fonctions.
- Planifiez le cron: `*/15 * * * *` pour `notion_sync`.

4) Next.js / Vercel
- Ajoutez toutes les variables ci-dessus dans Vercel (Project Settings → Environment Variables).
- Déployez; vérifiez l’accès via RLS.
