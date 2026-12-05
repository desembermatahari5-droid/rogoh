export default async function handler(req, res) {
    const { videoUrl, operations = [], outputFormat = 'json' } = req.body

    if (!videoUrl) {
        return res.status(400).json({ error: 'videoUrl is required' })
    }

    if (!operations.length) {
        return res.status(400).json({ error: 'At least one operation is required' })
    }

    try {
        const isLocalFile = videoUrl.startsWith('/') || videoUrl.startsWith('file://') || videoUrl.match(/^[A-Za-z]:\\\\/)
        
        const commands = operations.map(op => buildOpenCVCommand(videoUrl, op, isLocalFile))

        return res.json({
            success: true,
            message: 'OpenCV visual processing commands generated.',
            commands: commands,
            isLocalFile: isLocalFile,
            note: isLocalFile 
                ? 'Commands can be executed directly with Python/OpenCV.'
                : 'For remote URLs, download the video first, then process locally.'
        })
    } catch (error) {
        console.error('Visual processing error:', error)
        res.status(500).json({ error: error.message })
    }
}

function buildOpenCVCommand(videoUrl, operation, isLocalFile) {
    const { type, params = {} } = operation
    
    switch (type) {
        case 'extract_frames':
            return buildExtractFramesCommand(videoUrl, params, isLocalFile)
        case 'detect_objects':
            return buildDetectObjectsCommand(videoUrl, params, isLocalFile)
        case 'detect_faces':
            return buildDetectFacesCommand(videoUrl, params, isLocalFile)
        case 'motion_detection':
            return buildMotionDetectionCommand(videoUrl, params, isLocalFile)
        case 'color_analysis':
            return buildColorAnalysisCommand(videoUrl, params, isLocalFile)
        case 'blur_detection':
            return buildBlurDetectionCommand(videoUrl, params, isLocalFile)
        case 'scene_classification':
            return buildSceneClassificationCommand(videoUrl, params, isLocalFile)
        case 'text_detection':
            return buildTextDetectionCommand(videoUrl, params, isLocalFile)
        case 'optical_flow':
            return buildOpticalFlowCommand(videoUrl, params, isLocalFile)
        case 'background_subtraction':
            return buildBackgroundSubtractionCommand(videoUrl, params, isLocalFile)
        default:
            throw new Error('Unknown operation: ' + type)
    }
}

function buildExtractFramesCommand(videoUrl, params, isLocalFile) {
    const { interval = 1, maxFrames = 100, outputDir = 'frames', format = 'jpg' } = params
    const script = isLocalFile ? 'scripts/visual/extract_frames.py' : 'extract_frames.py'
    return 'python ' + script + ' ' + videoUrl + ' --interval ' + interval + ' --max-frames ' + maxFrames + ' --output-dir ' + outputDir + ' --format ' + format
}

function buildDetectObjectsCommand(videoUrl, params, isLocalFile) {
    const { model = 'yolov8n', confidence = 0.5, classes = [], outputDir = 'detections' } = params
    const script = isLocalFile ? 'scripts/visual/detect_objects.py' : 'detect_objects.py'
    return 'python ' + script + ' ' + videoUrl + ' --model ' + model + ' --confidence ' + confidence + ' --output-dir ' + outputDir + (classes.length ? ' --classes ' + classes.join(',') : '')
}

function buildDetectFacesCommand(videoUrl, params, isLocalFile) {
    const { model = 'haar', confidence = 0.5, outputDir = 'faces' } = params
    const script = isLocalFile ? 'scripts/visual/detect_faces.py' : 'detect_faces.py'
    return 'python ' + script + ' ' + videoUrl + ' --model ' + model + ' --confidence ' + confidence + ' --output-dir ' + outputDir
}

function buildMotionDetectionCommand(videoUrl, params, isLocalFile) {
    const { threshold = 25, minArea = 500, outputDir = 'motion' } = params
    const script = isLocalFile ? 'scripts/visual/motion_detection.py' : 'motion_detection.py'
    return 'python ' + script + ' ' + videoUrl + ' --threshold ' + threshold + ' --min-area ' + minArea + ' --output-dir ' + outputDir
}

function buildColorAnalysisCommand(videoUrl, params, isLocalFile) {
    const { interval = 30, outputDir = 'color_analysis' } = params
    const script = isLocalFile ? 'scripts/visual/color_analysis.py' : 'color_analysis.py'
    return 'python ' + script + ' ' + videoUrl + ' --interval ' + interval + ' --output-dir ' + outputDir
}

function buildBlurDetectionCommand(videoUrl, params, isLocalFile) {
    const { threshold = 100, interval = 1, outputDir = 'blur_detection' } = params
    const script = isLocalFile ? 'scripts/visual/blur_detection.py' : 'blur_detection.py'
    return 'python ' + script + ' ' + videoUrl + ' --threshold ' + threshold + ' --interval ' + interval + ' --output-dir ' + outputDir
}

function buildSceneClassificationCommand(videoUrl, params, isLocalFile) {
    const { interval = 30, outputDir = 'scene_classification' } = params
    const script = isLocalFile ? 'scripts/visual/scene_classification.py' : 'scene_classification.py'
    return 'python ' + script + ' ' + videoUrl + ' --interval ' + interval + ' --output-dir ' + outputDir
}

function buildTextDetectionCommand(videoUrl, params, isLocalFile) {
    const { model = 'east', confidence = 0.5, interval = 30, outputDir = 'text_detection' } = params
    const script = isLocalFile ? 'scripts/visual/text_detection.py' : 'text_detection.py'
    return 'python ' + script + ' ' + videoUrl + ' --model ' + model + ' --confidence ' + confidence + ' --interval ' + interval + ' --output-dir ' + outputDir
}

function buildOpticalFlowCommand(videoUrl, params, isLocalFile) {
    const { method = 'farneback', interval = 1, outputDir = 'optical_flow' } = params
    const script = isLocalFile ? 'scripts/visual/optical_flow.py' : 'optical_flow.py'
    return 'python ' + script + ' ' + videoUrl + ' --method ' + method + ' --interval ' + interval + ' --output-dir ' + outputDir
}

function buildBackgroundSubtractionCommand(videoUrl, params, isLocalFile) {
    const { method = 'mog2', outputDir = 'background_subtraction' } = params
    const script = isLocalFile ? 'scripts/visual/background_subtraction.py' : 'background_subtraction.py'
    return 'python ' + script + ' ' + videoUrl + ' --method ' + method + ' --output-dir ' + outputDir
}

module.exports = { buildOpenCVCommand }
