const googleTrends = require('google-trends-api')

export default async function handler(req, res) {
    const { keywords, timeRange, geo } = req.query

    if (!keywords) {
        return res.status(400).json({ error: 'Keywords parameter is required' })
    }

    let keywordList
    try {
        keywordList = JSON.parse(keywords)
    } catch (e) {
        return res.status(400).json({ error: 'Invalid keywords format' })
    }

    if (!Array.isArray(keywordList) || keywordList.length === 0) {
        return res.status(400).json({ error: 'Keywords must be a non-empty array' })
    }

    if (keywordList.length > 5) {
        keywordList = keywordList.slice(0, 5)
    }

    try {
        const [interestOverTime, relatedTopics, relatedQueries] = await Promise.all([
            fetchInterestOverTime(keywordList, timeRange, geo),
            fetchRelatedTopics(keywordList[0], timeRange, geo),
            fetchRelatedQueries(keywordList[0], timeRange, geo)
        ])

        const processedKeywords = keywordList.map((keyword, idx) => {
            const timelineData = interestOverTime[idx]?.timelineData || []
            const values = timelineData.map(d => d.value || 0).filter(v => v > 0)
            const avgInterest = values.length > 0
                ? Math.round(values.reduce((a, b) => a + b, 0) / values.length)
                : 0

            let trendDirection = 'Stable'
            if (values.length >= 2) {
                const recent = values.slice(-Math.min(7, values.length))
                const older = values.slice(0, Math.min(7, values.length))
                const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length
                const olderAvg = older.reduce((a, b) => a + b, 0) / older.length
                const change = ((recentAvg - olderAvg) / olderAvg) * 100

                if (change > 15) trendDirection = '📈 Rising'
                else if (change < -15) trendDirection = '📉 Falling'
                else trendDirection = '➡️ Stable'
            }

            return {
                keyword,
                avgInterest,
                trendDirection,
                competition: estimateCompetition(avgInterest),
                timelineData
            }
        })

        const allRelatedTopics = [
            ...(relatedTopics.rising || []).map(t => ({ ...t, type: 'RISING' })),
            ...(relatedTopics.top || []).map(t => ({ ...t, type: 'TOP' }))
        ].slice(0, 20)

        const allRelatedQueries = [
            ...(relatedQueries.rising || []).map(q => ({ ...q, type: 'RISING' })),
            ...(relatedQueries.top || []).map(q => ({ ...q, type: 'TOP' }))
        ].slice(0, 20)

        res.status(200).json({
            default: {
                trends: processedKeywords,
                relatedTopics: allRelatedTopics,
                relatedQueries: allRelatedQueries,
                interestOverTime: interestOverTime.map((item, idx) => ({
                    keyword: keywordList[idx],
                    timelineData: item.timelineData || []
                }))
            }
        })
    } catch (error) {
        console.error('Google Trends API Error:', error)

        if (error.message?.includes('429') || error.message?.includes('rate limit')) {
            return res.status(429).json({ error: 'Rate limited by Google Trends. Please wait a moment and try again.' })
        }

        res.status(500).json({ error: 'Failed to fetch trends data. Please try again.' })
    }
}

async function fetchInterestOverTime(keywords, timeRange, geo) {
    const promises = keywords.map(keyword =>
        googleTrends.interestOverTime({
            keyword,
            startTime: getStartTime(timeRange),
            geo: geo === 'worldwide' ? '' : geo,
        }).then(data => JSON.parse(data))
    )

    return Promise.all(promises)
}

async function fetchRelatedTopics(keyword, timeRange, geo) {
    try {
        const data = await googleTrends.relatedTopics({
            keyword,
            startTime: getStartTime(timeRange),
            geo: geo === 'worldwide' ? '' : geo,
        })
        return JSON.parse(data)
    } catch (e) {
        return { rising: [], top: [] }
    }
}

async function fetchRelatedQueries(keyword, timeRange, geo) {
    try {
        const data = await googleTrends.relatedQueries({
            keyword,
            startTime: getStartTime(timeRange),
            geo: geo === 'worldwide' ? '' : geo,
        })
        return JSON.parse(data)
    } catch (e) {
        return { rising: [], top: [] }
    }
}

function getStartTime(timeRange) {
    const now = new Date()
    switch (timeRange) {
        case 'now 1-H': return new Date(now.getTime() - 60 * 60 * 1000)
        case 'now 4-H': return new Date(now.getTime() - 4 * 60 * 60 * 1000)
        case 'now 1-d': return new Date(now.getTime() - 24 * 60 * 60 * 1000)
        case 'now 7-d': return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        case 'today 1-m': return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
        case 'today 3-m': return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
        case 'today 12-m': return new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000)
        case 'today 5-y': return new Date(now.getTime() - 5 * 365 * 24 * 60 * 60 * 1000)
        default: return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    }
}

function estimateCompetition(avgInterest) {
    if (avgInterest >= 75) return 'High'
    if (avgInterest >= 40) return 'Medium'
    if (avgInterest >= 15) return 'Low'
    return 'Very Low'
}