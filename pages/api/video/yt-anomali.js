import { loadAllSkills, getRelevantSkills, formatSkillsForPrompt } from '../../../lib/skill-loader.js'

const NINE_ROUTER_BASE_URL = process.env.NINE_ROUTER_BASE_URL || 'http://localhost:20128/v1'
const NINE_ROUTER_API_KEY = process.env.NINE_ROUTER_API_KEY

async function callNineRouter(prompt, model = 'openrouter/nvidia/nemotron-3-ultra-550b-a55b:free') {
    const response = await fetch(NINE_ROUTER_BASE_URL + '/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + NINE_ROUTER_API_KEY
        },
        body: JSON.stringify({
            model,
            messages: [
                { role: 'system', content: prompt.system },
                { role: 'user', content: prompt.user }
            ],
            temperature: 0.7,
            max_tokens: 4000,
            stream: false
        })
    })

    if (!response.ok) {
        const errorText = await response.text()
        let errorMsg = 'Nine Router API error'
        try {
            const error = JSON.parse(errorText)
            errorMsg = error.error?.message || errorMsg
        } catch {
            errorMsg = errorText
        }
        throw new Error(errorMsg)
    }

    const text = await response.text()

    if (text.includes('data: ')) {
        const lines = text.split('\n')
        let fullContent = ''
        for (const line of lines) {
            if (line.startsWith('data: ')) {
                const dataStr = line.substring(6).trim()
                if (dataStr === '[DONE]') continue
                try {
                    const data = JSON.parse(dataStr)
                    const content = data.choices?.[0]?.delta?.content || data.choices?.[0]?.message?.content
                    if (content) fullContent += content
                } catch {
                    // Ignore parse errors
                }
            }
        }
        return fullContent
    }

    try {
        const data = JSON.parse(text)
        return data.choices[0].message.content
    } catch {
        return text
    }
}

// Step 1: Identify channel niche from recent video titles
async function detectChannelNiche(videoTitles, channelName) {
    if (!videoTitles || !Array.isArray(videoTitles) || videoTitles.length === 0) {
        return null
    }

    const NICHE_DETECTION_PROMPT = `Anda adalah **Channel Niche Detector** untuk YouTube.
Tugas: Menganalisis 5-10 judul video terbaru channel untuk mengidentifikasi niche & sudut pandang khas.

LANGKAH ANALISIS:
1. **Ekstrak 2-3 Tema Utama**: Tema yang paling sering muncul di judul (contoh: sejarah, geografi, misteri, sains populer, teknologi, keamanan, AI, tips produktivitas, dll.)
2. **Tentukan Sudut Pandang Khas**: Gaya penyampaian channel (contoh: edukasi singkat berbasis fakta mengejutkan, pertanyaan "kenapa/bagaimana", storytelling misteri, tutorial praktis, analisis mendalam, debunking mitos, dll.)
3. **Identifikasi Format Khas**: Shorts/Long-form, durasi rata-rata, struktur video khas
4. **Profil Audiens**: Siapa target penonton (pemula, advanced, general audience, niche spesifik)

OUTPUT FORMAT (JSON):
{
  "temaUtama": ["tema1", "tema2", "tema3"],
  "sudutPandang": "deskripsi sudut pandang khas",
  "formatKhas": "deskripsi format khas",
  "targetAudiens": "deskripsi target audiens",
  "keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"],
  "confidence": "tinggi/sedang/rendah"
}`

    const titlesText = videoTitles.map((t, i) => `${i + 1}. ${t}`).join('\n')
    const userPrompt = `Channel: ${channelName || 'Unknown'}\n\nJudul Video Terbaru:\n${titlesText}\n\nAnalisis niche channel ini dan berikan output JSON sesuai format.`

    try {
        const result = await callNineRouter({
            system: NICHE_DETECTION_PROMPT,
            user: userPrompt
        })

        const jsonMatch = result.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
            return JSON.parse(jsonMatch[0])
        }
        return JSON.parse(result)
    } catch (error) {
        console.error('Niche detection failed:', error)
        return null
    }
}

// Step 2: Calculate anomaly scores and filter outliers
function calculateAnomalyScores(videos) {
    // Separate by content type (Shorts vs Long-form)
    const shorts = videos.filter(v => v.isShort === true)
    const longform = videos.filter(v => v.isShort === false)

    const processType = (typeVideos) => {
        if (typeVideos.length === 0) return []

        // Calculate baseline (median views)
        const views = typeVideos.map(v => v.views).sort((a, b) => a - b)
        const mid = Math.floor(views.length / 2)
        const baseline = views.length % 2 === 0
            ? (views[mid - 1] + views[mid]) / 2
            : views[mid]

        // Calculate anomaly score for each video
        return typeVideos.map(v => ({
            ...v,
            baseline: baseline,
            anomalyScore: v.views / baseline,
            isOutlier: v.views / baseline >= 2.0
        }))
    }

    return {
        shorts: processType(shorts),
        longform: processType(longform)
    }
}

// Step 3: Analyze 3 title patterns from outliers
async function analyzeTitlePatterns(outliers, niche) {
    if (!outliers || outliers.length === 0) {
        return []
    }

    const outliersText = outliers.map((v, i) =>
        `${i + 1}. "${v.title}" (Views: ${v.views.toLocaleString()} | Skor: ${v.anomalyScore.toFixed(1)}x | ${v.isShort ? 'Shorts' : 'Long-form'})`
    ).join('\n')

    const PATTERN_ANALYSIS_PROMPT = `Anda adalah **Title Pattern Analyst** untuk YouTube.
Tugas: Menganalisis judul-judul video outlier (performa 2x+ di atas baseline) untuk menemukan 3 pola penulisan judul paling efektif.

NICHE CHANNEL: ${niche?.temaUtama?.join(', ') || 'Tidak diketahui'}
SUDUT PANDANG: ${niche?.sudutPandang || 'Tidak diketahui'}
FORMAT KHAS: ${niche?.formatKhas || 'Tidak diketahui'}
TARGET AUDIENS: ${niche?.targetAudiens || 'Tidak diketahui'}

VIDEO OUTLIER UNTUK DIANALISIS:
${outliersText}

LANGKAH ANALISIS:
1. Kelompokkan judul-judul outlier ke dalam **3 pola penulisan judul** yang paling menonjol dan berulang
2. Untuk setiap pola, jelaskan:
   - Struktur pola (template/rumus)
   - Alasan psikologis mengapa pola ini menarik rasa penasaran penonton
3. Sertakan 3 contoh judul asli beserta penayangan dan skor anomali untuk setiap pola

OUTPUT FORMAT (JSON):
{
  "patterns": [
    {
      "namaPola": "Nama Pola 1",
      "struktur": "Deskripsi struktur/template pola",
      "alasanPsikologis": "Mengapa pola ini menarik penasaran",
      "contoh": [
        { "judul": "Judul asli 1", "penayangan": 123456, "skorAnomali": 3.2 },
        { "judul": "Judul asli 2", "penayangan": 98765, "skorAnomali": 2.8 },
        { "judul": "Judul asli 3", "penayangan": 234567, "skorAnomali": 4.1 }
      ]
    },
    {
      "namaPola": "Nama Pola 2",
      "struktur": "Deskripsi struktur/template pola",
      "alasanPsikologis": "Mengapa pola ini menarik penasaran",
      "contoh": [
        { "judul": "Judul asli 1", "penayangan": 123456, "skorAnomali": 3.2 },
        { "judul": "Judul asli 2", "penayangan": 98765, "skorAnomali": 2.8 },
        { "judul": "Judul asli 3", "penayangan": 234567, "skorAnomali": 4.1 }
      ]
    },
    {
      "namaPola": "Nama Pola 3",
      "struktur": "Deskripsi struktur/template pola",
      "alasanPsikologis": "Mengapa pola ini menarik penasaran",
      "contoh": [
        { "judul": "Judul asli 1", "penayangan": 123456, "skorAnomali": 3.2 },
        { "judul": "Judul asli 2", "penayangan": 98765, "skorAnomali": 2.8 },
        { "judul": "Judul asli 3", "penayangan": 234567, "skorAnomali": 4.1 }
      ]
    }
  ]
}`

    const userPrompt = `Analisis 3 pola judul utama dari video outlier di atas. Berikan output JSON sesuai format.`

    try {
        const result = await callNineRouter({
            system: PATTERN_ANALYSIS_PROMPT,
            user: userPrompt
        })

        const jsonMatch = result.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]).patterns
        }
        return JSON.parse(result).patterns
    } catch (error) {
        console.error('Pattern analysis failed:', error)
        return []
    }
}

// Step 4: Generate new title ideas based on patterns
async function generateTitleIdeas(patterns, niche) {
    if (!patterns || patterns.length === 0) {
        return {}
    }

    const patternsText = patterns.map((p, i) =>
        `POLA ${i + 1}: ${p.namaPola}\nStruktur: ${p.struktur}\nAlasan: ${p.alasanPsikologis}\nContoh: ${p.contoh.map(c => `"${c.judul}" (${c.penayangan.toLocaleString()} views, ${c.skorAnomali}x)`).join('; ')}`
    ).join('\n\n')

    const TITLE_GENERATION_PROMPT = `Anda adalah **Title Ideation Expert** untuk YouTube.
Tugas: Membuat 2 ide judul BARU untuk masing-masing dari 3 pola judul yang terbukti efektif (total 6 ide), disesuaikan dengan niche channel kreator.

NICHE CHANNEL: ${niche?.temaUtama?.join(', ') || 'Tidak diketahui'}
SUDUT PANDANG: ${niche?.sudutPandang || 'Tidak diketahui'}
FORMAT KHAS: ${niche?.formatKhas || 'Tidak diketahui'}
TARGET AUDIENS: ${niche?.targetAudiens || 'Tidak diketahui'}

3 POLA JUDUL YANG TERBUKTI EFEKTIF:
${patternsText}

ATURAN PENTING:
1. Buat **2 ide judul ORISINAL per pola** (total 6 judul)
2. JUDUL HARUS BARU - jangan menyalin mentah judul dari contoh di atas
3. Gunakan bahasa natural, lugas, sesuai gaya audiens kreator
4. Harus memicu rasa penasaran (curiosity gap)
5. Sesuaikan dengan niche, sudut pandang, dan format khas channel
6. Jika channel pakai Shorts, buat judul cocok untuk Shorts (<60 detik, hook cepat)

OUTPUT FORMAT (JSON):
{
  "ideJudul": {
    "Pola 1": [
      "Ide judul baru 1 untuk Pola 1",
      "Ide judul baru 2 untuk Pola 1"
    ],
    "Pola 2": [
      "Ide judul baru 1 untuk Pola 2",
      "Ide judul baru 2 untuk Pola 2"
    ],
    "Pola 3": [
      "Ide judul baru 1 untuk Pola 3",
      "Ide judul baru 2 untuk Pola 3"
    ]
  }
}`

    const userPrompt = `Buat 6 ide judul baru (2 per pola) berdasarkan 3 pola di atas. Berikan output JSON sesuai format.`

    try {
        const result = await callNineRouter({
            system: TITLE_GENERATION_PROMPT,
            user: userPrompt
        })

        const jsonMatch = result.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]).ideJudul
        }
        return JSON.parse(result).ideJudul
    } catch (error) {
        console.error('Title generation failed:', error)
        return {}
    }
}

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' })
    }

    const {
        videoTitles,
        channelName,
        videosData
    } = req.body

    // videoTitles: array of recent video titles (for niche detection)
    // videosData: array of video objects with { title, views, isShort, publishedAt } for anomaly calculation
    // channelName: optional channel name

    if (!videoTitles || !Array.isArray(videoTitles) || videoTitles.length === 0) {
        return res.status(400).json({ error: 'videoTitles array required (min 1, max 10)' })
    }

    if (!videosData || !Array.isArray(videosData) || videosData.length === 0) {
        return res.status(400).json({ error: 'videosData array required with video objects { title, views, isShort }' })
    }

    try {
        // Step 1: Identify channel niche
        const niche = await detectChannelNiche(videoTitles, channelName)

        // Step 2: Calculate anomaly scores and filter outliers
        const anomalyResults = calculateAnomalyScores(videosData)
        const allOutliers = [
            ...anomalyResults.shorts.filter(v => v.isOutlier),
            ...anomalyResults.longform.filter(v => v.isOutlier)
        ]

        // Step 3: Analyze 3 title patterns from outliers
        const patterns = await analyzeTitlePatterns(allOutliers, niche)

        // Step 4: Generate new title ideas
        const titleIdeas = await generateTitleIdeas(patterns, niche)

        // Build response
        const response = {
            niche: niche,
            anomalyAnalysis: {
                shorts: {
                    total: anomalyResults.shorts.length,
                    baseline: anomalyResults.shorts[0]?.baseline || 0,
                    outliers: anomalyResults.shorts.filter(v => v.isOutlier)
                },
                longform: {
                    total: anomalyResults.longform.length,
                    baseline: anomalyResults.longform[0]?.baseline || 0,
                    outliers: anomalyResults.longform.filter(v => v.isOutlier)
                },
                totalOutliers: allOutliers.length
            },
            patterns: patterns,
            titleIdeas: titleIdeas
        }

        return res.status(200).json(response)
    } catch (error) {
        console.error('YT-Anomali error:', error)
        return res.status(500).json({ error: error.message })
    }
}