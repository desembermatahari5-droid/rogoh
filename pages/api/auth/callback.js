import { google } from 'googleapis';

const oauth2Client = new google.auth.OAuth2(
    process.env.YOUTUBE_CLIENT_ID,
    process.env.YOUTUBE_CLIENT_SECRET,
    process.env.YOUTUBE_REDIRECT_URI
);

export default async function handler(req, res) {
    const { code } = req.query;

    if (!code) {
        return res.status(400).send('Authorization code not provided');
    }

    try {
        const { tokens } = await oauth2Client.getToken(code);
        oauth2Client.setCredentials(tokens);

        // Store tokens in session/cookie (simplified - use proper session in production)
        // Note: access_token is NOT HttpOnly so frontend can read it via document.cookie
        // refresh_token remains HttpOnly for security
        res.setHeader('Set-Cookie', [
            `youtube_access_token=${tokens.access_token}; Path=/; Max-Age=3600; SameSite=Lax`,
            `youtube_refresh_token=${tokens.refresh_token || ''}; HttpOnly; Path=/; Max-Age=2592000; SameSite=Lax`
        ]);

        res.redirect('/analytics');
    } catch (error) {
        console.error('OAuth callback error:', error);
        res.status(500).send('Authentication failed');
    }
}