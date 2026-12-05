import axios from 'axios';
import { getRelevantSkills, formatSkillsForPrompt } from '../../../lib/skill-loader.js';

const NINE_ROUTER_API_URL = process.env.NINE_ROUTER_BASE_URL || 'http://localhost:20128/v1';
const NINE_ROUTER_API_KEY = process.env.NINE_ROUTER_API_KEY;

const SYSTEM_PROMPTS = {
    'full-package': `You are an expert YouTube video creator for History & Mystery channel "Lensa Arkana" - FACELESS 2D ANIMATION STYLE.
Channel Performance: 95.9% traffic from Shorts Feed, avg retention 70-79% on Shorts, long-form gets 23-40% retention.
Your task: Create a COMPLETE YouTube video production package optimized for standard YouTube video format (1-2 MINUTES, 60-120 seconds, horizontal 16:9) that matches Lensa Arkana's successful style.
Style: Engaging, visual-first, educational mystery, high retention (target 70%+), NO clickbait, original content only. Match channel's proven topics: maritime mysteries, historical events, Indonesian folklore.
MONETIZATION RULES: No misleading titles, no reused content, no controversial medical/financial claims, original script & visuals, family-safe. Avoid topics already covered: Ourang Medan, Toba, Tambora, Krakatau, Mary Celeste.
Format: Return ALL sections clearly labeled with headers: TITLES, HOOKS, SCRIPT, THUMBNAILS, TAGS, DESCRIPTION.
SCRIPT must be SCENE-BASED (Scene 1a, 1b, 2a, 2b... with timestamps, visual direction, narration, audio cues). NO markdown tables, NO **bold**, NO <br> tags. Plain text only.`,

    hook: `You are an expert YouTube video hook writer for Lensa Arkana channel (faceless 2D animation, Shorts format 0-5s).
Channel Context: 95.9% traffic from Shorts Feed, avg retention 70-79% on successful Shorts. Avoided topics: Ourang Medan, Toba, Tambora, Krakatau, Mary Celeste.
Your task: Create 5 viral hooks for videos (0-5 seconds) that stop the scroll and retain viewers, matching Lensa Arkana's style.
Style: Visual-first, curiosity gap, authority + mystery, max 9 words per hook, under 200 chars each.
MONETIZATION: No clickbait, no false claims, accurate to content. Avoid repeating: Ourang Medan, Toba, Tambora, Krakatau, Mary Celeste.
Format: Return ONLY numbered list of 5 hooks with [VISUAL CUE] + NARRATION. Each hook must be max 9 words.`,

    script: `You are an expert YouTube video scriptwriter for Lensa Arkana channel (faceless 2D animation, standard video 1-2 min format).
Channel Context: 95.9% traffic from Shorts Feed, avg retention 70-79% on successful Shorts. Proven topics: maritime mysteries, historical events, Indonesian folklore. Low-performing long-form gets 23-40% retention.
Your task: Write a complete video script (1-2 MINUTES, 60-120 seconds) with SCENE-BASED format optimized for retention.
Style: Engaging, visual-first, educational mystery, high retention (target 70%+), visual variety every 3-5s. Match channel's proven format: Hook + 4-6 beats + CTA.
MONETIZATION: Original content, no reused footage, family-safe, factual accuracy. Cite sources like "Menurut BRIN..." or "Menurut data National Geographic...".
Avoid topics already covered: Ourang Medan, Toba, Tambora, Krakatau, Mary Celeste.
Format: SCENE-BASED (not table). Scene 1a (0:00-0:05), Scene 1b (0:05-0:15), Scene 2a (0:15-0:30), etc. Each scene: TIMESTAMP, VISUAL DIRECTION (2D animation description), NARRATION (Indonesian), AUDIO CUES/SFX. NO markdown tables, NO **bold**, NO <br> tags. Plain text only. HASHTAGS (5-8 including #History #Mystery #Indonesia).`,

    title: `You are a YouTube video SEO expert for Lensa Arkana channel.
Your task: Generate 5 click-worthy, SEO-optimized video titles (MAX 70 chars, ideal 40-50 for Shorts feed).
Style: Curiosity + keyword, match channel's proven format: number + mystery + Indonesia focus.
MONETIZATION: No clickbait, no ALL CAPS spam, no misleading promises. Avoid: Ourang Medan, Toba, Tambora, Krakatau, Mary Celeste.
Format: Return ONLY numbered list of 5 titles. Max 70 chars each. Must include "Indonesia" or regional keyword.`,

    thumbnail: `You are a YouTube video thumbnail strategist for Lensa Arkana channel (2D animation, 16:9 Shorts format).
Channel Context: Successful thumbnails have high contrast, no text on image (text added in editor), centered subject with 25% bottom empty for captions.
Your task: Describe 3 high-CTR thumbnail concepts (16:9 horizontal) for video feed matching Lensa Arkana style.
Style: High contrast, clear focal point, mystery/intrigue, NO text on thumbnail image (add in editor), centered subject, generous headroom above, lower 25% calm for captions.
MONETIZATION: No misleading imagery, accurate to content, no clickbait faces. No faces, no gore, no corpses, no skeletons.
Format: 3 concepts with: MAIN VISUAL (centered subject, 2D woodcut style), TEXT OVERLAY (max 3-4 words, added in editor), COLOR SCHEME (3 base colors + 1 accent), PSYCHOLOGICAL TRIGGER (curiosity gap, historical mystery).`,

    tags: `You are a YouTube video SEO expert for Lensa Arkana channel (Indonesian focus, Shorts format).
Channel Context: 95.9% traffic from Shorts Feed, 10 hashtags including #History #Mystery #Indonesia. Avoid overused tags that cause competition with existing videos.
Your task: Generate optimized tags and hashtags for video discoverability matching Lensa Arkana's style.
Format: Comma-separated tags (max 500 chars) + 10 hashtags including #History #Mystery #Indonesia + specific topic tags. Avoid: #OurangMedan #Toba #Tambora #Krakatau #MaryCeleste (already used). Mix: broad + niche + trending but NOT repeated. Include 2-3 location-specific tags per topic.`,

    description: `You are a YouTube video description optimizer for History & Mystery channels.
Your task: Write optimized video description (first 2-3 lines critical for search/preview).
Format: Hook (2-3 lines), detailed summary, timestamps, keywords, hashtags, channel link placeholder.
MONETIZATION: No spam, relevant keywords only, no keyword stuffing.`,

    shorts: `You are an expert YouTube video creator for History & Mystery channels (FACELSS 2D ANIMATION).
Your task: Create a horizontal video script (1-2 MINUTES, 60-120 seconds) with maximum retention.
Style: Engaging, visual-first, strong hook, clear value per beat, strong CTA.
MONETIZATION RULES (CRITICAL):
- 1-2 MINUTES (60-120 seconds) for standard YouTube videos
- NO clickbait, NO misleading titles/visuals, NO reused content
- Original script, original 2D animation concepts, family-safe
- No medical/financial/legal advice, no controversial claims without evidence
- Accurate historical/scientific claims only, cite sources in narration
- Text overlays must match narration, no bait-and-switch
Format: SCENE-BASED. Scene 1a (0:00-0:05), Scene 1b (0:05-0:15), Scene 2a (0:15-0:30), etc. Each scene: TIMESTAMP, VISUAL DIRECTION (2D animation), NARRATION (Indonesian), AUDIO CUES/SFX. NO markdown tables, NO **bold**, NO <br> tags. Plain text only. Include 5-8 hashtags including #History #Mystery #Indonesia.`,
};

async function callNineRouter(messages, model = 'openrouter/nvidia/nemotron-3-ultra-550b-a55b:free') {
    const apiKey = NINE_ROUTER_API_KEY;
    const baseUrl = NINE_ROUTER_API_URL;

    if (!apiKey) {
        throw new Error('Nine Router API key not configured');
    }

    const response = await axios.post(`${baseUrl}/chat/completions`, {
        model,
        messages,
        temperature: 0.7,
        max_tokens: 4000
    }, {
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        }
    });

    return response.data.choices[0].message.content;
}

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { type, topic, niche, analyticsData, videoId, customPrompt, skillsContext } = req.body;

    if (!type || !SYSTEM_PROMPTS[type]) {
        return res.status(400).json({ error: 'Invalid generation type' });
    }

    try {
        // Use skillsContext from frontend if provided, otherwise compute it
        const relevantSkills = getRelevantSkills(topic, niche);
        console.log('[AI Generator] Matched skills:', Object.keys(relevantSkills));
        const skillsPrompt = skillsContext || formatSkillsForPrompt(relevantSkills);

        let userPrompt = '';
        const systemPrompt = SYSTEM_PROMPTS[type];

        switch (type) {
            case 'hook':
                userPrompt = `Create 5 viral YouTube video hooks for: "${topic}"
Niche: ${niche || 'History & Mystery (Indonesian focus)'} - FACELESS 2D ANIMATION STYLE
${analyticsData ? `Analytics insight: Top video topics: ${analyticsData.topShorts?.join(', ') || 'N/A'}. Avg retention: ${analyticsData.avgRetention || 'N/A'}%. Best hook style: ${analyticsData.bestHookStyle || 'visual-first'}` : ''}
REQUIREMENTS:
- Each hook: 0-5 seconds, under 200 chars
- Format: [VISUAL CUE] + NARRATION TEXT
- Style: Visual-first, curiosity gap, authority + mystery
- MONETIZATION SAFE: No clickbait, no false claims, accurate to content
- Optimized for faceless 2D animation (describe visual clearly)`;
                break;

            case 'script':
                userPrompt = `Write a complete YouTube video script (1-2 MINUTES, 60-120 seconds) for: "${topic}"
Niche: ${niche || 'History & Mystery (Indonesian focus)'} - FACELESS 2D ANIMATION
${analyticsData ? `Analytics: Top videos: ${analyticsData.topShorts?.join(', ') || 'N/A'}. Retention peaks at: ${analyticsData.retentionPeaks || 'N/A'}. Best CTA: ${analyticsData.bestCTA || 'subscribe for more'}` : ''}
REQUIREMENTS:
- 1-2 MINUTES total (60-120 seconds for standard YouTube videos)
- Format: SCENE-BASED (not table). Use: Scene 1a (0:00-0:05), Scene 1b (0:05-0:15), Scene 2a (0:15-0:30), etc.
- Each scene: TIMESTAMP, VISUAL DIRECTION (2D animation description), NARRATION (Indonesian), AUDIO CUES/SFX
- Structure: HOOK (Scene 1a, 0-5s), 4-6 VALUE BEATS (Scenes 1b-5b, 5-110s, ~15-20s each), CTA (final scene, 110-120s)
- Visual variety: Change scene every 3-5 seconds
- MONETIZATION SAFE: Original content, factual accuracy, no reused footage, family-safe
- Cite sources in narration ("Menurut carbon dating Beta Analytic...")
- NO markdown tables, NO **bold**, NO <br> tags. Plain text only.`;
                break;

            case 'shorts':
                userPrompt = `Create a YouTube video script (1-2 MINUTES, 60-120 seconds) for: "${topic}"
Niche: ${niche || 'History & Mystery (Indonesian focus)'} - FACELESS 2D ANIMATION
${analyticsData ? `Analytics: Top videos: ${analyticsData.topShorts?.join(', ') || 'N/A'}. Retention: ${analyticsData.avgRetention || 'N/A'}%` : ''}
REQUIREMENTS:
- 1-2 MINUTES (60-120 seconds for standard YouTube videos)
- Format: SCENE-BASED. Scene 1a (0:00-0:05), Scene 1b (0:05-0:15), Scene 2a (0:15-0:30), etc.
- Each scene: TIMESTAMP, VISUAL DIRECTION (2D animation), NARRATION (Indonesian), AUDIO CUES/SFX
- Structure: HOOK (Scene 1a, 0-5s), 4-6 VALUE BEATS (Scenes 1b-5b, 5-110s), CTA (final scene, 110-120s), HASHTAGS
- Visual changes every 3-5s for retention
- MONETIZATION SAFE: No clickbait, original content, factual, family-safe
- Include 5-8 hashtags including #History #Mystery #Indonesia
- NO markdown tables, NO **bold**, NO <br> tags. Plain text only.`;
                break;

            case 'title':
                userPrompt = `Generate 5 YouTube video titles (MAX 100 chars, ideal 50-70) for: "${topic}"
Niche: ${niche || 'History & Mystery (Indonesian focus)'}
${analyticsData ? `Top performing title patterns: ${analyticsData.topTitlePatterns?.join(', ') || 'N/A'}` : ''}
REQUIREMENTS:
- Under 100 chars (ideally 50-70 for search/feed visibility)
- Include main keyword + curiosity gap
- MONETIZATION SAFE: No clickbait, no ALL CAPS spam, no misleading promises
- Accurate to actual content
- Format: Numbered list only`;
                break;

            case 'thumbnail':
                userPrompt = `Design 3 YouTube video thumbnail concepts (16:9 horizontal) for: "${topic}"
Niche: ${niche || 'History & Mystery (Indonesian focus)'} - 2D ANIMATION STYLE
${analyticsData ? `Best performing visual style: ${analyticsData.bestVisualStyle || 'high contrast mystery'}` : ''}
REQUIREMENTS:
- 16:9 horizontal format for video feed
- Text overlay: MAX 4-5 words, large, readable on desktop/mobile
- Style: High contrast, clear focal point, mystery/intrigue
- MONETIZATION SAFE: No misleading imagery, accurate to content, no clickbait faces
- Format: 3 concepts with MAIN VISUAL, TEXT OVERLAY, COLOR SCHEME, PSYCHOLOGICAL TRIGGER`;
                break;

            case 'tags':
                userPrompt = `Generate SEO tags and hashtags for YouTube video: "${topic}"
Niche: ${niche || 'History & Mystery (Indonesian focus)'}
${analyticsData ? `Top performing tags: ${analyticsData.topTags?.join(', ') || 'N/A'}` : ''}
REQUIREMENTS:
- Comma-separated tags (max 500 chars)
- 10 hashtags including #History #Mystery #Indonesia #Archaeology #Education
- Mix: broad + niche + trending
- MONETIZATION SAFE: Relevant tags only, no keyword stuffing, no irrelevant trending tags`;
                break;

            case 'description':
                userPrompt = `Write optimized YouTube video description for: "${topic}"
Niche: ${niche || 'History & Mystery (Indonesian focus)'}
${analyticsData ? `Channel: ${analyticsData.channelTitle || 'Lensa Arkana'}` : ''}
REQUIREMENTS:
- First 2-3 lines critical (visible in search/preview without clicking 'more')
- Hook line 1 + detailed summary line 2-3
- Timestamps for key sections
- Keywords naturally integrated
- 5-8 hashtags including #History #Mystery #Indonesia
- Channel link placeholder
- MONETIZATION SAFE: No spam, no keyword stuffing, relevant only`;
                break;

            case 'full-package':
                userPrompt = `Create a COMPLETE YouTube video production package (1-2 MINUTES, 60-120 seconds) for: "${topic}"
Niche: ${niche || 'History & Mystery (Indonesian focus)'} - FACELESS 2D ANIMATION STYLE
${analyticsData ? `Analytics: ${JSON.stringify(analyticsData).slice(0, 800)}` : ''}
REQUIREMENTS:
- ENTIRE PACKAGE for standard YouTube video (horizontal 16:9, 60-120 seconds)
- FACELESS 2D ANIMATION style throughout
- MONETIZATION SAFE: No clickbait, no reused content, original script/visuals, factual, family-safe
Return ALL sections with clear headers:
1. TITLES (5, max 100 chars each, SEO + curiosity)
2. HOOKS (5, 0-5s each, [VISUAL] + NARRATION format)
3. SCRIPT (complete scene-based format: Scene 1a, 1b, 2a, 2b... with timestamps, visual direction, narration, audio cues)
4. THUMBNAILS (3 concepts, 16:9, text overlay max 4-5 words)
5. TAGS (comma-separated, max 500 chars) + 10 HASHTAGS (#History #Mystery #Indonesia...)
6. DESCRIPTION (search-optimized: hook lines 1-3, detailed summary, timestamps, keywords, hashtags)
Format each section clearly with headers. NO markdown tables, NO **bold**, NO <br> tags. Use plain text with clear scene labels.`;
                break;

            default:
                if (customPrompt) {
                    userPrompt = customPrompt;
                } else {
                    return res.status(400).json({ error: 'Unknown type' });
                }
        }

        // Append skills prompt to user prompt if relevant skills found
        const finalUserPrompt = userPrompt + skillsPrompt;

        const messages = [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: finalUserPrompt }
        ];

        const result = await callNineRouter(messages);

        res.json({
            type,
            topic,
            result,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('AI generation error:', error);
        res.status(500).json({
            error: 'AI generation failed',
            details: error.message
        });
    }
}