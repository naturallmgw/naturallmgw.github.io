# NLM Learn (hub)

The main site at https://naturallmgw.github.io/ : sign up, log in, and see progress
across the five course sites, which live on the same address under their own paths.

- `public/` pages (`_head`, `_header`, `_footer` are shared pieces), `src/` scripts.
- `npm run build` writes `dist/`. GitHub Actions deploys it on every push to main.
- `/sync.js` is loaded by every course site. It shows the small sign-in badge,
  remembers the last lesson opened, and (only for signed-in browsers) loads
  Firebase and keeps each site's "Mark done" list in the learner's account.
- Each course site publishes `catalog.json` (its tracks and modules); the hub reads it.

## Firebase

`src/config.js` holds the public web config of the Firebase project.
Accounts: Authentication with Email/Password. Progress: Firestore, one document per
learner at `users/{uid}` with `progress` (the five lists), `last`, `name`, `email`.
Security rules (Firestore > Rules):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

`naturallmgw.github.io` must be in Authentication > Settings > Authorized domains.
