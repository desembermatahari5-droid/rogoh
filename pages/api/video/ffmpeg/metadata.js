export default async function handler(req, res) {
    const { url, format = "json" } = req.query

    if (!url) {
        return res.status(400).json({ error: "url parameter is required" })
    }

    try {
        const ffprobeCommand = buildFFprobeCommand(url, format)

        return res.json({
            success: true,
            message: "FFprobe command generated. In production, this would execute the command on the video file.",
            command: ffprobeCommand,
            note: "This API returns the command. Actual execution requires FFmpeg/ffprobe binary and access to the video file."
        })
    } catch (error) {
        console.error("FFprobe error:", error)
        res.status(500).json({ error: error.message })
    }
}

function buildFFprobeCommand(url, format) {
    const args = [
        "-v", "quiet",
        "-print_format", format,
        "-show_format",
        "-show_streams",
        "-show_chapters",
        "-show_programs",
        "-show_private_data",
        "-count_frames",
        "-count_packets",
        url
    ]

    return "ffprobe " + args.join(" ")
}

function parseFFprobeOutput(jsonOutput) {
    const data = typeof jsonOutput === "string" ? JSON.parse(jsonOutput) : jsonOutput

    const result = {
        format: null,
        video: [],
        audio: [],
        subtitle: [],
        data: [],
        chapters: [],
        duration: 0,
        bitrate: 0,
        size: 0
    }

    if (data.format) {
        result.format = {
            filename: data.format.filename,
            formatName: data.format.format_name,
            formatLongName: data.format.format_long_name,
            duration: parseFloat(data.format.duration) || 0,
            size: parseInt(data.format.size) || 0,
            bitrate: parseInt(data.format.bit_rate) || 0,
            tags: data.format.tags || {}
        }
        result.duration = result.format.duration
        result.bitrate = result.format.bitrate
        result.size = result.format.size
    }

    if (data.streams) {
        for (const stream of data.streams) {
            const streamInfo = {
                index: stream.index,
                codecName: stream.codec_name,
                codecLongName: stream.codec_long_name,
                codecType: stream.codec_type,
                profile: stream.profile,
                width: stream.width,
                height: stream.height,
                codedWidth: stream.coded_width,
                codedHeight: stream.coded_height,
                hasBFrames: stream.has_b_frames,
                sampleAspectRatio: stream.sample_aspect_ratio,
                displayAspectRatio: stream.display_aspect_ratio,
                pixelFormat: stream.pix_fmt,
                level: stream.level,
                colorRange: stream.color_range,
                colorSpace: stream.color_space,
                colorTransfer: stream.color_transfer,
                colorPrimaries: stream.color_primaries,
                chromaLocation: stream.chroma_location,
                fieldOrder: stream.field_order,
                refs: stream.refs,
                rFrameRate: stream.r_frame_rate,
                avgFrameRate: stream.avg_frame_rate,
                timeBase: stream.time_base,
                startPts: stream.start_pts,
                startTime: stream.start_time,
                duration: parseFloat(stream.duration) || 0,
                bitRate: parseInt(stream.bit_rate) || 0,
                maxBitRate: parseInt(stream.max_bit_rate) || 0,
                bitsPerRawSample: stream.bits_per_raw_sample,
                nbFrames: parseInt(stream.nb_frames) || 0,
                nbReadFrames: stream.nb_read_frames,
                nbReadPackets: stream.nb_read_packets,
                tags: stream.tags || {},
                disposition: stream.disposition || {}
            }

            switch (stream.codec_type) {
                case "video":
                    result.video.push(streamInfo)
                    break
                case "audio":
                    result.audio.push(streamInfo)
                    break
                case "subtitle":
                    result.subtitle.push(streamInfo)
                    break
                default:
                    result.data.push(streamInfo)
            }
        }
    }

    if (data.chapters) {
        result.chapters = data.chapters.map(ch => ({
            id: ch.id,
            timeBase: ch.time_base,
            start: parseFloat(ch.start) || 0,
            startTime: parseFloat(ch.start_time) || 0,
            end: parseFloat(ch.end) || 0,
            endTime: parseFloat(ch.end_time) || 0,
            tags: ch.tags || {}
        }))
    }

    return result
}

module.exports = { buildFFprobeCommand, parseFFprobeOutput }
