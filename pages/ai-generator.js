import React from 'react'
import Head from 'next/head'
import { useState, useEffect } from 'react'

const GENERATION_TYPES = [
    { id: 'full-package', name: '📦 Full Video Package', desc: 'Complete video: titles, hooks, script, thumbnails, tags, description (1-2 min)' },
    { id: 'shorts', name: '📱 YouTube Video Script', desc: 'Single video script 1-2 min with hook, beats, CTA, hashtags' },
    { id: 'hook', name: '🎣 Video Hooks Only', desc: '5 viral hooks for first 5 seconds (visual + narration)' },
    { id: 'script', name: '📝 Video Script Only', desc: 'Complete scene-based video script (1-2 min)' },
    { id: 'title', name: '🏷️ Video Titles Only', desc: '5 SEO-optimized video titles (max 100 chars)' },
    { id: 'thumbnail', name: '🖼️ Video Thumbnails', desc: '3 thumbnail concepts 16:9 for video feed' },
    { id: 'tags', name: '🏷️ Video Tags & Hashtags', desc: 'SEO tags + 10 hashtags for discoverability' },
    { id: 'description', name: '📄 Video Description', desc: 'Search-optimized description (first 2-3 lines critical)' },
]

const AI_MODELS = [
    { id: 'openrouter/nvidia/nemotron-3-ultra-550b-a55b:free', name: 'Nemotron 3 Ultra 550B (Free, Recommended)' },
    { id: 'openrouter/nvidia/nemotron-3.5-lightning:free', name: 'Nemotron 3.5 Lightning (Free)' },
    { id: 'openrouter/google/gemma-4-26b-a4b-it:free', name: 'Gemma 4 26B (Free)' },
    { id: 'openrouter/particle-ai/particle-1:free', name: 'Particle 1 (Free)' },
    { id: 'groq/llama-3.3-70b-versatile', name: 'Llama 3.3 70B (Groq)' },
    { id: 'xai/grok-4', name: 'Grok 4 (XAI)' },
    { id: 'openai/gpt-4o', name: 'GPT-4o (OpenAI)' },
    { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini (OpenAI)' },
]

export default function AIGenerator() {
    const [topic, setTopic] = useState('')
    const [niche, setNiche] = useState('History & Mystery (Indonesian focus)')
    const [generationType, setGenerationType] = useState('full-package')
    const [model, setModel] = useState('openrouter/nvidia/nemotron-3-ultra-550b-a55b:free')
    const [analyticsData, setAnalyticsData] = useState(null)
    const [result, setResult] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)
    const [activeResultTab, setActiveResultTab] = useState('full')
    const [savedPrompts, setSavedPrompts] = useState([])

    useEffect(() => {
        const saved = localStorage.getItem('yt_ai_saved_prompts')
        if (saved) {
            try {
                setSavedPrompts(JSON.parse(saved))
            } catch (e) {
                console.error('Failed to parse saved prompts')
            }
        }
    }, [])

    const savePrompt = (promptData) => {
        const newPrompt = {
            ...promptData,
            id: Date.now(),
            timestamp: new Date().toISOString()
        }
        const updated = [newPrompt, ...savedPrompts].slice(0, 10)
        setSavedPrompts(updated)
        localStorage.setItem('yt_ai_saved_prompts', JSON.stringify(updated))
    }

    const loadPrompt = (prompt) => {
        setTopic(prompt.topic)
        setNiche(prompt.niche)
        setGenerationType(prompt.generationType)
        setModel(prompt.model)
    }

    const handleGenerate = async () => {
        if (!topic.trim()) {
            setError('Please enter a video topic')
            return
        }

        setLoading(true)
        setError(null)
        setResult(null)

        try {
            const response = await fetch('/api/ai/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    type: generationType,
                    topic: topic.trim(),
                    niche,
                    analyticsData,
                    model
                })
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Generation failed')
            }

            setResult(data)
            savePrompt({ topic, niche, generationType, model })
        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text)
        alert('Copied to clipboard!')
    }

    const renderResult = () => {
        if (!result) return null

        const content = result.result

        if (generationType === 'full-package') {
            return React.createElement('div', { className: 'result-sections' },
                React.createElement('div', { className: 'result-tabs' },
                    React.createElement('button', { className: `result-tab ${activeResultTab === 'full' ? 'active' : ''}`, onClick: () => setActiveResultTab('full') }, '📦 Full Package'),
                    React.createElement('button', { className: `result-tab ${activeResultTab === 'script' ? 'active' : ''}`, onClick: () => setActiveResultTab('script') }, '📱 Video Script'),
                    React.createElement('button', { className: `result-tab ${activeResultTab === 'titles' ? 'active' : ''}`, onClick: () => setActiveResultTab('titles') }, '🏷️ Titles'),
                    React.createElement('button', { className: `result-tab ${activeResultTab === 'hooks' ? 'active' : ''}`, onClick: () => setActiveResultTab('hooks') }, '🎣 Hooks'),
                    React.createElement('button', { className: `result-tab ${activeResultTab === 'covers' ? 'active' : ''}`, onClick: () => setActiveResultTab('covers') }, '🖼️ Thumbnails'),
                    React.createElement('button', { className: `result-tab ${activeResultTab === 'tags' ? 'active' : ''}`, onClick: () => setActiveResultTab('tags') }, '🏷️ Tags'),
                    React.createElement('button', { className: `result-tab ${activeResultTab === 'description' ? 'active' : ''}`, onClick: () => setActiveResultTab('description') }, '📄 Description')
                ),

                activeResultTab === 'full' && React.createElement('div', { className: 'result-content' },
                    React.createElement('pre', { className: 'result-text' }, cleanOutput(content))
                ),

                activeResultTab === 'script' && React.createElement('div', { className: 'result-content' },
                    React.createElement('pre', { className: 'result-text' }, cleanOutput(extractSection(content, 'SCRIPT')))
                ),

                activeResultTab === 'titles' && React.createElement('div', { className: 'result-content' },
                    React.createElement('pre', { className: 'result-text' }, cleanOutput(extractSection(content, 'TITLES')))
                ),

                activeResultTab === 'hooks' && React.createElement('div', { className: 'result-content' },
                    React.createElement('pre', { className: 'result-text' }, cleanOutput(extractSection(content, 'HOOKS')))
                ),

                activeResultTab === 'covers' && React.createElement('div', { className: 'result-content' },
                    React.createElement('pre', { className: 'result-text' }, cleanOutput(extractSection(content, 'THUMBNAILS')))
                ),

                activeResultTab === 'tags' && React.createElement('div', { className: 'result-content' },
                    React.createElement('pre', { className: 'result-text' }, cleanOutput(extractSection(content, 'TAGS')))
                ),

                activeResultTab === 'description' && React.createElement('div', { className: 'result-content' },
                    React.createElement('pre', { className: 'result-text' }, cleanOutput(extractSection(content, 'DESCRIPTION')))
                )
            )
        }

        return React.createElement('div', { className: 'result-content' },
            React.createElement('pre', { className: 'result-text' }, cleanOutput(content))
        )
    }

    return React.createElement('div', null,
        React.createElement(Head, null,
            React.createElement('title', null, 'AI Content Generator - YouTube'),
            React.createElement('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1' })
        ),

        React.createElement('header', { className: 'header' },
            React.createElement('div', { className: 'container' },
                React.createElement('nav', { className: 'nav', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' } },
                    React.createElement('div', { style: { display: 'flex', gap: '20px', alignItems: 'center' } },
                        React.createElement('a', { href: '/', className: 'nav-link', style: { color: 'rgba(255,255,255,0.9)', textDecoration: 'none', fontWeight: 500 } }, '🎯 Keyword Research'),
                        React.createElement('a', { href: '/analytics', className: 'nav-link', style: { color: 'rgba(255,255,255,0.9)', textDecoration: 'none', fontWeight: 500 } }, '📊 Analytics'),
                        React.createElement('a', { href: '/ai-generator', className: 'nav-link', style: { color: 'white', textDecoration: 'none', fontWeight: 600, fontSize: '1.2rem' } }, '🤖 AI Generator'),
                        React.createElement('a', { href: '/video-analysis', className: 'nav-link', style: { color: 'rgba(255,255,255,0.9)', textDecoration: 'none', fontWeight: 500 } }, '🔍 Video Analysis')
                    )
                ),
                React.createElement('h1', null, '🤖 AI YouTube Video Generator'),
                React.createElement('p', null, 'Generate viral videos (1-2 min): hooks, scripts, titles, thumbnails, tags, descriptions — faceless 2D animation style, monetization-safe')
            )
        ),

        React.createElement('main', { className: 'container' },
            React.createElement('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px' } },
                React.createElement('div', { className: 'card' },
                    React.createElement('h2', null, '⚙️ Generation Settings'),

                    React.createElement('div', { className: 'form-group' },
                        React.createElement('label', null, 'Video Topic *'),
                        React.createElement('input', {
                            type: 'text',
                            value: topic,
                            onChange: (e) => setTopic(e.target.value),
                            placeholder: 'e.g., Misteri Gunung Padang: Situs Megalitikum Tertua di Dunia',
                            style: { fontFamily: 'inherit' }
                        })
                    ),

                    React.createElement('div', { className: 'form-group' },
                        React.createElement('label', null, 'Niche / Channel Context'),
                        React.createElement('input', {
                            type: 'text',
                            value: niche,
                            onChange: (e) => setNiche(e.target.value),
                            placeholder: 'e.g., History & Mystery, Indonesian archaeology, ancient civilizations',
                            style: { fontFamily: 'inherit' }
                        }),
                        React.createElement('small', { style: { color: '#888' } }, 'Helps AI understand your channel style and audience')
                    ),

                    React.createElement('div', { className: 'form-group' },
                        React.createElement('label', null, 'Generation Type'),
                        React.createElement('select', {
                            value: generationType,
                            onChange: (e) => setGenerationType(e.target.value)
                        },
                            GENERATION_TYPES.map(t => React.createElement('option', { key: t.id, value: t.id }, t.name))
                        )
                    ),

                    React.createElement('div', { className: 'form-group' },
                        React.createElement('label', null, 'AI Model'),
                        React.createElement('select', {
                            value: model,
                            onChange: (e) => setModel(e.target.value)
                        },
                            AI_MODELS.map(m => React.createElement('option', { key: m.id, value: m.id }, m.name))
                        )
                    ),

                    React.createElement('div', { className: 'form-group' },
                        React.createElement('label', null, 'Analytics Context (Optional)'),
                        React.createElement('textarea', {
                            value: analyticsData ? JSON.stringify(analyticsData, null, 2) : '',
                            onChange: (e) => {
                                try {
                                    const parsed = JSON.parse(e.target.value)
                                    setAnalyticsData(parsed)
                                } catch {
                                    setAnalyticsData(e.target.value || null)
                                }
                            },
                            placeholder: 'Paste JSON from Analytics page for data-driven video optimization',
                            rows: 4,
                            style: { fontFamily: 'monospace', fontSize: '0.8rem' }
                        }),
                        React.createElement('small', { style: { color: '#888' } }, 'Add channel analytics (top videos, retention, hook styles) for viral optimization')
                    ),

                    React.createElement('button', {
                        className: 'btn',
                        onClick: handleGenerate,
                        disabled: loading || !topic.trim()
                    }, loading ? '🔄 Generating...' : '🚀 Generate Content')
                ),

                React.createElement('div', { className: 'card' },
                    React.createElement('h2', null, '💾 Saved Prompts'),
                    savedPrompts.length > 0 ? React.createElement('div', { className: 'saved-prompts' },
                        savedPrompts.map((p, idx) => React.createElement('div', { key: idx, className: 'saved-prompt', onClick: () => loadPrompt(p) },
                            React.createElement('div', { className: 'prompt-topic' }, p.topic),
                            React.createElement('div', { className: 'prompt-meta' },
                                React.createElement('span', null, p.generationType),
                                React.createElement('span', null, new Date(p.timestamp).toLocaleDateString())
                            )
                        ))
                    ) : React.createElement('p', { style: { color: '#888', textAlign: 'center', padding: '20px' } }, 'No saved prompts yet. Generate content to save history.')
                )
            ),

            error && React.createElement('div', { className: 'error' }, '⚠️ ', error),

            result && React.createElement('div', { className: 'card' },
                React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' } },
                    React.createElement('h2', { style: { margin: 0 } }, `🎯 Generated: ${result.topic}`),
                    React.createElement('button', { className: 'btn-secondary', onClick: () => copyToClipboard(result.result) }, '📋 Copy All')
                ),
                renderResult()
            )
        )
    )
}

function cleanOutput(text) {
    if (!text) return ''
    return text
        .replace(/\*\*/g, '') // Remove **
        .replace(/<br\s*\/?>/gi, '\n') // Replace <br> with newline
        .replace(/<\/?[^>]+>/g, '') // Remove any other HTML tags
        .replace(/\|\s*[-:|]\s*\|/g, '') // Remove markdown table separators
        .replace(/^\|.*\|$/gm, '') // Remove markdown table rows
        .trim()
}

function extractSection(text, keyword) {
    if (!text) return ''
    const lines = text.split('\n')
    const result = []
    let capturing = false

    // Map of keywords to their section header patterns - exact match at start of line
    const sectionHeaders = [
        'TITLES',
        'HOOKS',
        'SCRIPT',
        'THUMBNAILS',
        'TAGS',
        'DESCRIPTION'
    ]

    for (const line of lines) {
        const upper = line.toUpperCase().trim()
        // Check if this line starts a section we're looking for (exact match at start)
        const isTargetSection = upper === keyword || upper.startsWith(keyword + ':') || upper.startsWith(keyword + ' ')

        if (isTargetSection) {
            capturing = true
            if (!upper.endsWith(':')) {
                result.push(line)
            }
            continue
        }
        // Stop capturing if we hit another known section header (exact match at start)
        if (capturing) {
            const isNewSection = sectionHeaders.some(h => {
                const hUpper = h.toUpperCase()
                return (upper === hUpper || upper.startsWith(hUpper + ':') || upper.startsWith(hUpper + ' ')) && hUpper !== keyword.toUpperCase()
            })
            if (isNewSection) {
                break
            }
            result.push(line)
        }
    }

    return result.length > 0 ? result.join('\n').trim() : text
}