# Quick Start: Deploy to Netlify

## ⚠️ Critical: You MUST migrate from SQLite to PostgreSQL

SQLite won't work on Netlify. Follow these steps:

## Quick Steps

### 1. Get a PostgreSQL Database (5 minutes)

**Recommended: Supabase (Free)**
1. Sign up at [supabase.com](https://supabase.com)
2. Create new project → Wait for setup
3. Go to **Settings** → **Database**
4. Copy the **Connection string** (URI format)

### 2. Update Your Prisma Schema

Change `prisma/schema.prisma`:
```prisma
datasource db {
  provider = "postgresql"  // Change this line
  url      = env("DATABASE_URL")
}
```

Then run:
```bash
yarn prisma migrate dev --name migrate_to_postgresql
```

### 3. Push Your Code to GitHub

```bash
git add .
git commit -m "Prepare for Netlify deployment"
git push origin main
```

### 4. Deploy on Netlify

1. Go to [app.netlify.com](https://app.netlify.com)
2. Click **"Add new site"** → **"Import an existing project"**
3. Connect GitHub and select your repo
4. Netlify will auto-detect Next.js ✅
5. Click **"Deploy site"**

### 5. Add Environment Variables

After first deploy, go to **Site settings** → **Environment variables**:

```
DATABASE_URL=your-postgresql-connection-string-from-supabase
AUTH_SECRET=run: openssl rand -base64 32
NEXTAUTH_URL=https://your-site-name.netlify.app
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
```

### 6. Update Google OAuth Settings

1. Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
2. Edit your OAuth 2.0 Client
3. Add to **Authorized redirect URIs**:
   ```
   https://your-site-name.netlify.app/api/auth/callback/google
   ```

### 7. Run Database Migrations

After setting DATABASE_URL, trigger a new deploy or run:

```bash
DATABASE_URL="your-postgres-url" yarn prisma migrate deploy
```

### 8. Redeploy

Go back to Netlify and click **"Trigger deploy"** → **"Deploy site"**

## ✅ You're Done!

Your app should now be live at `https://your-site-name.netlify.app`

## Troubleshooting

**Build fails?**
- Check environment variables are set correctly
- Verify PostgreSQL connection string format
- Check Netlify build logs

**Can't sign in?**
- Verify `NEXTAUTH_URL` matches your Netlify domain exactly
- Check Google OAuth redirect URI includes Netlify domain
- Ensure `AUTH_SECRET` is set

**Database errors?**
- Make sure migrations ran: `prisma migrate deploy`
- Verify PostgreSQL connection string
- Some providers need SSL: add `?sslmode=require` to connection string

## Need More Help?

See `DEPLOYMENT.md` for detailed instructions.

