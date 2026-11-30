# Photobooth

React + TypeScript photobooth with Google authentication, three-shot capture,
frame/sticker editing, PNG export, and an Express/Firebase saved-strip gallery.

## Pages

- `/login`: Google sign-in
- `/camera`: capture three photos with countdowns
- `/decorate`: edit the current strip, download it, or save it to your account
- `/gallery`: read saved strips, rename, download, and delete them

A refresh on `/decorate` returns to the camera because unsaved photos live in
React state. Saved strips persist in Firebase. Leaving the editor resets unsaved
decorations. Sign-out clears the in-memory capture and stops the camera.

## Architecture

Browser → authenticated HTTP request → Express → Firestore + Cloud Storage.

`src/api.ts` attaches a Firebase ID token to each request. `functions/app.js`
verifies it using Firebase Admin and scopes operations to the verified UID.
`functions/firebase.js` stores metadata in
`users/{uid}/photostrips/{id}` and PNG files in
`users/{uid}/photostrips/{id}.png`. Firestore contains the title, owner ID, storage
path, and creation/update times; it does not contain base64 images.

| HTTP method | Endpoint | Behavior |
| --- | --- | --- |
| GET | `/api/photostrips` | List the current user's saved strips |
| POST | `/api/photostrips` | Save `{title, image}`; image is a PNG data URL |
| PUT | `/api/photostrips/:id` | Rename with `{title}` |
| DELETE | `/api/photostrips/:id` | Delete the image and metadata |
| GET | `/api/photostrips/:id/image` | Read an image after checking ownership |
| GET | `/api/health` | Public server liveness check, not a Firebase readiness check |

All photo routes require `Authorization: Bearer <Firebase ID token>`.
Titles must be 1–100 characters. PNG uploads are limited to 8 MB. Missing or
invalid credentials return 401; another user's strip returns 404. Private image
requests use authenticated fetch and temporary browser object URLs rather than
public download-token links. Firestore browser access is denied by default;
the server is responsible for authorization because the Admin SDK bypasses rules.

`src/savePhotos.ts` is the earlier original-photo upload helper; the UI now saves
finished decorated strips through Express instead. Original-photo downloads
remain available in the editor.

## Install

Use Node 22 (the deployed Functions runtime) or a compatible newer Node release.

```sh
npm install
npm --prefix functions install
```

## Local demo without a billing account

Install Java 21 or newer and the Firebase CLI (the commands below use `npx`).
Start these three commands in separate terminals in this repository:

```sh
# Terminal 1: local Firebase Auth, Firestore, and Storage
npm run emulators
```

```sh
# Terminal 2: Express connected ONLY to the demo emulators
npm run dev:api:emulator
```

```sh
# Terminal 3: React connected to the demo Auth emulator
npm run dev:emulator
```

Open the Vite URL. The Auth emulator uses a simulated Google sign-in popup;
create a test identity there. It does not authenticate a real Google account.
The emulator UI is at http://127.0.0.1:4000. Data in this demo is local and
normally disappears when emulators stop. All demo services use the
`demo-photobooth` project, separate from the live Firebase project.

## Local development against the real Firebase project

1. In Firebase Console, enable Google under Authentication and authorize localhost.
2. Create a default Firestore database in production mode.
3. Create the Cloud Storage bucket; the configured name is
   `my-photobooth-1a2c7.firebasestorage.app`. Cloud Storage requires Blaze billing.
4. Configure server Application Default Credentials (for example with
   `gcloud auth application-default login`, using an account permitted to access
   this Firebase project). Alternatively point `GOOGLE_APPLICATION_CREDENTIALS`
   at a service-account JSON file stored OUTSIDE this repository. Never put Admin
   credentials in React code or `VITE_` environment variables.
5. Start the Express server and Vite in separate terminals:

```sh
npm run dev:api
npm run dev
```

Vite proxies `/api` to `127.0.0.1:3001`. `npm run dev` alone can show the camera
and editor but cannot load/save gallery records without the API.

## Deploy

Firebase Hosting alone cannot execute Express. This repository deploys Express as
an HTTP Cloud Function named `api`, and Hosting forwards `/api/**` to it.
Cloud Functions and Cloud Storage deployment require Blaze billing. Enable
Firestore and Storage before deploying. The cloud function uses its runtime
service account; no private key is bundled into the website.

```sh
npm run build
npx firebase-tools deploy --only functions,firestore,storage,hosting
```

Deploy all four targets when publishing this backend for the first time. The
Hosting configuration has the API rewrite before the React page fallback.
Do not publish only Hosting before the API exists. Ensure the hosted domain is
listed in Authentication's authorized domains.

## Checks

```sh
npm run build
npm run lint
npm test
```

API tests exercise all HTTP methods, validation, invalid/missing tokens, and
cross-user access. They use an in-memory test repository, not production data.
Run the real Firebase SDK integration test against disposable emulators with:

```sh
npx firebase-tools emulators:exec --only auth,firestore,storage --project demo-photobooth 'node --test functions/test/firebase.integration.js'
```

The integration test creates two emulator users, verifies tokens through the
Admin SDK, stores/retrieves an actual PNG in the Storage emulator, checks
Firestore writes and renames, rejects cross-user access, and verifies deletion.

## Demo checklist

1. Sign in and visit `/camera`.
2. Take three shots and choose a frame and stickers on `/decorate`.
3. Download a PNG locally; add a title and save the decorated strip to the account.
4. Open `/gallery`, reload, and confirm the saved strip remains.
5. Rename the strip (PUT) and download it (authenticated GET).
6. Sign out and sign in as another user; the first user's strip must not appear.
7. Sign back in as the owner and delete the strip (DELETE).
8. Verify its Firestore document and Storage file are gone.

## Milestone submission

`repository-link.txt` contains the GitHub URL to submit on CMSX. Commit and push
your completed changes before submitting. No CMSX submission or TA demo is
performed by this code.
