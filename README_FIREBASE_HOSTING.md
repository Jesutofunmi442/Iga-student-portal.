# IGA Student Portal — Firebase Hosting Deployment Guide

This package contains the complete Indomitable Genius Academy (IGA) Student Portal wired to the existing Firebase project (`ultimate-cortex-d01dl`) and named Firestore database (`ai-studio-remixremixremixi-4d4a2194-f9e5-42ef-bb92-5d9dccdd3e0f`).

## Prerequisites

- Node.js 20+ and npm
- Firebase CLI (`npm install -g firebase-tools`)
- Access to Firebase project `ultimate-cortex-d01dl` (`firebase login`)

## 1. Install Dependencies & Build

```bash
npm install
npm run build
```

This outputs the production bundle into `dist/`.

## 2. Deploy to Firebase Hosting

> **Important:** If your existing Staff/Admin Portal is already deployed to the default Firebase Hosting site (`ultimate-cortex-d01dl.web.app`), create a dedicated Hosting site for the Student Portal first so you do not overwrite the Staff/Admin Portal:
>
> ```bash
> firebase hosting:sites:create iga-student-portal --project ultimate-cortex-d01dl
> firebase target:apply hosting student-portal iga-student-portal --project ultimate-cortex-d01dl
> ```
>
> Then add `"target": "student-portal"` inside `"hosting"` in `firebase.json` before deploying.

To deploy to the configured Firebase project (`ultimate-cortex-d01dl`):

```bash
firebase deploy --only hosting
```

## 3. Firestore Rules & Anonymous Auth Checklist

- Ensure **Anonymous** sign-in is enabled in Firebase Console → Authentication → Sign-in method.
- Ensure the updated `firestore.rules` in this project (which guards `'email' in request.auth.token` and `'email_verified' in request.auth.token` for anonymous student tokens) are deployed to database `ai-studio-remixremixremixi-4d4a2194-f9e5-42ef-bb92-5d9dccdd3e0f`:

```bash
firebase deploy --only firestore:rules
```
