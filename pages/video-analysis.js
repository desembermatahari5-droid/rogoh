import React from 'react'
import Head from 'next/head'
import { useState, useEffect } from 'react'

const ANALYSIS_MODULES = [
    {
        id: 'hook',
        name: '🎣 Hook Analyzer',
        desc: '1–10 detik pertama, daya tarik pembuka, curiosity gap',
        skills: ['shorts-studio', 'youtube-analytics-studio'],
        icon: '🎣'
    },
    {
        id: 'narrative',
        name: '📖 Narrative Analyzer',
        desc: 'Struktur cerita, konflik, klimaks, payoff',
        skills: ['shorts-studio', 'youtube-analytics-studio'],
        icon: '📖'
    },
    {
        id: 'storytelling',
        name: '🎭 Storytelling Analyzer',
        desc: 'Cara membangun cerita dan mempertahankan perhatian',
        skills: ['shorts-studio', 'youtube-analytics-studio'],
        icon: '🎭'
    },
    {
        id: 'voice',
        name: '🎤 Voice Analyzer',
        desc: 'Intonasi, kecepatan, emosi, jeda, penekanan',
        skills: ['shorts-studio'],
        icon: '🎤'
    },
    {
        id: 'visual',
        name: '👁️ Visual Analyzer',
        desc: 'Komposisi, perpindahan scene, teks dan visual',
        skills: ['shorts-studio', 'motion-reel'],
        icon: '👁️'
    },
    {
        id: 'editing',
        name: '✂️ Editing Analyzer',
        desc: 'Cut, zoom, transisi, pacing, sinkronisasi',
        skills: ['shorts-studio', 'ffmpeg-command', 'motion-reel'],
        icon: '✂️'
    },
    {
        id: 'style',
        name: '🎨 Style Analyzer',
        desc: 'Ciri khas penyampaian, tone, diksi, pola kreator',
        skills: ['shorts-studio', 'youtube-analytics-studio'],
        icon: '🎨'
    },
    {
        id: 'retention',
        name: '📊 Retention Analyzer',
        desc: 'Potensi titik penurunan perhatian dan alasan penonton bertahan (PREDIKSI, bukan aktual)',
        skills: ['youtube-analytics-studio', 'shorts-studio'],
        icon: '📊'
    },
    {
        id: 'yt-anomali',
        name: '🔍 YT-Anomali',
        desc: 'Identifikasi niche, filter outlier, analisis 3 pola judul, generate 6 ide judul baru',
        skills: ['youtube-analytics-studio', 'shorts-studio'],
        icon: '🔍'
    }
]

const INPUT_TYPES = [
    { id: 'url', name: '🔗 YouTube URL', placeholder: 'https://youtube.com/watch?v=... atau https://youtu.be/...' },
    { id: 'transcript', name: '📝 Transkrip/Script', placeholder: 'Tempelkan transkrip atau naskah video di sini...' },
    { id: 'description', name: '📄 Deskripsi Video', placeholder: 'Tempelkan judul, deskripsi, dan metadata video...' }
]

export default function VideoAnalysis() {
    const [inputType, setInputType] = useState('url')
    const [inputValue, setInputValue] = useState('')
    const [selectedModules, setSelectedModules] = useState(ANALYSIS_MODULES.map(m => m.id))
    const [results, setResults] = useState({})
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)
    const [activeTab, setActiveTab] = useState('hook')
    const [videoInfo, setVideoInfo] = useState(null)
    const [savedAnalyses, setSavedAnalyses] = useState([])

    useEffect(() => {
        const saved = localStorage.getItem('yt_video_analyses')
        if (saved) {
            try {
                setSavedAnalyses(JSON.parse(saved))
            } catch (e) {
                console.error('Failed to parse saved analyses')
            }
        }
    }, [])

    const saveAnalysis = (analysisData) => {
        const newAnalysis = {
            ...analysisData,
            id: Date.now(),
            timestamp: new Date().toISOString()
        }
        const updated = [newAnalysis, ...savedAnalyses].slice(0, 20)
        setSavedAnalyses(updated)
        localStorage.setItem('yt_video_analyses', JSON.stringify(updated))
    }

    const loadAnalysis = (analysis) => {
        setInputType(analysis.inputType)
        setInputValue(analysis.inputValue)
        setSelectedModules(analysis.selectedModules)
        setResults(analysis.results)
        setVideoInfo(analysis.videoInfo)
        setActiveTab(analysis.activeTab || 'hook')
    }

    const toggleModule = (moduleId) => {
        setSelectedModules(prev =>
            prev.includes(moduleId)
                ? prev.filter(id => id !== moduleId)
                : [...prev, moduleId]
        )
    }

    const handleAnalyze = async () => {
        if (!inputValue.trim()) {
            setError('Masukkan URL, transkrip, atau deskripsi video')
            return
        }

        setLoading(true)
        setError(null)
        setResults({})

        try {
            // First, try to extract video info if URL
            let videoData = null
            if (inputType === 'url') {
                videoData = await extractVideoInfo(inputValue.trim())
                setVideoInfo(videoData)
            }

            // Run analysis for each selected module
            const analysisResults = {}
            for (const moduleId of selectedModules) {
                const moduleResult = await analyzeModule(moduleId, inputValue.trim(), videoData, inputType)
                analysisResults[moduleId] = moduleResult
            }

            setResults(analysisResults)
            saveAnalysis({
                inputType,
                inputValue: inputValue.trim(),
                selectedModules,
                results: analysisResults,
                videoInfo,
                activeTab: selectedModules[0]
            })
            setActiveTab(selectedModules[0])
        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    const extractVideoInfo = async (url) => {
        try {
            // Extract video ID from URL
            const videoIdMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([^&\n?#]+)/)
            const videoId = videoIdMatch ? videoIdMatch[1] : null

            if (!videoId) return null

            // Try to fetch basic info via oEmbed or similar
            const response = await fetch(`/api/video/info?url=${encodeURIComponent(url)}`)
            if (response.ok) {
                return await response.json()
            }
            return { videoId, url }
        } catch (e) {
            console.error('Failed to extract video info:', e)
            return { url }
        }
    }

    const analyzeModule = async (moduleId, input, videoData, type) => {
        const module = ANALYSIS_MODULES.find(m => m.id === moduleId)
        if (!module) return { error: 'Module not found' }

        // YT-Anomali uses a different endpoint and requires different input format
        if (moduleId === 'yt-anomali') {
            try {
                // For YT-Anomali, we need video titles and video data with views
                // Parse the input to extract video titles and data
                const lines = input.split('\n').filter(l => l.trim())
                const videoTitles = lines.map(l => l.trim())

                // Create video data with views (user needs to provide views in format: "Title | Views | isShort")
                const videosData = lines.map(l => {
                    const parts = l.split('|').map(p => p.trim())
                    return {
                        title: parts[0],
                        views: parseInt(parts[1]) || 0,
                        isShort: parts[2]?.toLowerCase() === 'true' || parts[2]?.toLowerCase() === 'shorts'
                    }
                }).filter(v => v.views > 0)

                const response = await fetch('/api/video/yt-anomali', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        videoTitles,
                        channelName: videoData?.channel,
                        videosData
                    })
                })

                const data = await response.json()
                if (!response.ok) {
                    throw new Error(data.error || 'YT-Anomali analysis failed')
                }
                return data
            } catch (err) {
                return { error: err.message }
            }
        }

        try {
            const response = await fetch('/api/video/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    module: moduleId,
                    input,
                    inputType: type,
                    videoData,
                    skills: module.skills
                })
            })

            const data = await response.json()
            if (!response.ok) {
                throw new Error(data.error || 'Analysis failed')
            }
            return data
        } catch (err) {
            return { error: err.message }
        }
    }

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text)
        alert('Copied to clipboard!')
    }

    const getModuleResult = (moduleId) => {
        const result = results[moduleId]
        if (!result) return 'Belum dianalisis'
        if (result.error) return `Error: ${result.error}`
        return result.analysis || result.result || JSON.stringify(result, null, 2)
    }

    const formatYTAnomaliResult = (result) => {
        if (!result || result.error) return result?.error || 'No data'

        let output = ''

        // Niche Summary
        if (result.niche) {
            output += `**RINGKASAN NICHE & DATA:**\n`
            output += `Niche: ${result.niche.temaUtama?.join(', ') || 'Tidak terdeteksi'}\n`
            output += `Sudut Pandang: ${result.niche.sudutPandang || '-'}\n`
            output += `Format Khas: ${result.niche.formatKhas || '-'}\n`
            output += `Target Audiens: ${result.niche.targetAudiens || '-'}\n`
            output += `Confidence: ${result.niche.confidence || '-'}\n\n`
        }

        // Anomaly Analysis
        if (result.anomalyAnalysis) {
            output += `**ANALISIS ANOMALI:**\n`
            output += `Total Video Shorts: ${result.anomalyAnalysis.shorts?.total || 0} | Baseline: ${result.anomalyAnalysis.shorts?.baseline?.toLocaleString() || 0} | Outlier: ${result.anomalyAnalysis.shorts?.outliers?.length || 0}\n`
            output += `Total Video Long-form: ${result.anomalyAnalysis.longform?.total || 0} | Baseline: ${result.anomalyAnalysis.longform?.baseline?.toLocaleString() || 0} | Outlier: ${result.anomalyAnalysis.longform?.outliers?.length || 0}\n`
            output += `Total Outlier Dianalisis: ${result.anomalyAnalysis.totalOutliers || 0}\n\n`
        }

        // Patterns
        if (result.patterns && result.patterns.length > 0) {
            output += `### Bagian 1: Pola Judul yang Efektif\n\n`
            result.patterns.forEach((p, i) => {
                output += `${i + 1}. **[${p.namaPola}]**\n`
                output += `   ${p.struktur}\n\n`
                output += `   Contoh:\n`
                p.contoh?.forEach((c, ci) => {
                    output += `   * "${c.judul}" (${c.penayangan?.toLocaleString()} views | Skor: ${c.skorAnomali}x)\n`
                })
                output += `\n   ${p.alasanPsikologis}\n\n`
            })
        }

        // Title Ideas
        if (result.titleIdeas) {
            output += `### Bagian 2: Rekomendasi Ide Judul Baru\n\n`
            Object.entries(result.titleIdeas).forEach(([pola, ideas]) => {
                output += `* **Dari ${pola}:**\n`
                ideas?.forEach((idea, i) => {
                    output += `  ${i + 1}. ${idea}\n`
                })
                output += `\n`
            })
        }

        return output
    }

    const renderModuleTab = (module) => {
        const isActive = activeTab === module.id
        return React.createElement('button', {
            key: module.id,
            className: `module-tab ${isActive ? 'active' : ''}`,
            onClick: () => setActiveTab(module.id),
            disabled: !selectedModules.includes(module.id),
            style: { opacity: selectedModules.includes(module.id) ? 1 : 0.5 }
        }, module.icon, ' ', module.name)
    }

    const renderResultContent = () => {
        const module = ANALYSIS_MODULES.find(m => m.id === activeTab)
        if (!module) return null

        const result = results[activeTab]
        const hasError = result?.error

        // Special formatting for YT-Anomali
        let displayResult
        if (activeTab === 'yt-anomali') {
            displayResult = formatYTAnomaliResult(result)
        } else {
            displayResult = getModuleResult(activeTab)
        }

        return React.createElement('div', { className: 'result-content' },
            React.createElement('div', { className: 'result-header' },
                React.createElement('h3', null, module.icon, ' ', module.name),
                React.createElement('p', { className: 'module-desc' }, module.desc),
                React.createElement('button', {
                    className: 'btn-secondary',
                    onClick: () => copyToClipboard(displayResult)
                }, '📋 Copy')
            ),
            React.createElement('div', {
                className: `result-text ${hasError ? 'error' : ''}`
            }, displayResult)
        )
    }

    return React.createElement('div', null,
        React.createElement(Head, null,
            React.createElement('title', null, 'Video Analysis - YouTube Toolkit'),
            React.createElement('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1' })
        ),

        React.createElement('header', { className: 'header' },
            React.createElement('div', { className: 'container' },
                React.createElement('nav', { className: 'nav', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' } },
                    React.createElement('div', { style: { display: 'flex', gap: '20px', alignItems: 'center' } },
                        React.createElement('a', { href: '/', className: 'nav-link', style: { color: 'rgba(255,255,255,0.9)', textDecoration: 'none', fontWeight: 500 } }, '🎯 Keyword Research'),
                        React.createElement('a', { href: '/analytics', className: 'nav-link', style: { color: 'rgba(255,255,255,0.9)', textDecoration: 'none', fontWeight: 500 } }, '📊 Analytics'),
                        React.createElement('a', { href: '/ai-generator', className: 'nav-link', style: { color: 'rgba(255,255,255,0.9)', textDecoration: 'none', fontWeight: 500 } }, '🤖 AI Generator'),
                        React.createElement('a', { href: '/video-analysis', className: 'nav-link', style: { color: 'white', textDecoration: 'none', fontWeight: 600, fontSize: '1.2rem' } }, '🔍 Video Analysis')
                    )
                ),
                React.createElement('h1', null, '🔍 Video Analysis Toolkit'),
                React.createElement('p', null, 'Bedah video kompetitor atau video sendiri: Hook, Narrative, Storytelling, Voice, Visual, Editing, Style, Retention Prediction')
            )
        ),

        React.createElement('main', { className: 'container' },
            React.createElement('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px' } },

                // Input Panel
                React.createElement('div', { className: 'card' },
                    React.createElement('h2', null, '📥 Input Video'),

                    React.createElement('div', { className: 'form-group' },
                        React.createElement('label', null, 'Input Type'),
                        React.createElement('div', { className: 'input-type-tabs' },
                            INPUT_TYPES.map(t => React.createElement('button', {
                                key: t.id,
                                className: `input-tab ${inputType === t.id ? 'active' : ''}`,
                                onClick: () => { setInputType(t.id); setInputValue('') }
                            }, t.name))
                        )
                    ),

                    React.createElement('div', { className: 'form-group' },
                        React.createElement('label', null, INPUT_TYPES.find(t => t.id === inputType)?.name || 'Input'),
                        React.createElement('textarea', {
                            value: inputValue,
                            onChange: (e) => setInputValue(e.target.value),
                            placeholder: inputType === 'url'
                                ? 'https://youtube.com/watch?v=... atau https://youtu.be/...'
                                : selectedModules.includes('yt-anomali')
                                    ? 'Format: Judul Video | Views | isShort(true/false)\nContoh:\nAI Nebak Password 3 Detik? | 150000 | true\nSetup Keamanan AI 30 Detik | 89000 | true\nMisteri AI Prediksi Password | 234000 | false'
                                    : 'Tempelkan transkrip, script, atau deskripsi video di sini...',
                            rows: inputType === 'url' ? 2 : (selectedModules.includes('yt-anomali') ? 10 : 6),
                            style: { fontFamily: inputType === 'url' ? 'inherit' : 'monospace', fontSize: inputType === 'url' ? '1rem' : '0.85rem' }
                        })
                    ),

                    React.createElement('div', { className: 'form-group' },
                        React.createElement('label', null, 'Pilih Modul Analisis'),
                        React.createElement('div', { className: 'module-checkboxes' },
                            ANALYSIS_MODULES.map(m => React.createElement('label', { key: m.id, className: 'module-checkbox' },
                                React.createElement('input', {
                                    type: 'checkbox',
                                    checked: selectedModules.includes(m.id),
                                    onChange: () => toggleModule(m.id)
                                }),
                                React.createElement('span', null, m.icon, ' ', m.name)
                            ))
                        ),
                        React.createElement('small', { style: { color: '#888' } }, 'Modul dengan skill pendukung akan menggunakan data dari skill tersebut')
                    ),

                    React.createElement('button', {
                        className: 'btn',
                        onClick: handleAnalyze,
                        disabled: loading || !inputValue.trim()
                    }, loading ? '🔄 Menganalisis...' : '🔍 Analisis Video')
                ),

                // Saved Analyses Panel
                React.createElement('div', { className: 'card' },
                    React.createElement('h2', null, '💾 Analisis Tersimpan'),
                    savedAnalyses.length > 0 ? React.createElement('div', { className: 'saved-analyses' },
                        savedAnalyses.map((a, idx) => React.createElement('div', { key: idx, className: 'saved-analysis', onClick: () => loadAnalysis(a) },
                            React.createElement('div', { className: 'analysis-topic' },
                                a.videoInfo?.title || a.inputValue.substring(0, 60) + '...'
                            ),
                            React.createElement('div', { className: 'analysis-meta' },
                                React.createElement('span', null, a.selectedModules.length, ' modul'),
                                React.createElement('span', null, new Date(a.timestamp).toLocaleDateString())
                            )
                        ))
                    ) : React.createElement('p', { style: { color: '#888', textAlign: 'center', padding: '20px' } }, 'Belum ada analisis tersimpan')
                )
            ),

            error && React.createElement('div', { className: 'error' }, '⚠️ ', error),

            videoInfo && React.createElement('div', { className: 'card', style: { marginTop: '20px' } },
                React.createElement('h3', null, '📹 Info Video'),
                React.createElement('div', { style: { display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap' } },
                    videoInfo.thumbnail && React.createElement('img', { src: videoInfo.thumbnail, alt: videoInfo.title, style: { width: '160px', height: '90px', borderRadius: '8px', objectFit: 'cover' } }),
                    React.createElement('div', null,
                        React.createElement('h4', { style: { margin: '0 0 10px' } }, videoInfo.title || 'Unknown Title'),
                        React.createElement('p', { style: { margin: 0, color: '#666' } }, videoInfo.channel || 'Unknown Channel'),
                        React.createElement('p', { style: { margin: '5px 0 0', color: '#888', fontSize: '0.9rem' } }, `Views: ${videoInfo.views || 'N/A'} | Durasi: ${videoInfo.duration || 'N/A'}`)
                    )
                )
            ),

            selectedModules.length > 0 && Object.keys(results).length > 0 && React.createElement('div', { className: 'card', style: { marginTop: '20px' } },
                React.createElement('div', { className: 'module-tabs' },
                    ANALYSIS_MODULES.filter(m => selectedModules.includes(m.id)).map(renderModuleTab)
                ),
                renderResultContent()
            )
        )
    )
}
