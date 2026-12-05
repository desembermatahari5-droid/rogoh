const fs = require('fs');
const path = require('path');

const SKILL_DIR = path.join(process.cwd(), 'skill');


/**
 * Load all available skills from the skill directory with auto-extracted keywords
 * @returns {Object} Map of skill name to skill content + metadata
 */
function loadAllSkills() {
    const skills = {};

    if (!fs.existsSync(SKILL_DIR)) {
        console.warn('Skill directory not found:', SKILL_DIR);
        return skills;
    }

    const skillFolders = fs.readdirSync(SKILL_DIR, { withFileTypes: true })
        .filter(dirent => dirent.isDirectory())
        .map(dirent => dirent.name);

    for (const folder of skillFolders) {
        const folderPath = path.join(SKILL_DIR, folder);

        // Check for skills subdirectory (Canva style)
        const skillsPath = path.join(folderPath, 'skills');
        if (fs.existsSync(skillsPath)) {
            const skillNames = fs.readdirSync(skillsPath, { withFileTypes: true })
                .filter(dirent => dirent.isDirectory())
                .map(dirent => dirent.name);

            for (const skillName of skillNames) {
                const skillPath = path.join(skillsPath, skillName, 'SKILL.md');
                if (fs.existsSync(skillPath)) {
                    const content = fs.readFileSync(skillPath, 'utf-8');
                    skills[skillName] = {
                        name: skillName,
                        folder: folder,
                        content: content,
                        fullPath: skillPath,
                        keywords: extractSkillKeywords(content, skillName)
                    };
                }
            }
        }

        // Check for direct skill in folder (Youtube analytics studio style)
        const directSkillPath = path.join(folderPath, 'SKILL.md');
        if (fs.existsSync(directSkillPath)) {
            const content = fs.readFileSync(directSkillPath, 'utf-8');
            const skillName = folder;
            skills[skillName] = {
                name: skillName,
                folder: folder,
                content: content,
                fullPath: directSkillPath,
                keywords: extractSkillKeywords(content, skillName)
            };
        }

        // Check for skills in .claude-plugin or other subdirectories
        const subdirs = fs.readdirSync(folderPath, { withFileTypes: true })
            .filter(dirent => dirent.isDirectory() && dirent.name !== 'skills' && dirent.name !== 'assets' && dirent.name !== 'inactive-skills' && dirent.name !== 'references' && dirent.name !== 'scripts')
            .map(dirent => dirent.name);

        for (const subdir of subdirs) {
            const subdirPath = path.join(folderPath, subdir);
            const skillPath = path.join(subdirPath, 'SKILL.md');
            if (fs.existsSync(skillPath)) {
                const content = fs.readFileSync(skillPath, 'utf-8');
                const skillName = subdir;
                skills[skillName] = {
                    name: skillName,
                    folder: folder,
                    content: content,
                    fullPath: skillPath,
                    keywords: extractSkillKeywords(content, skillName)
                };
            }
        }
    }

    return skills;
}

/**
 * Get skill content by name
 * @param {string} skillName - Name of the skill to load
 * @returns {string|null} Skill content or null if not found
 */
function getSkill(skillName) {
    const skills = loadAllSkills();
    return skills[skillName]?.content || null;
}

/**
 * Get all skill names
 * @returns {string[]} Array of skill names
 */
function getSkillNames() {
    const skills = loadAllSkills();
    return Object.keys(skills);
}

/**
 * Get skills relevant to a specific topic/niche using auto-extracted primary keywords only
 * @param {string} topic - The topic to find relevant skills for
 * @param {string} niche - The niche/channel context
 * @returns {Object} Relevant skills with their content
 */
function getRelevantSkills(topic, niche) {
    const skills = loadAllSkills();
    const relevant = {};

    // Keywords to match skills - from topic and niche
    const topicLower = topic.toLowerCase();
    const nicheLower = niche.toLowerCase();

    // Combine topic and niche for matching
    const searchText = `${topicLower} ${nicheLower}`;
    const searchWords = searchText.split(/[\s,.-]+/).filter(w => w.length > 2);
    const searchWordSet = new Set(searchWords);

    // Stop words to filter from skill name components
    const stopWords = new Set(['for', 'the', 'and', 'with', 'from', 'to', 'in', 'on', 'at', 'by', 'of', 'a', 'an', 'or', 'as', 'is', 'it', 'be', 'do', 'go', 'get', 'make', 'canva']);

    for (const [skillName, skill] of Object.entries(skills)) {
        const skillKeywords = skill.keywords || { primary: [], secondary: [], all: [] };
        const primaryKeywords = skillKeywords.primary || [];

        // Also include skill name (folder name) as matchable keywords
        // Convert kebab-case to words, filter stop words: "canva-resize-for-social-media" -> ["resize", "social", "media"]
        const skillNameWords = skillName.toLowerCase().split(/[-_]/).filter(w => w.length > 2 && !stopWords.has(w));
        const skillNameWithoutPrefix = skillNameWords.join(' '); // e.g., "resize social media" without "canva" and stop words
        const skillNameFullPhrase = skillName.toLowerCase().split(/[-_]/).filter(w => w.length > 2).join(' '); // e.g., "canva resize for social media"

        // Match primary keywords AND skill name phrases:
        // - Exact match: keyword === search word
        // - Compound keyword match: ALL components of keyword found in search words
        //   e.g., keyword="instagram-post" matches if both "instagram" AND "post" in search words
        // - Search text contains keyword as phrase (with hyphens/spaces)
        // - Skill name phrase (filtered) as phrase
        // - Full skill name phrase as phrase
        let matchCount = 0;

        // Combine primary keywords with skill name phrases (NOT individual components)
        const allMatchTerms = [
            ...primaryKeywords,
            skillNameWithoutPrefix,
            skillNameFullPhrase
        ].filter(Boolean);

        for (const kw of allMatchTerms) {
            const kwLower = kw.toLowerCase();

            // 1. Exact match with any search word
            if (searchWordSet.has(kwLower)) {
                matchCount++;
                continue;
            }

            // 2. Compound keyword: check if ALL components are in search words
            if (kwLower.includes('-') || kwLower.includes('_') || kwLower.includes(' ')) {
                const components = kwLower.split(/[-_\s]/).filter(c => c.length > 0);
                const allComponentsFound = components.every(comp => searchWordSet.has(comp));
                if (allComponentsFound && components.length > 1) {
                    matchCount++;
                    continue;
                }
            }

            // 3. Keyword appears in search text as phrase (with flexible separators)
            // e.g., keyword="instagram-post" matches search text containing "instagram post" or "instagram-post"
            const kwAsPhrase = kwLower.replace(/-/g, ' ').replace(/_/g, ' ');
            const kwAsHyphen = kwLower.replace(/\s+/g, '-');
            if (searchText.includes(kwAsPhrase) || searchText.includes(kwAsHyphen)) {
                matchCount++;
                continue;
            }
        }

        // Need at least 1 primary keyword match
        if (matchCount >= 1) {
            relevant[skillName] = skill;
        }
    }

    // Fallback: if no skills matched but we have YouTube-related content, include core YouTube skills
    if (Object.keys(relevant).length === 0) {
        const youtubeTerms = ['youtube', 'channel', 'video', 'shorts', 'script', 'naskah', 'hook', 'thumbnail', 'title', 'tags', 'description', 'seo', 'monetisasi', 'analytics', 'retention', 'subscriber', 'views', 'history', 'mystery', 'indonesia', 'sejarah', 'misteri'];
        const isYouTubeRelated = youtubeTerms.some(term => searchText.includes(term));

        if (isYouTubeRelated) {
            if (skills['youtube-analytics-studio']) relevant['youtube-analytics-studio'] = skills['youtube-analytics-studio'];
            if (skills['shorts-studio']) relevant['shorts-studio'] = skills['shorts-studio'];
        }
    }

    return relevant;
}

/**
 * Format skills for inclusion in AI prompt
 * @param {Object} skills - Skills object from getRelevantSkills
 * @returns {string} Formatted skill content for prompt
 */
function formatSkillsForPrompt(skills) {
    if (!skills || Object.keys(skills).length === 0) {
        return '';
    }

    let formatted = '\n\n=== RELEVANT SKILLS / PLUGINS ===\n';
    formatted += 'The following skills/plugins are available and relevant to this task. Use their methodologies and frameworks:\n\n';

    for (const [name, skill] of Object.entries(skills)) {
        formatted += `--- SKILL: ${name} (from ${skill.folder}) ---\n`;
        // Include first 3000 chars of skill content to avoid token limits
        const content = skill.content.length > 3000 ? skill.content.substring(0, 3000) + '\n... [truncated]' : skill.content;
        formatted += content + '\n\n';
    }

    return formatted;
}

/**
 * Extract keywords from skill content for auto-detection
 * Uses ONLY unique identifiers per skill (no generic description words)
 * @param {string} content - Skill markdown content
 * @param {string} skillName - Skill name
 * @returns {Object} Object with primaryKeywords (unique identifiers only)
 */
function extractSkillKeywords(content, skillName) {
    const primaryKeywords = new Set();

    // Specific unique identifiers per skill type - ONLY these are used for matching
    // Must be highly specific to each skill to avoid false positives
    // Format: skill-specific compound terms that won't match generic search words
    const uniqueIdentifiers = {
        'canva-create-flyer': ['flyer', 'single-page', 'paper-size', 'brief', 'print-ready'],
        'canva-instagram-post': ['instagram-post', 'instagram-stories', 'instagram-carousels'],
        'canva-resize-for-social-media': ['resize-variants', 'channel-ready', 'platform-specific-versions'],
        'canva-brand-check': ['brand-check', 'brand-kit', 'palette', 'fonts', 'logo-misuse', 'tone', 'brand-checker'],
        'canva-bulk-create': ['bulk-create', 'tabular', 'csv', 'per-row', 'autofill'],
        'canva-autofill': ['autofill', 'populate', 'template-fields', 'field-schema', 'map'],
        'canva-edit-design': ['edit-design', 'replace', 'reformat', 'line-height', 'alignment'],
        'canva-design-feedback': ['design-feedback', 'visual-hierarchy', 'copy-messaging', 'accessibility'],
        'canva-implement-feedback': ['implement-feedback', 'comment-threads', 'synthesises', 'reviewers'],
        'canva-product-ad': ['product-ad', 'ecommerce', 'shopify', 'csv', 'spreadsheet'],
        'canva-cli': ['canva-cli', 'canva-rest-api', 'canva-programmatic', 'canva-local-files', 'canva-workflows'],
        'canva-agent-guide': ['canva-agent-guide', 'canva-mcp', 'canva-discover', 'canva-multi-step'],
        'youtube-analytics-studio': ['youtube-analytics', 'local-api', 'endpoint', 'diagnosis', 'retention', 'traffic-source', 'audience', 'revenue', 'sync'],
        'shorts-studio': ['shorts-studio', 'produksi', 'end-to-end', 'peran', 'riset-konten', 'penulis-naskah', 'storyboard', 'pengisi-suara', 'narator-editor', 'manager-youtube', '100-variasi', 'bank-hook', 'tiru-gaya'],
        'code-review-skill': ['code-review', 'pull-request', 'architecture-review', 'security-review', 'performance-review'],
        'ffmpeg-command': ['ffmpeg', 'transcoding', 'trimming', 'concatenating', 'filters', 'overlaying'],
        'hyperflow-agents-skill': ['hyperflow-agents', 'validated', 'lightweight-model', 'primary-role', 'general-role', 'delegate', 'workflow', 'automation'],
        'hyperflow-crash': ['hyperflow-crash', 'pinned-pr', 'git-diff', 'evidence-backed', 'root-cause'],
        'hyperflow-plan': ['hyperflow-plan', 'consequential-decisions', 'approved-workflow', 'unslop', 'workflow', 'planning'],
        'hyperflow-smash': ['hyperflow-smash', 'isolated-tasks', 'scoped-repair', 'minimal-diff', 'repair', 'debugging'],
        'motion-reel': ['motion-reel', 'showreel', 'three.js', 'synthesized', 'frame-exact']
    };

    if (uniqueIdentifiers[skillName]) {
        uniqueIdentifiers[skillName].forEach(kw => primaryKeywords.add(kw.toLowerCase()));
    }

    // Filter out very short or common words
    const stopWords = new Set(['the', 'and', 'for', 'with', 'from', 'this', 'that', 'you', 'your', 'are', 'use', 'using', 'skill', 'plugin', 'tool', 'create', 'make', 'build', 'get', 'set', 'add', 'remove', 'update', 'delete', 'list', 'show', 'find', 'search', 'filter', 'sort', 'order', 'by', 'in', 'on', 'at', 'to', 'of', 'a', 'an', 'is', 'it', 'be', 'as', 'or', 'if', 'then', 'else', 'when', 'where', 'how', 'what', 'why', 'who', 'which', 'will', 'can', 'could', 'should', 'would', 'may', 'might', 'must', 'shall', 'do', 'does', 'did', 'done', 'been', 'being', 'have', 'has', 'had', 'having', 'description', 'script', 'design', 'user', 'users', 'need', 'needs', 'work', 'works', 'working', 'based', 'using', 'via', 'through', 'into', 'onto', 'upon', 'within', 'without', 'across', 'between', 'among', 'during', 'before', 'after', 'above', 'below', 'under', 'over', 'again', 'further', 'then', 'once', 'here', 'there', 'where', 'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more', 'most', 'other', 'some', 'such', 'only', 'own', 'same', 'than', 'too', 'very', 'just', 'now', 'also', 'even', 'still', 'back', 'well', 'way', 'ways', 'new', 'old', 'first', 'last', 'next', 'previous', 'current', 'latest', 'early', 'late', 'high', 'low', 'long', 'short', 'large', 'small', 'big', 'little', 'good', 'bad', 'best', 'worst', 'better', 'worse', 'right', 'wrong', 'true', 'false', 'yes', 'no', 'maybe', 'always', 'never', 'often', 'sometimes', 'rarely', 'usually', 'generally', 'typically', 'normally', 'commonly', 'frequently', 'occasionally', 'seldom', 'hardly', 'barely', 'scarcely', 'social', 'media', 'post', 'edit', 'check', 'brand', 'design', 'feedback', 'implement', 'resize', 'create', 'bulk', 'product', 'ad', 'guide', 'agent', 'instagram', 'flyer', 'video', 'channel', 'analytics', 'youtube', 'shorts', 'studio', 'code', 'review', 'command', 'hyperflow', 'motion', 'reel']);

    const filteredPrimary = Array.from(primaryKeywords).filter(k => k.length > 2 && !stopWords.has(k));

    return {
        primary: filteredPrimary,
        secondary: [],
        all: filteredPrimary
    };
}

module.exports = {
    loadAllSkills,
    getSkill,
    getSkillNames,
    getRelevantSkills,
    formatSkillsForPrompt
};