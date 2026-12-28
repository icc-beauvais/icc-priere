# Chaîne de prière · ICC Beauvais

Application web installable (PWA) pour réserver un créneau de prière d'1h (le dernier de 30 min),
du **lundi au dimanche soir, de 22h à 5h30**. Un créneau réservé n'est plus disponible pour les autres.
Des **rappels obligatoires** sont envoyés en notification **1h, 30 min et 5 min** avant le créneau.

- Site en ligne : **https://icc-beauvais.github.io/icc-priere/**
- Espace responsable : bouton « Espace responsable » à droite du titre (protégé par un code)

---

## Comment ça marche (vue d'ensemble)

```
 Téléphone (site / app installée)          Supabase (base + serveur)                 Google / Apple
 ─────────────────────────────────         ─────────────────────────────             ───────────────
 index.html + app.js  ── réserver ───────▶ fonction book_slot  ──▶ table bookings
                      ◀─ créneaux pris ─── fonction get_slots        table push_subs
 sw.js (service worker)                    pg_cron, chaque minute
        ▲                                      └─▶ Edge Function send-reminders ──▶ service push ──┐
        └────────────────────── notification « ton créneau commence dans 30 min » ◀─────────────────┘
```

- **Pas de framework, pas de build** : HTML/CSS/JS pur. On modifie un fichier, on publie, c'est en ligne.
- **Pas de comptes utilisateurs** : un téléphone reçoit un « jeton » secret à la réservation (stocké dans
  `localStorage`), qui sert à afficher « Mes créneaux » et à libérer son créneau.
- **Sécurité** : les tables sont fermées (RLS sans politique). Le site ne peut appeler que les fonctions
  listées dans `supabase/schema.sql`. La clé Supabase présente dans `app.js` est une clé **publique**, c'est normal.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `public/index.html` | Page principale : titre, verset, mode d'emploi, grille des créneaux, fenêtre de réservation, écran d'ouverture |
| `public/schedule.js` | **Horaires** : horaire normal (22h–5h30) et périodes spéciales (ex. midi du 7 au 18 décembre) |
| `public/app.js` | Logique de la page : calcul des soirs (heure de Paris), réservation, « Mes créneaux », notifications |
| `public/style.css` | Thème (couleurs, typo Anton/Inter, carrés colorés) |
| `public/admin.html` · `admin.js` · `admin.css` | Espace responsable : liste par soir, recherche, export CSV, impression, suppression |
| `public/sw.js` | Service worker : affiche les notifications reçues |
| `public/manifest.webmanifest` | Nom de l'app, icônes, couleurs (installation sur téléphone) |
| `public/img/` | Logo ICC et icônes (192, 512, 1024 px) |
| `supabase/functions/send-reminders/index.ts` | Serveur des rappels : trouve les créneaux qui approchent et envoie les notifications |
| `supabase/schema.sql` | Structure complète de la base (tables, fonctions, droits, tâches planifiées) — sans secrets |

### Réglages faciles à changer
- **Horaires / périodes spéciales** : `public/schedule.js` (horaire normal + `SPECIAL_PERIODS`) **et** la fonction
  SQL `slot_start` (`supabase/schema.sql`, à exécuter dans le SQL Editor). Les deux doivent rester identiques.
- **Jours** : tous les jours. Pour en exclure, filtrer dans `buildNights` (`app.js`), `upcomingNights` (`admin.js`) et `book_slot` (SQL).
- **Nombre de créneaux** : 8 maximum (contrainte `bookings_slot_check` dans la base).
- **Jours ouverts** : `OPEN_PERIOD` dans `schedule.js` (dates de début et de fin ; `null` = pas de limite).
- **Nombre de jours affichés** : `NIGHTS_SHOWN` dans `app.js`/`admin.js` (10 jours glissants, sans date de fin ; 21 maximum, limite de `book_slot`).
- **Moments des rappels** (60/30/5 min) : `STEPS` dans `send-reminders/index.ts`.
- **Textes, verset, couleurs** : `index.html` et `style.css`.

## Travailler sur le projet

### Tester en local
```bash
npx serve public
```
puis ouvrir http://localhost:3000 (la page utilise la vraie base Supabase : attention aux réservations de test).

### Publier une modification (GitHub Pages)
La branche `gh-pages` contient le dossier `public/`. Après une modification :
```bash
git add -A && git commit -m "Ce que j'ai changé" && git push && git subtree push --prefix public origin gh-pages
```
Le site est à jour 1 à 2 minutes plus tard.

⚠️ **Cache des téléphones** : quand tu modifies `style.css`, `app.js`, `admin.css` ou `admin.js`, augmente le
numéro `?v=9` → `?v=10` (y compris l'import de `schedule.js` dans `app.js` et `admin.js`) dans `index.html` / `admin.html`, sinon certains téléphones garderont l'ancienne version.

### Modifier la base ou les rappels
- Base : tableau de bord Supabase → projet **icc-priere** → *SQL Editor*. Garder `supabase/schema.sql` à jour.
- Rappels : redéployer `supabase/functions/send-reminders` (Supabase CLI : `supabase functions deploy send-reminders`,
  ou *Edge Functions* dans le tableau de bord).

## Accès nécessaires
| Pour… | Accès |
|---|---|
| Modifier le site | Collaborateur du dépôt GitHub `icc-beauvais/icc-priere` |
| Modifier la base / les rappels | Membre de l'organisation Supabase qui contient le projet `icc-priere` |
| Voir les réservations | Code de l'Espace responsable (donné en privé, jamais dans le code) |

## Secrets (jamais dans le code ni sur GitHub)
- Clé VAPID privée et code responsable : stockés dans la table `app_config` de Supabase (code chiffré).
- Changer le code responsable (*SQL Editor*, code en MAJUSCULES) :
  ```sql
  update app_config set value = extensions.crypt('NOUVEAU-CODE', extensions.gen_salt('bf', 10))
  where key = 'admin_code_hash';
  ```

## Rappels sur téléphone (pour les membres)
- **Android** : ouvrir dans Chrome → ⋮ → « Installer et créer un raccourci » → ouvrir l'app → « Autoriser ».
- **iPhone (iOS 16.4+)** : ouvrir dans Safari → Partager → « Sur l'écran d'accueil » → ouvrir l'app → « Autoriser ».
  Apple n'envoie les notifications qu'aux apps ajoutées à l'écran d'accueil.

## Bon à savoir
- Supabase (offre gratuite) met en pause un projet inactif 7 jours. Si le site affiche « Connexion impossible » :
  tableau de bord Supabase → projet → *Restore project* (données conservées).
- Une tâche nocturne efface l'historique technique des envois (> 7 jours). Les réservations ne sont jamais effacées.
