# Photobooth

React + TypeScript photobooth with Google authentication, three-shot capture,
frame/sticker editing, local PNG downloads, and an Express/Firestore design gallery.

## What is saved

Photos stay in the browser's memory. **Download Photostrip** saves the finished
PNG to your computer. **Save design to my account** saves only the title, frame
choice, and sticker positions in Firestore. The gallery previews designs with
photo placeholders, and supports renaming and deleting saved designs.

Cloud Storage is no longer used. No images or base64 data are stored in Firestore.
The code does not delete any existing cloud files or old photostrip records;
new design records use a separate `users/{uid}/designs` collection.

## Pages

- `/login`: Google sign-in
- `/camera`: capture three photos with countdowns
- `/decorate`: frame/sticker editor and local PNG download
- `/gallery`: view, rename, and delete saved designs

Refreshing `/decorate` returns to the camera because unsaved photos live in
React state. Leaving the editor resets unsaved decorations. Sign-out clears
in-memory photos and stops the camera.

## Backend

React → authenticated HTTP request → Express → Firestore.

`src/api.ts` adds a Firebase ID token. `functions/app.js` verifies it and validates
request data. `functions/firebase.js` reads and writes only the authenticated
user's `users/{uid}/designs/{id}` documents. Each contains `title`, `ownerId`,
`frameColor`, `stickers`, `createdAt`, and `updatedAt`.

Existing endpoint names are retained, but they now operate on design records:

| HTTP method | Endpoint | Behavior |
| --- | --- | --- |
| GET | `/api/photostrips` | List the current user's designs |
| POST | `/api/photostrips` | Save `{title, frameColor, stickers}` |
| PUT | `/api/photostrips/:id` | Rename with `{title}` |
| DELETE | `/api/photostrips/:id` | Delete the design record |
| GET | `/api/health` | Public server liveness check |

Photo/image retrieval has been removed. Unknown extra input fields are not
persisted. Titles must be 1–100 characters; frames and emojis are restricted to
the editor's supported choices; sticker positions must be 0–100 with at most 100
stickers. Invalid/missing tokens return 401; other users' IDs return 404.
Firestore browser access is denied by rules; Express does the authorization.

## Install

```sh
npm install
npm --prefix functions install
```

Use Node 22 or a compatible newer Node version. Local emulators require Java 21+.

## Local demo without billing

Run these commands in three separate terminals in this project:

```sh
# Terminal 1: local Auth and Firestore (no Storage emulator)
npm run emulators
```

```sh
# Terminal 2: Express using local Firebase
npm run dev:api:emulator
```

```sh
# Terminal 3: React using local sign-in
npm run dev:emulator
```

Open Vite's Local URL. The Auth emulator offers simulated Google sign-in;
it does not authenticate a real Google account. The emulator UI is at
http://127.0.0.1:4000. Demo data is local and normally disappears when emulators
stop. The `demo-photobooth` project is separate from the live project.
Restart existing servers after changing modes or updating server code.

## Use real Firebase without Cloud Storage

1. Enable Google sign-in in Firebase Authentication and authorize localhost.
2. Create a default Firestore database in production mode. Firestore has a free
   quota on Spark; no Cloud Storage bucket is needed.
3. Configure Application Default Credentials for the local Express server, for
   example `gcloud auth application-default login`, using an account authorized
   for this Firebase project. Alternatively set `GOOGLE_APPLICATION_CREDENTIALS`
   to a service-account JSON file kept OUTSIDE the repository. Never include
   Admin credentials in React code or a `VITE_` variable.
4. Run `npm run dev:api` and `npm run dev` in two separate terminals.

Vite forwards `/api` to `127.0.0.1:3001`. The frontend alone cannot save, list,
rename, or delete designs without the Express server.

## Hosting and costs

Removing Cloud Storage removes the blob-storage requirement. **The optional
Firebase Cloud Functions deployment still requires Blaze billing.** It is not
needed to run Express locally. For an online site without Blaze, Express must be
hosted elsewhere and the frontend/API deployment configured for that host.
Firebase Hosting alone cannot execute Express. This repository retains the
optional Cloud Functions deployment configuration; it does not enable billing.

If you choose that optional paid-plan deployment route:

```sh
npm run build
npx firebase-tools deploy --only functions,firestore,hosting
```

Do not include Storage in the deployment command. Check the hosted domain is
allowed in Authentication. Firebase Hosting forwards `/api/**` to the `api`
function, then serves the React app for other paths.

## Checks

```sh
npm run build
npm run lint
npm test
npx firebase-tools emulators:exec --only auth,firestore --project demo-photobooth 'node --test functions/test/firebase.integration.js'
```

Tests check design creation, listing, renaming, deletion, input validation,
verified sign-in tokens and cross-user isolation. Integration tests use real
Firebase SDKs connected to disposable Auth/Firestore emulators, never live data.

## Demo and submission

Sign in, capture three shots, decorate and download a PNG, save a design, reload
the gallery, rename it, and delete it. Sign in as another user to check isolation.
The design gallery intentionally does not retain photos. Confirm with your TA
whether local emulators or a live Firebase database are required for the demo.

`repository-link.txt` contains the GitHub URL for CMSX. Commit and push the latest
changes before submitting. No submission is performed automatically.
