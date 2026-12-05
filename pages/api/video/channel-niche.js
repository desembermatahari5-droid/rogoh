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
            max_tokens: 3000,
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

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' })
    }

    const { videoTitles, channelName } = req.body

    if (!videoTitles || !Array.isArray(videoTitles) || videoTitles.length === 0) {
        return res.status(400).json({ error: 'videoTitles array required (min 1, max 10)' })
    }

    try {
        const titlesText = videoTitles.map((t, i) => `${i + 1}. ${t}`).join('\n')

        const userPrompt = `Channel: ${channelName || 'Unknown'}\n\nJudul Video Terbaru:\n${titlesText}\n\nAnalisis niche channel ini dan berikan output JSON sesuai format.`

        const result = await callNineRouter({
            system: NICHE_DETECTION_PROMPT,
            user: userPrompt
        })

        // Try to parse JSON from result
        let parsedResult
        try {
            // Extract JSON from markdown code blocks if present
            const jsonMatch = result.match(/\{[\s\S]*\}/)
            if (jsonMatch) {
                parsedResult = JSON.parse(jsonMatch[0])
            } else {
                parsedResult = JSON.parse(result)
            }
        } catch {
            // If parsing fails, return raw result with error flag
            return res.status(200).json({
                rawResult: result,
                parseError: true,
                message: 'Could not parse JSON from AI response'
            })
        }

        return res.status(200).json(parsedResult)
    } catch (error) {
        console.error('Niche detection error:', error)
        return res.status(500).json({ error: error.message })
    }
}