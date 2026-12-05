export default async function handler(req, res) {
    const { videoUrl, threshold = 27.0, minSceneLength = 1.0, outputFormat = 'json' } = req.body

    if (!videoUrl) {
        return res.status(400).json({ error: 'videoUrl is required' })
    }

    try {
        // For local files, we can run PySceneDetect directly
        // For remote URLs, we'd need to download first
        const isLocalFile = videoUrl.startsWith('/') || videoUrl.startsWith('file://') || videoUrl.match(/^[A-Za-z]:\\/)
        
        let command
        if (isLocalFile) {
            command = buildPythonSceneDetectCommand(videoUrl, threshold, minSceneLength)
        } else {
            command = buildSceneDetectCommand(videoUrl, threshold, minSceneLength)
        }

        return res.json({
            success: true,
            message: 'Scene detection command generated.',
            command: command,
            isLocalFile: isLocalFile,
            note: isLocalFile 
                ? 'This will run the Python script directly with PySceneDetect.'
                : 'For remote URLs, download the video first, then run scene detection locally.'
        })
    } catch (error) {
        console.error('Scene detection error:', error)
        res.status(500).json({ error: error.message })
    }
}

function buildSceneDetectCommand(videoUrl, threshold, minSceneLength) {
    const args = [
        '-i', videoUrl,
        'detect-content', '--threshold=' + threshold,
        '--min-scene-len', minSceneLength.toString(),
        'list-scenes', '-n', 'scenes.csv',
        'save-images', '-n', 'scene_' + '$' + '{SCENE_NUMBER}.jpg'
    ]

    return 'scenedetect ' + args.join(' ')
}

function buildPythonSceneDetectCommand(videoPath, threshold, minSceneLength) {
    const pythonScript = 'scripts/detect_scenes.py'
    return 'python ' + pythonScript + ' ' + videoPath + ' ' + threshold + ' ' + minSceneLength
}

function parseSceneOutput(csvContent) {
    const lines = csvContent.trim().split('\n')
    const scenes = []

    for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',')
        if (cols.length >= 6) {
            scenes.push({
                sceneNumber: parseInt(cols[0]),
                startTime: cols[1],
                endTime: cols[2],
                startFrame: parseInt(cols[3]),
                endFrame: parseInt(cols[4]),
                duration: parseFloat(cols[5])
            })
        }
    }

    return scenes
}

module.exports = { buildSceneDetectCommand, buildPythonSceneDetectCommand, parseSceneOutput }