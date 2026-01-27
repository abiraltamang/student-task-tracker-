# Deployment Guide for Netlify

This guide will help you deploy the Student Assignment Tracker to Netlify.

## ⚠️ Important: Database Migration Required

**SQLite will NOT work on Netlify** because it's a file-based database and Netlify uses serverless functions. You need to migrate to PostgreSQL.

## Step 1: Set Up PostgreSQL Database

You have several options:

### Option A: Supabase (Recommended - Free tier available)

1. Go to [supabase.com](https://supabase.com)
2. Create a new project
3. Go to Settings → Database
4. Copy the connection string (it will look like: `postgresql://user:password@host:port/database`)

### Option B: Railway (Free tier available)

1. Go to [railway.app](https://railway.app)
2. Create a new project
3. Add a PostgreSQL database
4. Copy the connection string

### Option C: Neon (Free tier available)

1. Go to [neon.tech](https://neon.tech)
2. Create a new project
3. Copy the connection string

### Option D: Render (Free tier available)

1. Go to [render.com](https://render.com)
2. Create a new PostgreSQL database
3. Copy the connection string

## Step 2: Update Prisma Schema for PostgreSQL

Update your `prisma/schema.prisma` file:

```prisma
datasource db {
  provider = "postgresql"  // Change from "sqlite" to "postgresql"
  url      = env("DATABASE_URL")
}
```

Then run:

```bash
yarn prisma migrate dev --name migrate_to_postgresql
```

## Step 3: Push Database Schema to Production

After setting up your PostgreSQL database, run:

```bash
yarn prisma migrate deploy
```

Or if you're using a connection string directly:

```bash
DATABASE_URL="your-postgres-connection-string" yarn prisma migrate deploy
```

## Step 4: Deploy to Netlify

### Method 1: Deploy via Netlify Dashboard

1. **Push your code to GitHub/GitLab/Bitbucket**

   ```bash
   git add .
   git commit -m "Prepare for Netlify deployment"
   git push origin main
   ```

2. **Go to [Netlify](https://app.netlify.com)**
   - Click "Add new site" → "Import an existing project"
   - Connect your Git provider
   - Select your repository
   - Netlify will auto-detect Next.js settings

3. **Configure Build Settings:**
   - Build command: `yarn build` (or `npm run build`)
   - Publish directory: `.next` (Netlify plugin handles this automatically)

4. **Set Environment Variables:**
   Go to Site settings → Environment variables and add:

   ```
   DATABASE_URL=your-postgresql-connection-string
   AUTH_SECRET=your-secret-key-here
   NEXTAUTH_URL=https://your-site-name.netlify.app
   GOOGLE_CLIENT_ID=your-google-client-id
   GOOGLE_CLIENT_SECRET=your-google-client-secret
   ```

5. **Update Google OAuth Redirect URI:**
   - Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
   - Edit your OAuth 2.0 credentials
   - Add authorized redirect URI: `https://your-site-name.netlify.app/api/auth/callback/google`

6. **Deploy!**
   - Click "Deploy site"
   - Wait for build to complete

### Method 2: Deploy via Netlify CLI

1. **Install Netlify CLI:**

   ```bash
   npm install -g netlify-cli
   ```

2. **Login to Netlify:**

   ```bash
   netlify login
   ```

3. **Initialize and deploy:**
   ```bash
   netlify init
   netlify deploy --prod
   ```

## Step 5: Run Database Migrations on Netlify

After deployment, you need to run migrations. You can do this via:

1. **Netlify Functions** - Create a migration function
2. **Netlify Build Plugin** - Add migration to build process
3. **Manual CLI** - Run migrations locally pointing to production DB

### Option: Add Migration to Build Process

Create `netlify/plugins/prisma-migrate.js`:

```javascript
module.exports = {
  onBuild: async ({ utils }) => {
    try {
      await utils.run.command("npx prisma migrate deploy");
    } catch (error) {
      utils.build.failBuild("Database migration failed", { error });
    }
  },
};
```

Then update `netlify.toml`:

```toml
[[plugins]]
  package = "@netlify/plugin-nextjs"

[[plugins]]
  package = "./netlify/plugins/prisma-migrate"
```

## Troubleshooting

### Build Fails with Prisma Errors

- Make sure `DATABASE_URL` is set correctly
- Ensure PostgreSQL database is accessible from Netlify's IPs
- Check that `postinstall` script runs: `prisma generate`

### Authentication Not Working

- Verify `NEXTAUTH_URL` matches your Netlify domain exactly
- Check that Google OAuth redirect URI includes your Netlify domain
- Ensure `AUTH_SECRET` is set

### Database Connection Issues

- Verify your PostgreSQL connection string format
- Check if your database provider requires IP whitelisting
- Some providers (like Supabase) require SSL: add `?sslmode=require` to connection string

## Environment Variables Checklist

Make sure these are set in Netlify:

- ✅ `DATABASE_URL` - PostgreSQL connection string
- ✅ `AUTH_SECRET` - Random secret (generate with `openssl rand -base64 32`)
- ✅ `NEXTAUTH_URL` - Your Netlify app URL
- ✅ `GOOGLE_CLIENT_ID` - From Google Cloud Console
- ✅ `GOOGLE_CLIENT_SECRET` - From Google Cloud Console

## Post-Deployment

1. Test authentication flow
2. Create a test task to verify database connection
3. Check Netlify function logs if issues occur
4. Monitor database usage (especially on free tiers)

## Need Help?

- [Netlify Next.js Docs](https://docs.netlify.com/integrations/frameworks/next-js/)
- [Prisma Deployment Guide](https://www.prisma.io/docs/guides/deployment)
- [NextAuth.js Deployment](https://next-auth.js.org/deployment)
