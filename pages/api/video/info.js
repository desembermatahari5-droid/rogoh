export default async function handler(req, res) {
    const { url } = req.query

    if (!url) {
        return res.status(400).json({ error: 'URL parameter required' })
    }

    try {
        // Extract video ID
        const videoIdMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([^&\n?#]+)/)
        const videoId = videoIdMatch ? videoIdMatch[1] : null

        if (!videoId) {
            return res.status(400).json({ error: 'Invalid YouTube URL' })
        }

        // Try to fetch via oEmbed
        const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`
        const oembedResponse = await fetch(oembedUrl)

        if (oembedResponse.ok) {
            const data = await oembedResponse.json()
            return res.json({
                videoId,
                title: data.title,
                channel: data.author_name,
                thumbnail: data.thumbnail_url,
                url: `https://www.youtube.com/watch?v=${videoId}`
            })
        }

        // Fallback: return basic info
        return res.json({
            videoId,
            title: 'Video title unavailable (private or restricted)',
            channel: 'Unknown',
            thumbnail: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
            url: `https://www.youtube.com/watch?v=${videoId}`
        })
    } catch (error) {
        console.error('Video info error:', error)
        res.status(500).json({ error: 'Failed to fetch video info' })
    }
}