import { google } from 'googleapis';

const oauth2Client = new google.auth.OAuth2(
    process.env.YOUTUBE_CLIENT_ID,
    process.env.YOUTUBE_CLIENT_SECRET,
    process.env.YOUTUBE_REDIRECT_URI
);

function getAuthClient(accessToken, refreshToken) {
    const client = new google.auth.OAuth2(
        process.env.YOUTUBE_CLIENT_ID,
        process.env.YOUTUBE_CLIENT_SECRET,
        process.env.YOUTUBE_REDIRECT_URI
    );
    client.setCredentials({
        access_token: accessToken,
        refresh_token: refreshToken
    });
    return client;
}

export default async function handler(req, res) {
    const { accessToken, refreshToken } = req.query;

    if (!accessToken) {
        return res.status(401).json({ error: 'No access token provided' });
    }

    const auth = getAuthClient(accessToken, refreshToken);
    const youtube = google.youtube({ version: 'v3', auth });
    const youtubeAnalytics = google.youtubeAnalytics({ version: 'v2', auth });

    try {
        // Get channel info
        const channelResponse = await youtube.channels.list({
            part: ['snippet', 'statistics', 'contentDetails'],
            mine: true
        });

        const channel = channelResponse.data.items?.[0];
        if (!channel) {
            return res.status(404).json({ error: 'Channel not found' });
        }

        const channelId = channel.id;

        // Get date range (last 30 days by default)
        const endDate = new Date().toISOString().split('T')[0];
        const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

        // Fetch analytics data
        const [
            viewsData,
            watchTimeData,
            subscribersData,
            trafficSourcesData,
            topVideosData,
            demographicsData,
            devicesData
        ] = await Promise.allSettled([
            // Views over time
            youtubeAnalytics.reports.query({
                ids: `channel==${channelId}`,
                startDate,
                endDate,
                metrics: 'views',
                dimensions: 'day',
                sort: 'day'
            }),
            // Watch time over time
            youtubeAnalytics.reports.query({
                ids: `channel==${channelId}`,
                startDate,
                endDate,
                metrics: 'estimatedMinutesWatched,averageViewDuration',
                dimensions: 'day',
                sort: 'day'
            }),
            // Subscribers gained/lost
            youtubeAnalytics.reports.query({
                ids: `channel==${channelId}`,
                startDate,
                endDate,
                metrics: 'subscribersGained,subscribersLost',
                dimensions: 'day',
                sort: 'day'
            }),
            // Traffic sources
            youtubeAnalytics.reports.query({
                ids: `channel==${channelId}`,
                startDate,
                endDate,
                metrics: 'views',
                dimensions: 'insightTrafficSourceType',
                sort: '-views'
            }),
            // Top videos
            youtubeAnalytics.reports.query({
                ids: `channel==${channelId}`,
                startDate,
                endDate,
                metrics: 'views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage',
                dimensions: 'video',
                sort: '-views',
                maxResults: 10
            }),
            // Demographics (age/gender)
            youtubeAnalytics.reports.query({
                ids: `channel==${channelId}`,
                startDate,
                endDate,
                metrics: 'viewerPercentage',
                dimensions: 'ageGroup,gender',
                sort: '-viewerPercentage'
            }),
            // Devices
            youtubeAnalytics.reports.query({
                ids: `channel==${channelId}`,
                startDate,
                endDate,
                metrics: 'views',
                dimensions: 'deviceType',
                sort: '-views'
            })
        ]);

        // Get video details for top videos
        let topVideosWithDetails = [];
        if (topVideosData.status === 'fulfilled' && topVideosData.value.data.rows) {
            const videoIds = topVideosData.value.data.rows.map(row => row[0]).join(',');
            const videoDetails = await youtube.videos.list({
                part: ['snippet', 'statistics'],
                id: videoIds
            });
            const videoMap = new Map(videoDetails.data.items?.map(v => [v.id, v]) || []);

            topVideosWithDetails = topVideosData.value.data.rows.map(row => ({
                videoId: row[0],
                views: row[1],
                watchTime: row[2],
                avgViewDuration: row[3],
                avgViewPercentage: row[4],
                ...videoMap.get(row[0])?.snippet,
                ...videoMap.get(row[0])?.statistics
            }));
        }

        res.json({
            channel: {
                id: channel.id,
                title: channel.snippet.title,
                description: channel.snippet.description,
                thumbnails: channel.snippet.thumbnails,
                stats: channel.statistics
            },
            period: { startDate, endDate },
            views: viewsData.status === 'fulfilled' ? viewsData.value.data.rows : [],
            watchTime: watchTimeData.status === 'fulfilled' ? watchTimeData.value.data.rows : [],
            subscribers: subscribersData.status === 'fulfilled' ? subscribersData.value.data.rows : [],
            trafficSources: trafficSourcesData.status === 'fulfilled' ? trafficSourcesData.value.data.rows : [],
            topVideos: topVideosWithDetails,
            demographics: demographicsData.status === 'fulfilled' ? demographicsData.value.data.rows : [],
            devices: devicesData.status === 'fulfilled' ? devicesData.value.data.rows : []
        });

    } catch (error) {
        console.error('Analytics error:', error);
        if (error.code === 401 || error.message?.includes('invalid_grant')) {
            return res.status(401).json({ error: 'Token expired, please re-authenticate' });
        }
        res.status(500).json({ error: 'Failed to fetch analytics' });
    }
}