export default async function handler(req, res) {
    const { url, format = 'best', extractAudio = false, audioFormat = 'mp3', subtitles = false, metadataOnly = false } = req.body

    if (!url) {
        return res.status(400).json({ error: 'url is required' })
    }

    try {
        const command = buildIngestCommand(url, format, extractAudio, audioFormat, subtitles, metadataOnly)

        return res.json({
            success: true,
            message: 'yt-dlp ingestion command generated.',
            command: command,
            note: 'Command can be executed directly with Python/yt-dlp.',
            supportedSites: ['YouTube', 'Twitter/X', 'TikTok', 'Instagram', 'Facebook', 'Twitch', 'Vimeo', 'Dailymotion', 'Bilibili', 'and 1000+ more'],
            formats: ['best', 'worst', '720p', '1080p', '4k', 'audio-only'],
            audioFormats: ['mp3', 'm4a', 'wav', 'flac', 'opus']
        })
    } catch (error) {
        console.error('Ingestion error:', error)
        res.status(500).json({ error: error.message })
    }
}

function buildIngestCommand(url, format, extractAudio, audioFormat, subtitles, metadataOnly) {
    let cmd = 'python scripts/ingest.py ' + url + ' --format ' + format
    if (extractAudio) {
        cmd += ' --extract-audio --audio-format ' + audioFormat
    }
    if (subtitles) {
        cmd += ' --subtitles'
    }
    if (metadataOnly) {
        cmd += ' --metadata'
    }
    return cmd
}

module.exports = { buildIngestCommand }
