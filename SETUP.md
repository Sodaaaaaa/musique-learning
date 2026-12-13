# Mise en ligne : GitHub Pages + connexion GitHub (Supabase)

L'app marche sans rien de tout ça (mode hors ligne, tout reste dans le navigateur).
Ces étapes ajoutent : un site en ligne, la connexion avec ton compte GitHub, la synchro
de ta progression entre ordinateurs et un espace privé pour tes partitions MusicXML.

Dans ce guide, remplace `TON-PSEUDO` par ton pseudo GitHub et `musique-learning` par le nom du dépôt si tu en choisis un autre.
L'adresse du site sera : `https://TON-PSEUDO.github.io/musique-learning/`

## 1. Dépôt GitHub (5 min)

1. Sur github.com : **New repository** → nom `musique-learning`, **Public**, sans README ni .gitignore.
   (Pages est gratuit pour un dépôt public. Le code est public, **tes partitions non** : elles ne sont jamais dans le dépôt.)
2. Dans ce dossier :
   ```powershell
   git remote add origin https://github.com/TON-PSEUDO/musique-learning.git
   git push -u origin main
   ```
3. Dépôt → **Settings → Pages** → Source : **GitHub Actions**.
   Le workflow `.github/workflows/deploy.yml` publie le site à chaque push (onglet **Actions** pour suivre).

## 2. Projet Supabase (10 min, gratuit)

1. Sur supabase.com : **New project** (région Europe, mot de passe de base au choix, tu n'en auras pas besoin ici).
2. **SQL Editor → New query** : colle le contenu de `supabase/schema.sql` → **Run**.
   Ça crée la table de progression et le bucket privé `scores`, avec des règles qui n'autorisent
   chaque utilisateur qu'à voir ses propres données.
3. **Project Settings → API** : note la **Project URL** et la clé **anon public**.

## 3. Connexion

### Par e-mail (marche tout de suite)

Rien à faire de plus : le fournisseur **Email** est actif par défaut dans Supabase.
Dans l'app, Réglages → « Recevoir un lien de connexion ».

Le lien marche dans n'importe quel navigateur, sans réglage supplémentaire.

Facultatif : pour recevoir aussi un **code à saisir** (connexion sur un autre appareil que celui où tu lis tes e-mails),
remplace les modèles **Magic Link** et **Confirm signup** (Authentication → Emails → Templates) par `supabase/email-template.html`.
Supabase n'autorise la modification des modèles qu'avec un serveur d'envoi personnalisé (SMTP : Gmail avec mot de passe d'application, Resend…).
Le service d'e-mail intégré de Supabase est limité (quelques e-mails par heure, et seulement vers les adresses des membres du projet) : largement suffisant pour un usage perso.

### Avec GitHub (facultatif, 5 min)

⚠️ Impossible tant que ton compte GitHub est « flagged » : GitHub refuse alors toute autorisation d'application tierce.

1. Sur GitHub : **Settings → Developer settings → OAuth Apps → New OAuth App**
   - Application name : `Partition piano`
   - Homepage URL : `https://TON-PSEUDO.github.io/musique-learning/`
   - Authorization callback URL : celle affichée par Supabase dans
     **Authentication → Sign In / Providers → GitHub** (de la forme `https://xxxx.supabase.co/auth/v1/callback`).
2. Copie le **Client ID**, génère un **Client secret**.
3. Dans Supabase, **Authentication → Sign In / Providers → GitHub** : active, colle Client ID et secret, enregistre.
4. **Authentication → URL Configuration** :
   - Site URL : `https://TON-PSEUDO.github.io/musique-learning/`
   - Redirect URLs : ajoute `https://TON-PSEUDO.github.io/musique-learning/` et `http://localhost:5173/`
   (cette étape sert aussi pour la connexion par e-mail : fais-la même sans GitHub)

## 4. Brancher l'app

- **En local** : copie `.env.example` en `.env.local` et remplis les deux valeurs, puis relance `npm run dev`.
  (`.env.local` est ignoré par git.)
- **En ligne** : dépôt → **Settings → Secrets and variables → Actions → Variables** → ajoute
  `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`, puis relance le workflow (**Actions → Déploiement GitHub Pages → Run workflow**).

La clé `anon` est faite pour être visible dans le navigateur : la protection vient des règles RLS du schéma.
Ne mets **jamais** la clé `service_role` ni le Client secret GitHub dans l'app ou le dépôt.

## Comment marche la synchro

- À la connexion (et quand tu reviens sur l'onglet), l'app récupère ta progression en ligne et la **fusionne**
  avec celle du navigateur : meilleures étoiles, toutes les sessions, XP la plus haute… rien n'est perdu.
- Chaque modification est ensuite envoyée au bout de quelques secondes.
- Les partitions importées sont copiées dans `scores/<ton-id>/` (privé) et téléchargées à la demande sur un autre ordinateur.
