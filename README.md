This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Configuration

Copy `.env.example` to `.env.local` and set:

- `NEXT_PUBLIC_API_URL` — base URL of the FastAPI backend (default `http://127.0.0.1:8000`).
- `NEXT_PUBLIC_DESMOS_API_KEY` — optional Desmos key (falls back to a demo key).

The backend must be running for auth and chat to work (`uv run uvicorn main:app --reload` in `../server`).

## Authentication

Auth is handled against the backend's fastapi-users endpoints. The token layer
lives in `app/lib/auth/`:

- `AuthProvider` (wraps the app in `app/layout.tsx`) holds the current user and an
  `authFetch` that attaches the access token and transparently refreshes on 401.
- Tokens are kept in `localStorage` (short-lived access + 7-day refresh).
- `useRequireAuth()` guards client pages (used by `/chat` and `/account`).

Pages:

| Route | Purpose |
| --- | --- |
| `/login` | Email + password sign-in, plus any configured OAuth providers. |
| `/register` | Create an account (auto signs in). |
| `/forgot-password`, `/reset-password` | Password reset flow. |
| `/account` | Manage email / password, sign out. |
| `/auth/callback` | Receives OAuth tokens from the backend redirect. |
| `/chat` | The tutor workspace — requires sign-in. |

OAuth (Google/GitHub) buttons appear only when the backend reports the provider
as configured (`GET /auth/providers`). The backend redirects back to
`/auth/callback` with tokens in the URL fragment after a successful OAuth login.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
