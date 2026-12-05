export default async function handler(req, res) {
    const { videoUrl, lang = 'en', interval = 1.0 } = req.body

    if (!videoUrl) {
        return res.status(400).json({ error: 'videoUrl is required' })
    }

    try {
        const isLocalFile = videoUrl.startsWith('/') || videoUrl.startsWith('file://') || videoUrl.match(/^[A-Za-z]:\\\\/)
        
        const command = buildOcrCommand(videoUrl, lang, interval, isLocalFile)

        return res.json({
            success: true,
            message: 'PaddleOCR command generated.',
            command: command,
            isLocalFile: isLocalFile,
            note: isLocalFile 
                ? 'Command can be executed directly with Python/PaddleOCR.'
                : 'For remote URLs, download the video first, then process locally.',
            supportedLanguages: ['en', 'ch', 'korean', 'japan', 'chinese_cht', 'ta', 'te', 'ka', 'latin', 'arabic', 'cyrillic', 'devanagari']
        })
    } catch (error) {
        console.error('OCR error:', error)
        res.status(500).json({ error: error.message })
    }
}

function buildOcrCommand(videoUrl, lang, interval, isLocalFile) {
    const script = isLocalFile ? 'scripts/ocr.py' : 'ocr.py'
    let cmd = 'python ' + script + ' ' + videoUrl + ' --lang ' + lang + ' --interval ' + interval
    return cmd
}

module.exports = { buildOcrCommand }
