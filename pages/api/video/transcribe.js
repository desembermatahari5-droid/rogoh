export default async function handler(req, res) {
    const { videoUrl, model = 'base', language = null, outputFormat = 'json' } = req.body

    if (!videoUrl) {
        return res.status(400).json({ error: 'videoUrl is required' })
    }

    try {
        const isLocalFile = videoUrl.startsWith('/') || videoUrl.startsWith('file://') || videoUrl.match(/^[A-Za-z]:\\\\/)
        
        const command = buildTranscribeCommand(videoUrl, model, language, isLocalFile)

        return res.json({
            success: true,
            message: 'Faster-Whisper transcription command generated.',
            command: command,
            isLocalFile: isLocalFile,
            note: isLocalFile 
                ? 'Command can be executed directly with Python/Faster-Whisper.'
                : 'For remote URLs, download the video first, then process locally.',
            outputFormats: ['json', 'srt', 'vtt', 'txt'],
            models: ['tiny', 'base', 'small', 'medium', 'large-v3']
        })
    } catch (error) {
        console.error('Transcription error:', error)
        res.status(500).json({ error: error.message })
    }
}

function buildTranscribeCommand(videoUrl, model, language, isLocalFile) {
    const script = isLocalFile ? 'scripts/transcribe.py' : 'transcribe.py'
    let cmd = 'python ' + script + ' ' + videoUrl + ' --model ' + model
    if (language) {
        cmd += ' --language ' + language
    }
    cmd += ' --format all'
    return cmd
}

module.exports = { buildTranscribeCommand }
