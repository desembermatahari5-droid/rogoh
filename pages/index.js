import React from 'react'
import Head from 'next/head'
import { useState, useEffect } from 'react'

const NICHES = [
    { id: 'gaming', name: 'Gaming', keywords: ['gameplay', 'walkthrough', 'tips', 'review', 'lets play', 'gaming news', 'esports', 'mobile gaming', 'pc gaming', 'console gaming'] },
    { id: 'tech', name: 'Technology', keywords: ['review', 'unboxing', 'tutorial', 'comparison', 'setup', 'programming', 'coding', 'ai', 'smartphone', 'laptop'] },
    { id: 'education', name: 'Education', keywords: ['tutorial', 'how to', 'learn', 'course', 'explained', 'tips', 'study', 'productivity', 'skills', 'career'] },
    { id: 'finance', name: 'Finance', keywords: ['investing', 'trading', 'crypto', 'stocks', 'passive income', 'budgeting', 'side hustle', 'financial freedom', 'wealth', 'money tips'] },
    { id: 'health', name: 'Health & Fitness', keywords: ['workout', 'nutrition', 'weight loss', 'muscle building', 'yoga', 'mental health', 'diet', 'home workout', 'supplements', 'wellness'] },
    { id: 'lifestyle', name: 'Lifestyle', keywords: ['vlog', 'routine', 'minimalism', 'productivity', 'travel', 'home decor', 'organization', 'morning routine', 'self improvement', 'habits'] },
    { id: 'cooking', name: 'Cooking & Food', keywords: ['recipe', 'easy meals', 'meal prep', 'cooking tips', 'baking', 'healthy food', 'budget meals', 'restaurant review', 'food challenge', 'kitchen hacks'] },
    { id: 'beauty', name: 'Beauty & Fashion', keywords: ['makeup tutorial', 'skincare routine', 'fashion haul', 'outfit ideas', 'beauty tips', 'hair tutorial', 'product review', 'grwm', 'affordable fashion', 'skincare'] },
    { id: 'music', name: 'Music', keywords: ['cover', 'tutorial', 'production', 'beat making', 'songwriting', 'instrument', 'music theory', 'react', 'analysis', 'live performance'] },
    { id: 'diy', name: 'DIY & Crafts', keywords: ['diy', 'crafts', 'home improvement', 'woodworking', 'upcycling', 'handmade', 'tutorial', 'creative', 'budget diy', 'tools'] },
    { id: 'history', name: 'History & Mystery', keywords: ['sejarah indonesia', 'misteri sejarah', 'arkeologi indonesia', 'borobudur', 'gunung padang', 'krakatau', 'tambora', 'hashima island', 'koloni roanoke', 'ourang medan', 'pompeii', 'dyatlov pass', 'sejarah dunia', 'peradaban kuno', 'warisan dunia', 'fakta unik sejarah'] },
]

const TIME_RANGES = [
    { value: 'now 1-H', label: 'Past Hour' },
    { value: 'now 4-H', label: 'Past 4 Hours' },
    { value: 'now 1-d', label: 'Past Day' },
    { value: 'now 7-d', label: 'Past 7 Days' },
    { value: 'today 1-m', label: 'Past 30 Days' },
    { value: 'today 3-m', label: 'Past 90 Days' },
    { value: 'today 12-m', label: 'Past 12 Months' },
    { value: 'today 5-y', label: 'Past 5 Years' },
]

const COUNTRIES = [
    { code: 'ID', name: 'Indonesia' },
    { code: 'US', name: 'United States' },
    { code: 'GB', name: 'United Kingdom' },
    { code: 'SG', name: 'Singapore' },
    { code: 'MY', name: 'Malaysia' },
    { code: 'AU', name: 'Australia' },
    { code: 'CA', name: 'Canada' },
    { code: 'JP', name: 'Japan' },
    { code: 'KR', name: 'South Korea' },
    { code: 'IN', name: 'India' },
    { code: 'BR', name: 'Brazil' },
    { code: 'DE', name: 'Germany' },
    { code: 'FR', name: 'France' },
    { code: 'worldwide', name: 'Worldwide' },
]

export default function Home() {
    const [selectedNiche, setSelectedNiche] = useState('gaming')
    const [customKeywords, setCustomKeywords] = useState('')
    const [timeRange, setTimeRange] = useState('today 1-m')
    const [country, setCountry] = useState('ID')
    const [results, setResults] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)
    const [activeTab, setActiveTab] = useState('trends')
    const [relatedTopics, setRelatedTopics] = useState([])
    const [interestOverTime, setInterestOverTime] = useState([])

    const niche = NICHES.find(n => n.id === selectedNiche)

    const fetchTrends = async () => {
        setLoading(true)
        setError(null)

        try {
            const keywords = customKeywords.trim()
                ? customKeywords.split(',').map(k => k.trim()).filter(k => k)
                : niche.keywords.slice(0, 5)

            const params = new URLSearchParams({
                keywords: JSON.stringify(keywords),
                timeRange,
                geo: country,
            })

            const response = await fetch(`/api/trends?${params}`)
            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Failed to fetch trends')
            }

            setResults(data.default?.trends || [])
            setRelatedTopics(data.default?.relatedTopics || [])
            setInterestOverTime(data.default?.interestOverTime || [])
        } catch (err) {
            setError(err.message)
            setResults([])
            setRelatedTopics([])
            setInterestOverTime([])
        } finally {
            setLoading(false)
        }
    }

    const handleNicheSelect = (nicheId) => {
        setSelectedNiche(nicheId)
        setCustomKeywords('')
    }

    const renderTrendGraph = (data) => {
        if (!data || data.length === 0) return null

        const maxValue = Math.max(...data.map(d => d.value || 0))
        const minValue = Math.min(...data.map(d => d.value || 0))
        const range = maxValue - minValue || 1

        return React.createElement('div', { className: 'trend-graph' },
            React.createElement('svg', {
                className: 'trend-line',
                viewBox: `0 0 ${data.length * 10} 100`,
                preserveAspectRatio: 'none',
                style: { width: '100%', height: '100%' }
            },
                React.createElement('polyline', {
                    fill: 'none',
                    stroke: '#ff0000',
                    strokeWidth: '2',
                    points: data.map((d, i) => {
                        const x = i * 10
                        const y = 100 - ((d.value - minValue) / range) * 90
                        return `${x},${y}`
                    }).join(' ')
                }),
                React.createElement('polyline', {
                    fill: 'none',
                    stroke: 'rgba(255,0,0,0.1)',
                    strokeWidth: '20',
                    points: data.map((d, i) => {
                        const x = i * 10
                        const y = 100 - ((d.value - minValue) / range) * 90
                        return `${x},${y}`
                    }).join(' ') + ` ${data.length * 10},100 0,100`
                })
            )
        )
    }

    return React.createElement('div', null,
        React.createElement(Head, null,
            React.createElement('title', null, 'YouTube Keyword Research - Google Trends'),
            React.createElement('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1' }),
            React.createElement('meta', { name: 'description', content: 'Research YouTube keywords using Google Trends data. Find trending topics for your niche.' })
        ),

        React.createElement('header', { className: 'header' },
            React.createElement('div', { className: 'container' },
                React.createElement('nav', { className: 'nav', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' } },
                    React.createElement('div', { style: { display: 'flex', gap: '20px', alignItems: 'center' } },
                        React.createElement('a', { href: '/', className: 'nav-link', style: { color: 'white', textDecoration: 'none', fontWeight: 600, fontSize: '1.2rem' } }, '🎯 Keyword Research'),
                        React.createElement('a', { href: '/analytics', className: 'nav-link', style: { color: 'rgba(255,255,255,0.9)', textDecoration: 'none', fontWeight: 500 } }, '📊 Analytics'),
                        React.createElement('a', { href: '/ai-generator', className: 'nav-link', style: { color: 'rgba(255,255,255,0.9)', textDecoration: 'none', fontWeight: 500 } }, '🤖 AI Generator'),
                        React.createElement('a', { href: '/video-analysis', className: 'nav-link', style: { color: 'rgba(255,255,255,0.9)', textDecoration: 'none', fontWeight: 500 } }, '🔍 Video Analysis')
                    )
                ),
                React.createElement('h1', null, '🎯 YouTube Keyword Research'),
                React.createElement('p', null, 'Discover trending topics and keywords for your YouTube niche using Google Trends data')
            )
        ),

        React.createElement('main', { className: 'container' },
            React.createElement('div', { className: 'card' },
                React.createElement('h2', null, '🔍 Search Configuration'),

                React.createElement('div', { className: 'form-group' },
                    React.createElement('label', null, 'Select Niche'),
                    React.createElement('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' } },
                        NICHES.map(n => React.createElement('span', {
                            key: n.id,
                            className: `niche-tag ${selectedNiche === n.id ? 'selected' : ''}`,
                            onClick: () => handleNicheSelect(n.id)
                        }, n.name))
                    ),
                    React.createElement('small', { style: { color: '#888' } }, 'Or enter custom keywords below')
                ),

                React.createElement('div', { className: 'form-group' },
                    React.createElement('label', null, 'Custom Keywords (comma separated)'),
                    React.createElement('input', {
                        type: 'text',
                        value: customKeywords,
                        onChange: (e) => setCustomKeywords(e.target.value),
                        placeholder: 'e.g., minecraft tutorial, minecraft tips, minecraft redstone',
                        style: { fontFamily: 'inherit' }
                    }),
                    React.createElement('small', { style: { color: '#888' } }, 'Leave empty to use niche default keywords (max 5)')
                ),

                React.createElement('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' } },
                    React.createElement('div', { className: 'form-group' },
                        React.createElement('label', null, 'Time Range'),
                        React.createElement('select', {
                            value: timeRange,
                            onChange: (e) => setTimeRange(e.target.value)
                        },
                            TIME_RANGES.map(tr => React.createElement('option', { key: tr.value, value: tr.value }, tr.label))
                        )
                    ),
                    React.createElement('div', { className: 'form-group' },
                        React.createElement('label', null, 'Country / Region'),
                        React.createElement('select', {
                            value: country,
                            onChange: (e) => setCountry(e.target.value)
                        },
                            COUNTRIES.map(c => React.createElement('option', { key: c.code, value: c.code }, c.name))
                        )
                    )
                ),

                React.createElement('button', {
                    className: 'btn',
                    onClick: fetchTrends,
                    disabled: loading
                }, loading ? '🔄 Analyzing...' : '🚀 Analyze Trends')
            ),

            error && React.createElement('div', { className: 'error' }, '⚠️ ', error),

            results && React.createElement('div', null,
                React.createElement('div', { className: 'tabs' },
                    React.createElement('button', {
                        className: `tab ${activeTab === 'trends' ? 'active' : ''}`,
                        onClick: () => setActiveTab('trends')
                    }, '📈 Interest Over Time'),
                    React.createElement('button', {
                        className: `tab ${activeTab === 'related' ? 'active' : ''}`,
                        onClick: () => setActiveTab('related')
                    }, '🔗 Related Topics'),
                    React.createElement('button', {
                        className: `tab ${activeTab === 'keywords' ? 'active' : ''}`,
                        onClick: () => setActiveTab('keywords')
                    }, '🔑 Keyword Ideas')
                ),

                activeTab === 'trends' && React.createElement('div', { className: 'card' },
                    React.createElement('h2', null, '📈 Interest Over Time'),
                    interestOverTime.length > 0 ? React.createElement('div', { className: 'results-grid' },
                        interestOverTime.map((item, idx) => React.createElement('div', { key: idx, className: 'result-card' },
                            React.createElement('h3', null, item.keyword),
                            renderTrendGraph(item.timelineData),
                            React.createElement('div', { className: 'result-meta', style: { marginTop: '15px' } },
                                React.createElement('span', { className: 'meta-item' }, '📊 Avg: ', React.createElement('strong', null, Math.round(item.timelineData.reduce((a, b) => a + (b.value || 0), 0) / item.timelineData.length))),
                                React.createElement('span', { className: 'meta-item' }, '📈 Peak: ', React.createElement('strong', null, Math.max(...item.timelineData.map(d => d.value || 0)))),
                                React.createElement('span', { className: 'meta-item' }, '📉 Low: ', React.createElement('strong', null, Math.min(...item.timelineData.map(d => d.value || 0))))
                            )
                        ))
                    ) : React.createElement('div', { className: 'loading' }, 'No trend data available')
                ),

                activeTab === 'related' && React.createElement('div', { className: 'card' },
                    React.createElement('h2', null, '🔗 Related Topics & Queries'),
                    relatedTopics.length > 0 ? React.createElement('div', { className: 'related-topics' },
                        relatedTopics.map((topic, idx) => React.createElement('div', { key: idx, className: 'related-topic' },
                            React.createElement('div', { className: 'topic-name' }, topic.topic?.title || topic.query || 'Unknown'),
                            React.createElement('div', { className: 'topic-value' },
                                'Type: ', topic.topic?.type || 'QUERY',
                                topic.value && React.createElement('span', null, ' | Score: ', topic.value)
                            )
                        ))
                    ) : React.createElement('div', { className: 'loading' }, 'No related topics found')
                ),

                activeTab === 'keywords' && React.createElement('div', { className: 'card' },
                    React.createElement('h2', null, '🔑 Keyword Ideas for Content'),
                    results.length > 0 ? React.createElement('div', { className: 'results-grid' },
                        results.map((item, idx) => React.createElement('div', { key: idx, className: 'result-card' },
                            React.createElement('h3', null, item.keyword),
                            React.createElement('div', { className: 'result-meta' },
                                React.createElement('span', { className: 'meta-item' }, '📊 Interest: ', React.createElement('strong', null, item.avgInterest || 'N/A')),
                                React.createElement('span', { className: 'meta-item' }, '📈 Trend: ', React.createElement('strong', null, item.trendDirection || 'Stable')),
                                React.createElement('span', { className: 'meta-item' }, '🎯 Competition: ', React.createElement('strong', null, item.competition || 'Medium'))
                            ),
                            React.createElement('div', { style: { marginTop: '15px', padding: '10px', background: '#fff8f0', borderRadius: '8px', fontSize: '0.9rem' } },
                                '💡 Content Ideas: ',
                                React.createElement('ul', { style: { marginTop: '8px', marginLeft: '20px' } },
                                    React.createElement('li', null, `How to ${item.keyword} for beginners`),
                                    React.createElement('li', null, `${item.keyword} tips and tricks 2024`),
                                    React.createElement('li', null, `Best ${item.keyword} tools/software`),
                                    React.createElement('li', null, `${item.keyword} vs alternatives comparison`),
                                    React.createElement('li', null, `My ${item.keyword} setup/workflow`)
                                )
                            )
                        ))
                    ) : React.createElement('div', { className: 'loading' }, 'No keyword data available')
                )
            )
        ),

        React.createElement('footer', { style: { textAlign: 'center', padding: '40px 20px', color: '#888', fontSize: '0.9rem' } },
            React.createElement('p', null, 'Data sourced from Google Trends • Built with Next.js'),
            React.createElement('p', null, '💡 Tip: Combine trending keywords with your unique angle for best results')
        )
    )
}