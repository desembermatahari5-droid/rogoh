import React from 'react'
import Head from 'next/head'
import { useState, useEffect } from 'react'

export default function Analytics() {
    const [channel, setChannel] = useState(null)
    const [analytics, setAnalytics] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [activeTab, setActiveTab] = useState('overview')
    const [dateRange, setDateRange] = useState('30d')
    const [accessToken, setAccessToken] = useState(null)
    const [refreshToken, setRefreshToken] = useState(null)
    const [authenticated, setAuthenticated] = useState(false)

    useEffect(() => {
        const cookies = document.cookie.split('; ').reduce((acc, cookie) => {
            const [key, value] = cookie.split('=')
            acc[key] = value
            return acc
        }, {})

        if (cookies.youtube_access_token) {
            setAccessToken(cookies.youtube_access_token)
            setRefreshToken(cookies.youtube_refresh_token)
            setAuthenticated(true)
            // Pass token directly to avoid state timing issue
            fetchAnalytics(cookies.youtube_access_token, cookies.youtube_refresh_token)
        }
    }, [])

    const fetchAnalytics = async (token, refresh) => {
        const accessToken = token || accessToken
        const refreshTokenValue = refresh || refreshToken || ''

        setLoading(true)
        setError(null)

        try {
            const params = new URLSearchParams({
                accessToken,
                refreshToken: refreshTokenValue,
                dateRange
            })

            const response = await fetch(`/api/youtube/analytics?${params}`)
            const data = await response.json()

            if (!response.ok) {
                if (response.status === 401) {
                    setAuthenticated(false)
                    setError('Session expired. Please re-authenticate.')
                    return
                }
                throw new Error(data.error || 'Failed to fetch analytics')
            }

            setChannel(data.channel)
            setAnalytics(data)
        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    const handleAuth = () => {
        window.location.href = '/api/auth/youtube'
    }

    const formatNumber = (num) => {
        if (!num) return '0'
        if (num >= 1e9) return (num / 1e9).toFixed(1) + 'B'
        if (num >= 1e6) return (num / 1e6).toFixed(1) + 'M'
        if (num >= 1e3) return (num / 1e3).toFixed(1) + 'K'
        return num.toString()
    }

    const formatDuration = (minutes) => {
        if (!minutes) return '0:00'
        const hours = Math.floor(minutes / 60)
        const mins = Math.round(minutes % 60)
        if (hours > 0) return `${hours}h ${mins}m`
        return `${mins}m`
    }

    const renderOverview = () => {
        if (!channel || !analytics) return null

        const totalViews = analytics.views?.reduce((sum, d) => sum + (d[1] || 0), 0) || 0
        const totalWatchTime = analytics.watchTime?.reduce((sum, d) => sum + (d[1] || 0), 0) || 0
        const avgViewDuration = analytics.watchTime?.length
            ? analytics.watchTime.reduce((sum, d) => sum + (d[2] || 0), 0) / analytics.watchTime.length
            : 0
        const netSubscribers = analytics.subscribers?.reduce((sum, d) => sum + (d[1] || 0) - (d[2] || 0), 0) || 0

        return React.createElement('div', null,
            React.createElement('div', { className: 'stats-grid' },
                React.createElement('div', { className: 'stat-card' },
                    React.createElement('div', { className: 'stat-icon' }, '👁️'),
                    React.createElement('div', { className: 'stat-value' }, formatNumber(totalViews)),
                    React.createElement('div', { className: 'stat-label' }, 'Total Views')
                ),
                React.createElement('div', { className: 'stat-card' },
                    React.createElement('div', { className: 'stat-icon' }, '⏱️'),
                    React.createElement('div', { className: 'stat-value' }, formatDuration(totalWatchTime)),
                    React.createElement('div', { className: 'stat-label' }, 'Watch Time')
                ),
                React.createElement('div', { className: 'stat-card' },
                    React.createElement('div', { className: 'stat-icon' }, '📊'),
                    React.createElement('div', { className: 'stat-value' }, formatDuration(avgViewDuration)),
                    React.createElement('div', { className: 'stat-label' }, 'Avg View Duration')
                ),
                React.createElement('div', { className: 'stat-card' },
                    React.createElement('div', { className: 'stat-icon' }, '🔔'),
                    React.createElement('div', { className: 'stat-value' }, formatNumber(netSubscribers)),
                    React.createElement('div', { className: 'stat-label' }, 'Net Subscribers')
                )
            ),

            React.createElement('div', { className: 'card' },
                React.createElement('h2', null, '📈 Views Over Time'),
                analytics.views?.length ? React.createElement('div', { className: 'chart-container' },
                    React.createElement('svg', { className: 'chart', viewBox: `0 0 ${analytics.views.length * 10} 200`, preserveAspectRatio: 'none', style: { width: '100%', height: '250px' } },
                        React.createElement('polyline', {
                            fill: 'none',
                            stroke: '#ff0000',
                            strokeWidth: '2',
                            points: analytics.views.map((d, i) => {
                                const x = i * 10
                                const maxVal = Math.max(...analytics.views.map(v => v[1] || 0))
                                const y = 200 - ((d[1] || 0) / (maxVal || 1)) * 180
                                return `${x},${y}`
                            }).join(' ')
                        })
                    )
                ) : React.createElement('div', { className: 'loading' }, 'No view data available')
            ),

            React.createElement('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px' } },
                React.createElement('div', { className: 'card' },
                    React.createElement('h2', null, '🎯 Traffic Sources'),
                    analytics.trafficSources?.length ? React.createElement('div', { className: 'traffic-sources' },
                        analytics.trafficSources.slice(0, 10).map((source, idx) => React.createElement('div', { key: idx, className: 'traffic-source' },
                            React.createElement('span', { className: 'source-name' }, source[0]),
                            React.createElement('span', { className: 'source-value' }, formatNumber(source[1]))
                        ))
                    ) : React.createElement('div', { className: 'loading' }, 'No traffic data')
                ),

                React.createElement('div', { className: 'card' },
                    React.createElement('h2', null, '📱 Devices'),
                    analytics.devices?.length ? React.createElement('div', { className: 'devices' },
                        analytics.devices.map((device, idx) => React.createElement('div', { key: idx, className: 'device-item' },
                            React.createElement('span', { className: 'device-name' }, device[0]),
                            React.createElement('span', { className: 'device-value' }, formatNumber(device[1]))
                        ))
                    ) : React.createElement('div', { className: 'loading' }, 'No device data')
                )
            )
        )
    }

    const renderTopVideos = () => {
        if (!analytics?.topVideos?.length) {
            return React.createElement('div', { className: 'loading' }, 'No top videos data')
        }

        return React.createElement('div', { className: 'videos-grid' },
            analytics.topVideos.map((video, idx) => React.createElement('div', { key: idx, className: 'video-card' },
                video.thumbnails?.default && React.createElement('img', {
                    src: video.thumbnails.default.url,
                    alt: video.title,
                    className: 'video-thumb'
                }),
                React.createElement('div', { className: 'video-info' },
                    React.createElement('h3', { className: 'video-title' }, video.title),
                    React.createElement('div', { className: 'video-meta' },
                        React.createElement('span', null, '👁️ ', formatNumber(video.views)),
                        React.createElement('span', null, '⏱️ ', formatDuration(video.watchTime)),
                        React.createElement('span', null, '📊 ', video.avgViewPercentage ? video.avgViewPercentage.toFixed(1) + '%' : 'N/A')
                    )
                )
            ))
        )
    }

    const renderDemographics = () => {
        if (!analytics?.demographics?.length) {
            return React.createElement('div', { className: 'loading' }, 'No demographics data')
        }

        return React.createElement('div', { className: 'demographics-grid' },
            analytics.demographics.map((demo, idx) => React.createElement('div', { key: idx, className: 'demo-card' },
                React.createElement('div', { className: 'demo-label' }, `${demo[0]} - ${demo[1]}`),
                React.createElement('div', { className: 'demo-value' }, (demo[2] * 100).toFixed(1) + '%')
            ))
        )
    }

    // Prepare analytics summary for AI Generator
    const prepareAnalyticsForAI = () => {
        if (!analytics) return null

        const topShorts = analytics.topVideos
            ?.filter(v => v.duration && v.duration < 60)
            ?.slice(0, 5)
            ?.map(v => v.title) || []

        const avgRetention = analytics.watchTime?.length
            ? Math.round(analytics.watchTime.reduce((sum, d) => sum + (d[2] || 0), 0) / analytics.watchTime.length)
            : 0

        const topTags = analytics.trafficSources
            ?.slice(0, 5)
            ?.map(s => s[0])
            .filter(t => t && !['Direct', 'External', 'YouTube search', 'Suggested videos', 'Browse features'].includes(t))
            || []

        return {
            topShorts,
            avgRetention,
            retentionPeaks: '3-5s, 15-20s',
            bestHookStyle: 'visual-first mystery',
            bestCTA: 'subscribe for more mysteries',
            bestVisualStyle: 'high contrast dark mystery',
            topTitlePatterns: ['Mystery of...', 'Secret of...', 'Hidden...', 'Ancient...', 'Lost...'],
            topTags,
            channelTitle: channel?.title || 'Lensa Arkana'
        }
    }

    const copyAnalyticsForAI = () => {
        const aiData = prepareAnalyticsForAI()
        if (!aiData) return

        navigator.clipboard.writeText(JSON.stringify(aiData, null, 2))
            .then(() => alert('Analytics copied! Paste into AI Generator → Analytics Context'))
            .catch(() => alert('Failed to copy'))
    }

    if (!authenticated) {
        return React.createElement('div', null,
            React.createElement(Head, null,
                React.createElement('title', null, 'YouTube Analytics - Connect Your Channel'),
                React.createElement('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1' })
            ),
            React.createElement('header', { className: 'header' },
                React.createElement('div', { className: 'container' },
                    React.createElement('nav', { className: 'nav', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' } },
                        React.createElement('div', { style: { display: 'flex', gap: '20px', alignItems: 'center' } },
                            React.createElement('a', { href: '/', className: 'nav-link', style: { color: 'rgba(255,255,255,0.9)', textDecoration: 'none', fontWeight: 500 } }, '🎯 Keyword Research'),
                            React.createElement('a', { href: '/analytics', className: 'nav-link', style: { color: 'white', textDecoration: 'none', fontWeight: 600, fontSize: '1.2rem' } }, '📊 Analytics'),
                            React.createElement('a', { href: '/ai-generator', className: 'nav-link', style: { color: 'rgba(255,255,255,0.9)', textDecoration: 'none', fontWeight: 500 } }, '🤖 AI Generator'),
                            React.createElement('a', { href: '/video-analysis', className: 'nav-link', style: { color: 'rgba(255,255,255,0.9)', textDecoration: 'none', fontWeight: 500 } }, '🔍 Video Analysis')
                        )
                    ),
                    React.createElement('h1', null, '📊 YouTube Analytics'),
                    React.createElement('p', null, 'Connect your YouTube channel to view detailed analytics')
                )
            ),
            React.createElement('main', { className: 'container' },
                React.createElement('div', { className: 'card', style: { textAlign: 'center', padding: '60px 20px' } },
                    React.createElement('div', { style: { fontSize: '4rem', marginBottom: '20px' } }, '📊'),
                    React.createElement('h2', null, 'Connect Your YouTube Channel'),
                    React.createElement('p', { style: { marginBottom: '30px', color: '#666' } }, 'Authorize access to view your channel analytics, top videos, audience demographics, and more.'),
                    React.createElement('button', { className: 'btn', onClick: handleAuth, style: { width: 'auto', minWidth: '250px' } }, '🔗 Connect YouTube Channel')
                )
            )
        )
    }

    return React.createElement('div', null,
        React.createElement(Head, null,
            React.createElement('title', null, channel?.title ? `${channel.title} - YouTube Analytics` : 'YouTube Analytics'),
            React.createElement('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1' })
        ),

        React.createElement('header', { className: 'header' },
            React.createElement('div', { className: 'container' },
                React.createElement('nav', { className: 'nav', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' } },
                    React.createElement('div', { style: { display: 'flex', gap: '20px', alignItems: 'center' } },
                        React.createElement('a', { href: '/', className: 'nav-link', style: { color: 'rgba(255,255,255,0.9)', textDecoration: 'none', fontWeight: 500 } }, '🎯 Keyword Research'),
                        React.createElement('a', { href: '/analytics', className: 'nav-link', style: { color: 'white', textDecoration: 'none', fontWeight: 600, fontSize: '1.2rem' } }, '📊 Analytics'),
                        React.createElement('a', { href: '/ai-generator', className: 'nav-link', style: { color: 'rgba(255,255,255,0.9)', textDecoration: 'none', fontWeight: 500 } }, '🤖 AI Generator'),
                        React.createElement('a', { href: '/video-analysis', className: 'nav-link', style: { color: 'rgba(255,255,255,0.9)', textDecoration: 'none', fontWeight: 500 } }, '🔍 Video Analysis')
                    )
                ),
                React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' } },
                    channel?.thumbnails?.medium && React.createElement('img', {
                        src: channel.thumbnails.medium.url,
                        alt: channel.title,
                        style: { width: '60px', height: '60px', borderRadius: '50%' }
                    }),
                    React.createElement('div', null,
                        React.createElement('h1', { style: { margin: 0 } }, channel?.title || 'YouTube Analytics'),
                        React.createElement('p', { style: { margin: '5px 0 0', opacity: 0.9 } }, `${formatNumber(channel?.stats?.subscriberCount)} subscribers • ${formatNumber(channel?.stats?.viewCount)} total views`)
                    )
                )
            )
        ),

        React.createElement('main', { className: 'container' },
            React.createElement('div', { className: 'card', style: { marginBottom: '20px' } },
                React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' } },
                    React.createElement('div', { className: 'tabs' },
                        React.createElement('button', { className: `tab ${activeTab === 'overview' ? 'active' : ''}`, onClick: () => setActiveTab('overview') }, '📊 Overview'),
                        React.createElement('button', { className: `tab ${activeTab === 'videos' ? 'active' : ''}`, onClick: () => setActiveTab('videos') }, '🎬 Top Videos'),
                        React.createElement('button', { className: `tab ${activeTab === 'demographics' ? 'active' : ''}`, onClick: () => setActiveTab('demographics') }, '👥 Demographics')
                    ),
                    React.createElement('select', {
                        value: dateRange,
                        onChange: (e) => { setDateRange(e.target.value); fetchAnalytics(accessToken, refreshToken) },
                        style: { padding: '8px 16px', borderRadius: '8px', border: '2px solid #e0e0e0', background: 'white' }
                    },
                        React.createElement('option', { value: '7d' }, 'Last 7 Days'),
                        React.createElement('option', { value: '30d' }, 'Last 30 Days'),
                        React.createElement('option', { value: '90d' }, 'Last 90 Days'),
                        React.createElement('option', { value: '365d' }, 'Last Year')
                    ),
                    React.createElement('button', {
                        className: 'btn',
                        onClick: copyAnalyticsForAI,
                        style: { background: '#10b981', marginLeft: '10px' }
                    }, '📋 Copy Analytics for AI Generator')
                )
            ),

            error && React.createElement('div', { className: 'error' }, '⚠️ ', error),

            loading ? React.createElement('div', { className: 'loading' }, 'Loading analytics...') : React.createElement(React.Fragment, null,
                activeTab === 'overview' && renderOverview(),
                activeTab === 'videos' && React.createElement('div', { className: 'card' },
                    React.createElement('h2', null, '🎬 Top Performing Videos'),
                    renderTopVideos()
                ),
                activeTab === 'demographics' && React.createElement('div', { className: 'card' },
                    React.createElement('h2', null, '👥 Audience Demographics'),
                    renderDemographics()
                )
            )
        )
    )
}