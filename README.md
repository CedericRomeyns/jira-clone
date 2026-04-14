This is a [Next.js](https://nextjs.org) project with Firebase Authentication (email/password) and Firestore.

## Getting Started

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env.local`.

3. Fill `.env.local` with values from your Firebase project settings.

4. In Firebase Console, enable Email/Password provider:
   - Authentication → Sign-in method → Email/Password → Enable

### Firebase setup checklist

- Register a Web app in Firebase Console (Project settings → General → Your apps) and copy the web config.
- Set the following keys in `.env.local` (no quotes):
  - `NEXT_PUBLIC_FIREBASE_API_KEY`
  - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
  - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
  - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
  - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
  - `NEXT_PUBLIC_FIREBASE_APP_ID`
  - `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` (optional)
- Add `localhost` and your dev host to Authentication → Settings → Authorized domains.
- Restart the dev server after editing `.env.local`.

5. Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

You can now register at `/register` and login at `/login`.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Troubleshooting

- "Firebase: Error (auth/configuration-not-found)": ensure you've registered a Web app in Firebase, set the web config in `.env.local`, enabled the Email/Password provider, and added `localhost` to Authorized domains.
- Environment variables not loaded: restart the dev server after editing `.env.local`.
- Still stuck? Run the app and open the browser console. The login page prints `Firebase diagnostics` (masked) to help identify missing k
### Server-side Admin SDK (recommended for secure APIs)

You can use the Firebase Admin SDK for server API routes to avoid client-permission issues. Steps:

1. In Firebase Console → Project settings → Service accounts → Generate new private key and download the JSON.
2. Provide the credentials to your app securely (one of):

- Set `FIREBASE_SERVICE_ACCOUNT_BASE64` in `.env.local` to the base64 encoding of the JSON file. Example (PowerShell):

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes('path\to\serviceAccount.json')) | Out-File -Encoding ASCII .env
```

- Or set `FIREBASE_SERVICE_ACCOUNT_PATH` to a file path (not checked into git).
- Or place the JSON at `./serviceAccountKey.json` (do NOT commit this file).

3. Install `firebase-admin` and restart the dev server:

```bash
npm install
```

The project already includes a server initializer at `lib/firebaseAdmin.ts` and the projects API will automatically use Admin if credentials are available.

Security: never commit service account keys to source control. Use secrets in CI/CD and production hosting (Vercel/GCP) instead of embedding keys in the repo.
