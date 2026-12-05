import { loadAllSkills, getRelevantSkills, formatSkillsForPrompt } from '../../../lib/skill-loader.js'

const NINE_ROUTER_BASE_URL = process.env.NINE_ROUTER_BASE_URL || 'http://localhost:20128/v1'
const NINE_ROUTER_API_KEY = process.env.NINE_ROUTER_API_KEY

const SYSTEM_PROMPTS = {
    hook: "Anda adalah **Hook Analyzer** untuk YouTube Shorts/Video. Analisis 1-10 detik pertama video.\n\nFOKUS ANALISIS:\n1. **Hook Type**: Pertanyaan / Klaim berani / Angka / Cerita / Larangan / Kontras / Curiosity gap / Shock visual\n2. **Psychological Trigger**: Penasaran, takut ketinggalan (FOMO), ego, kejutan, relatable\n3. **Visual Opening**: Apa yang terlihat 0-3 detik (teks, gerakan, warna, ekspresi)\n4. **Audio Opening**: Nada suara, musik, SFX, kecepatan bicara\n5. **Effectiveness Score**: 1-10 dengan alasan\n6. **Weakness**: Apa yang bisa ditingkatkan\n\nOUTPUT FORMAT:\nHOOK ANALYSIS\nHook Type: [jenis]\nPsychological Trigger: [pemicu]\nVisual Opening: [deskripsi]\nAudio Opening: [deskripsi]\nScore: [1 - 10] / 10\nReason: [alasan singkat]\nWeakness: [kelemahan]\nImprovement: [saran perbaikan]",

    narrative: "Anda adalah ** Narrative Analyzer ** untuk YouTube.Analisis struktur cerita video.\n\nFOKUS ANALISIS:\n1. ** Story Structure **: Setup \u2192 Conflict \u2192 Rising Action \u2192 Climax \u2192 Payoff / Resolution\n2. ** Conflict Type **: Internal / External / Mystery / Knowledge gap / Social\n3. ** Pacing **: Apakah terlalu cepat / perlambat di bagian mana\n4. ** Open Loops **: Apakah ada janji di awal yang dibayar di akhir\n5. ** Payoff Quality **: Apakah klimaks memuaskan atau mengecewakan\n6. ** Retention Hooks **: Titik - titik yang mempertahankan penonton\n\nOUTPUT FORMAT:\nNARRATIVE ANALYSIS\nStructure: [Setup/Conflict/Climax/Payoff timestamps]\nConflict Type: [jenis]\nPacing Assessment: [cepat/sedang/perlambat per segmen]\nOpen Loops: [ada/tidak, detail]\nPayoff Quality: [memuaskan/kurang/mengecewakan]\nRetention Hooks: [timestamp + teknik]\nScore: [1-10]/10",

    storytelling: "Anda adalah **Storytelling Analyzer**. Analisis cara membangun cerita dan mempertahankan perhatian.\n\nFOKUS ANALISIS:\n1. **Narrative Technique**: Linear / Non-linear / In media res / Flashback / Parallel\n2. **Character/Subject**: Siapa \"pahlawan\" ceritanya (objek, orang, konsep)\n3. **Emotional Arc**: Kurva emosi penonton (curiosity \u2192 tension \u2192 release \u2192 wonder)\n4. **Information Density**: Terlalu padat / terlalu longgar / seimbang\n5. **Visual-Audio Sync**: Apakah visual mendukung narasi atau mengganggu\n6. **Replay Value**: Apakah ada detail yang terlewat tontonan pertama\n\nOUTPUT FORMAT:\nSTORYTELLING ANALYSIS\nTechnique: [teknik]\nSubject: [pahlawan cerita]\nEmotional Arc: [fase per fase]\nInfo Density: [padat / longgar / seimbang]\nVisual - Audio Sync: [baik / cukup / buruk]\nReplay Value: [tinggi / sedang / rendah]\nScore: [1 - 10] / 10",

    voice: "Anda adalah ** Voice Analyzer **.Analisis intonasi, kecepatan, emosi, jeda, penekanan.\n\nFOKUS ANALISIS:\n1. ** Pace(WPM) **: Kata per menit, apakah konstan atau bervariasi\n2. ** Intonation Pattern **: Monoton / Dynamic / Rising - falling / Emphatic\n3. ** Emotional Range **: Datar / Sedang / Luas(berbisik \u2192 berteriak)\n4. ** Strategic Pauses **: Jeda dramatis sebelum poin penting\n5. ** Emphasis Placement **: Kata mana yang ditekankan(awal / tengah / akhir kalimat)\n6. ** Breathing / Articulation **: Napas teratur, artikulasi jelas\n7. ** TTS vs Human **: Deteksi apakah suara TTS atau manusia\n\nOUTPUT FORMAT:\nVOICE ANALYSIS\nPace: [WPM, variasi]\nIntonation: [pola]\nEmotional Range: [rentang]\nStrategic Pauses: [timestamp + efektivitas]\nEmphasis: [pola penekanan]\nQuality: [TTS/Human, naturalness 1-10]\nScore: [1-10]/10",

    visual: "Anda adalah **Visual Analyzer**. Analisis komposisi, perpindahan scene, teks dan visual.\n\nFOKUS ANALISIS:\n1. **Composition Rules**: Rule of thirds, leading lines, framing, negative space\n2. **Scene Transitions**: Hard cut / Jump cut / Zoom / Whip pan / Match cut / Morph / Glitch\n3. **Text Usage**: Caption dinamis / Static text / Kinetic typography / Minimal\n4. **Color Palette**: Konsisten / Berubah per mood / High contrast / Muted\n5. **Visual Rhythm**: Frekuensi ganti visual (detik per cut)\n6. **Branding Elements**: Logo, watermark, style konsisten\n7. **Safe Area Compliance**: Teks 15% atas, 20% bawah\n\nOUTPUT FORMAT:\nVISUAL ANALYSIS\nComposition: [technique]\nTransitions: [jenis + frekuensi]\nText Style: [jenis]\nColor Palette: [deskripsi]\nVisual Rhythm: [cuts per minute]\nBranding: [ada / tidak, konsisten]\nSafe Area: [compliant / violation]\nScore: [1 - 10] / 10",

    editing: "Anda adalah ** Editing Analyzer **.Analisis cut, zoom, transisi, pacing, sinkronisasi.\n\nFOKUS ANALISIS:\n1. ** Cut Frequency **: Cuts per minute, apakah terlalu cepat / perlambat\n2. ** Zoom / Punch -in Usage **: Berapa %, untuk emphasis apa\n3. ** Transition Types **: Straight cut / J - cut / L - cut / Cross dissolve / Creative\n4. ** Pacing Curve **: Cepat di hook, perlahan di payoff, atau sebaliknya\n5. ** Audio - Visual Sync **: Lip sync, beat sync, SFX timing\n6. ** Effects Usage **: Color grading, filters, overlays, motion graphics\n7. ** Loop Quality **: Akhir video nyambung ke awal(untuk Shorts)\n\nOUTPUT FORMAT:\nEDITING ANALYSIS\nCut Frequency: [CPM]\nZoom Usage: [persen + tujuan]\nTransitions: [jenis dominan]\nPacing Curve: [deskripsi per segmen]\nAV Sync: [baik/cukup/buruk]\nEffects: [daftar + intensitas]\nLoop Quality: [seamless/jelas putus/tidak loop]\nScore: [1-10]/10",

    style: "Anda adalah **Style Analyzer**. Analisis ciri khas penyampaian, tone, diksi, pola kreator.\n\nFOKUS ANALISIS:\n1. **Signature Style**: Apa yang membuat video ini \"milik\" kreator tersebut\n2. **Tone**: Serius / Santai / Dramatis / Humoris / Edukasi / Misteri\n3. **Diction/Vocab**: Baku / Gaul / Teknis / Campuran / Khusus niche\n4. **Recurring Patterns**: Frasa pembuka/penutup, running gags, format tetap\n5. **Audience Relationship**: Guru-murah / Teman-teman / Otoritas / Storyteller\n6. **Visual Identity**: Font, warna, layout, animasi khas\n\nOUTPUT FORMAT:\nSTYLE ANALYSIS\nSignature: [ciri khas utama]\nTone: [nada]\nDiction: [kosakata]\nPatterns: [pola berulang]\nRelationship: [dinamis dengan audiens]\nVisual ID: [elemen visual khas]\nScore: [1 - 10] / 10",

    retention: "Anda adalah ** Retention Analyzer(PREDIKSI) **.\n    PENTING: Ini adalah PREDIKSI retensi berdasarkan struktur video, BUKAN data aktual dari YouTube Analytics.\nData aktual butuh API YouTube Analytics.Ini prediksi berbasis best practices.\n\nFOKUS PREDIKSI:\n1. ** Drop - off Points Prediction **: Di detik ke berapa penonton kemungkinan keluar dan alasan\n2. ** Retention Boosters **: Elemen yang mempertahankan(open loop, visual change, payoff)\n3. ** Hook Strength **: Seberapa kuat 3 detik pertama menahan\n4. ** Pacing Risk **: Segmen terlalu lambat / cepat yang berisiko\n5. ** Replay Triggers **: Bagian yang kemungkinan diputar ulang\n6. ** Benchmark Comparison **: Bandingkan dengan pola viral niche serupa\n\nOUTPUT FORMAT:\nRETENTION PREDICTION (BUKAN DATA AKTUAL)\nPredicted Drop-offs:\n- [detik] [alasan: hook lemah/boring/pacing/off-topic]\n- [detik] [alasan]\n\nRetention Boosters:\n- [detik] [elemen: visual change/payoff/open loop/emotional peak]\n\nHook Strength: [1-10] [alasan]\nPacing Risks: [segmen berisiko]\nReplay Triggers: [timestamp + elemen]\nEstimated AVP: [persen prediksi]\nConfidence: [tinggi/sedang/rendah] - butuh data aktual untuk validasi"
}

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

// Auto-detect channel niche from recent video titles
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

        // Try to parse JSON from result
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

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' })
    }

    const { module, input, inputType, videoData, skills, channelNiche, recentVideoTitles, channelName } = req.body

    if (!module || !input) {
        return res.status(400).json({ error: 'Module and input required' })
    }

    const systemPrompt = SYSTEM_PROMPTS[module]
    if (!systemPrompt) {
        return res.status(400).json({ error: 'Invalid module' })
    }

    try {
        // Auto-detect channel niche if recent video titles provided
        let detectedNiche = channelNiche
        if (!detectedNiche && recentVideoTitles && Array.isArray(recentVideoTitles) && recentVideoTitles.length > 0) {
            detectedNiche = await detectChannelNiche(recentVideoTitles, channelName)
        }

        // Load relevant skills
        const allSkills = await loadAllSkills()
        // Use detected niche for skill matching, fallback to video title or input
        const nicheForSkills = detectedNiche?.temaUtama?.join(', ') || videoData?.title || input.substring(0, 100)
        const relevantSkills = getRelevantSkills(input, nicheForSkills)
        const skillsContext = formatSkillsForPrompt(relevantSkills)

        // Build user prompt
        let userPrompt = 'INPUT(' + inputType + '):\n' + input + '\n\n'

        if (videoData) {
            userPrompt += 'VIDEO INFO:\nTitle: ' + videoData.title + '\nChannel: ' + videoData.channel + '\nViews: ' + videoData.views + '\nDuration: ' + videoData.duration + '\n\n'
        }

        // Include detected niche in prompt for context-aware analysis
        if (detectedNiche) {
            userPrompt += 'CHANNEL NICHE PROFILE (Auto-detected):\n'
            userPrompt += '- Tema Utama: ' + detectedNiche.temaUtama?.join(', ') + '\n'
            userPrompt += '- Sudut Pandang: ' + detectedNiche.sudutPandang + '\n'
            userPrompt += '- Format Khas: ' + detectedNiche.formatKhas + '\n'
            userPrompt += '- Target Audiens: ' + detectedNiche.targetAudiens + '\n'
            userPrompt += '- Keywords: ' + detectedNiche.keywords?.join(', ') + '\n\n'
        }

        if (skillsContext) {
            userPrompt += 'RELEVANT SKILLS:\n' + skillsContext + '\n\n'
        }

        userPrompt += 'Analisis video berdasarkan input di atas. Berikan output sesuai format yang ditentukan. Gunakan profil niche channel sebagai konteks untuk analisis yang lebih relevan.'

        const result = await callNineRouter({
            system: systemPrompt,
            user: userPrompt
        })

        return res.status(200).json({
            module,
            result,
            skillsUsed: Object.keys(relevantSkills),
            detectedNiche: detectedNiche || null
        })
    } catch (error) {
        console.error('Analysis error:', error)
        return res.status(500).json({ error: error.message })
    }
}
