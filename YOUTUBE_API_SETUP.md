# YouTube API Credentials Setup Tutorial

This guide walks you through creating the required credentials to connect your YouTube channel to the analytics dashboard.

## Prerequisites
- Google account (preferably the one that owns/manages your YouTube channel)
- Access to Google Cloud Console

---

## Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click the project dropdown at the top (next to "Google Cloud")
3. Click **NEW PROJECT**
4. Enter a project name (e.g., `youtube-analytics-tool`)
5. Click **CREATE**
6. Wait for the project to be created, then select it from the dropdown

---

## Step 2: Enable Required APIs

1. In the left sidebar, go to **APIs & Services** → **Library**
2. Search for and enable each of these APIs:
   - **YouTube Data API v3**
   - **YouTube Analytics API v2**
   - **YouTube Reporting API** (optional, for advanced reports)

   For each API:
   - Click on the API name
   - Click **ENABLE**

---

## Step 3: Configure OAuth Consent Screen

1. Go to **APIs & Services** → **OAuth consent screen**
2. Choose **External** user type (unless you have a Google Workspace organization)
3. Click **CREATE**
4. Fill in the required fields:
   - **App name**: `YouTube Analytics Tool` (or your preferred name)
   - **User support email**: Your email
   - **Developer contact information**: Your email
5. Click **SAVE AND CONTINUE**
6. **Scopes** step: Click **ADD OR REMOVE SCOPES**
   - Search for and add:
     - `.../auth/youtube.readonly`
     - `.../auth/yt-analytics.readonly`
     - `.../auth/youtubepartner` (optional, for partner features)
   - Click **UPDATE**, then **SAVE AND CONTINUE**
7. **Test users** step: Add your Google account email as a test user
   - Click **ADD USERS**, enter your email, click **ADD**
   - Click **SAVE AND CONTINUE**
8. Review summary and click **BACK TO DASHBOARD**

---

## Step 4: Create OAuth 2.0 Credentials

1. Go to **APIs & Services** → **Credentials**
2. Click **+ CREATE CREDENTIALS** → **OAuth client ID**
3. Application type: **Web application**
4. Name: `YouTube Analytics Web Client`
5. **Authorized JavaScript origins**: Add
   - `http://localhost:3001`
6. **Authorized redirect URIs**: Add
   - `http://localhost:3001/api/auth/callback`
7. Click **CREATE**
8. **Copy the Client ID and Client Secret** - you'll need these for `.env.local`

---

## Step 5: Create `.env.local` File

In your project root (`d:\ytshort\`), create a file named `.env.local`:

```env
# YouTube API Credentials
YOUTUBE_CLIENT_ID=your_copied_client_id_here
YOUTUBE_CLIENT_SECRET=your_copied_client_secret_here
YOUTUBE_REDIRECT_URI=http://localhost:3001/api/auth/callback

# OpenRouter API Key (for AI content generation)
# Get from: https://openrouter.ai/keys
OPENROUTER_API_KEY=your_openrouter_key_here

# Next.js Auth
NEXTAUTH_SECRET=generate_a_random_string_here
NEXTAUTH_URL=http://localhost:3001
```

### Generate NEXTAUTH_SECRET
Run this in terminal to generate a secure random string:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Step 6: Restart the Dev Server

```bash
# Stop current server (Ctrl+C)
# Then restart
npm run dev
```

---

## Step 7: Test the Connection

1. Open http://localhost:3001/analytics
2. Click **"Connect YouTube Channel"**
3. You'll be redirected to Google OAuth consent screen
4. Select your Google account
5. Grant permissions (you may see "This app isn't verified" - click **Advanced** → **Go to [App Name] (unsafe)** since you're a test user)
6. You'll be redirected back to `/analytics` with your channel data loaded

---

## Troubleshooting

### "Error 400: redirect_uri_mismatch"
- Ensure `YOUTUBE_REDIRECT_URI` in `.env.local` exactly matches the Authorized redirect URI in Google Cloud Console
- Check for trailing slashes, http vs https, port numbers

### "This app isn't verified"
- Normal for test apps. Click **Advanced** → **Go to [App Name] (unsafe)**
- To remove this, submit your app for verification in OAuth consent screen (requires privacy policy, terms of service, etc.)

### "Access blocked: Authorization Error"
- Ensure your Google account is added as a **Test user** in OAuth consent screen
- Or publish the app (requires verification)

### Analytics shows no data
- Ensure your YouTube channel has some views/watch time in the selected date range
- Check that the authenticated account has access to the channel (owner or manager)

---

## Production Deployment Notes

When deploying to production (e.g., Vercel):

1. Update **Authorized JavaScript origins** in Google Cloud Console:
   - Add your production URL (e.g., `https://your-domain.vercel.app`)

2. Update **Authorized redirect URIs**:
   - Add `https://your-domain.vercel.app/api/auth/callback`

3. Update `.env.local` / environment variables:
   - `YOUTUBE_REDIRECT_URI=https://your-domain.vercel.app/api/auth/callback`
   - `NEXTAUTH_URL=https://your-domain.vercel.app`

4. In OAuth consent screen, change **Publishing status** from "Testing" to "In production" (requires verification)

---

## Security Best Practices

- **Never commit `.env.local` to git** (it's in `.gitignore` by default)
- Rotate credentials periodically
- Use separate projects for development and production
- Limit OAuth scopes to only what you need
- Monitor API usage in Google Cloud Console → APIs & Services → Quotas