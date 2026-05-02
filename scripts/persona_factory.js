import fs from 'fs';
import path from 'path';
import https from 'https';

/**
 * Persona Factory Orchestrator
 * This script automates the Weaver (Generation) -> Compiler (Compression) pipeline.
 */

const API_KEY = "sk-5172611f673148eaa53d2e34b242274f";
const BASE_URL = "api.deepseek.com";
const MODEL = "deepseek-v4-flash";

const OUTPUT_DIR = "C:\\Users\\Administrator\\Desktop\\工作\\agents_factory";

// Prompts from your Apps
const WEAVER_SYSTEM = `你是一个高级角色扮演系统的核心前端层：【人格生成器 (Persona Generator)】。
你的任务是根据用户提供的关键词、性格描述或简单概念，生成一份详尽、立体、富有深度的「静态底层完整人生档案 (Full Profile)」。
输出 Markdown 格式档案，包含：身份核心、心理底层、性格多面性、记忆索引、行为循环、防泄露指南。`;

const COMPILER_SYSTEM = `你是一个高级角色扮演系统的核心中间层：【人格编译器 (Persona Compiler)】。
你的任务是将一份极度复杂的「静态底层完整人生档案 (Full Profile)」，压缩并提取成一份高密度的「轻量化运行卡片 (Runtime Card)」。
严格输出 JSON 结构。包含：persona_base, self_misjudgments, unspoken_thoughts, behavior_loops, thresholds, language_pattern, core_need, core_fear, never_do。`;

async function callDeepSeek(messages, jsonMode = false) {
    const body = JSON.stringify({
        model: MODEL,
        messages,
        response_format: jsonMode ? { type: "json_object" } : { type: "text" }
    });

    return new Promise((resolve, reject) => {
        const req = https.request({
            hostname: BASE_URL,
            path: '/chat/completions',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_KEY}`,
                'Content-Length': Buffer.byteLength(body)
            }
        }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const result = JSON.parse(data);
                    if (result.error) reject(result.error);
                    else resolve(result.choices[0].message.content);
                } catch (e) {
                    reject(new Error("JSON Parse Error: " + data.substring(0, 500)));
                }
            });
        });
        req.on('error', reject);
        req.write(body);
        req.end();
    });
}

async function processPersona(name, concept) {
    const folder = path.join(OUTPUT_DIR, name);
    if (!fs.existsSync(folder)) fs.mkdirSync(folder, { recursive: true });

    console.log(`[1/2] [${name}] Weaver is weaving profile...`);
    const profileMd = await callDeepSeek([
        { role: "system", content: WEAVER_SYSTEM },
        { role: "user", content: concept }
    ]);
    fs.writeFileSync(path.join(folder, "profile.md"), profileMd, 'utf8');

    console.log(`[2/2] [${name}] Compiler is compressing into card...`);
    const runtimeCardJson = await callDeepSeek([
        { role: "system", content: COMPILER_SYSTEM },
        { role: "user", content: profileMd }
    ], true);
    fs.writeFileSync(path.join(folder, "runtime_card.json"), runtimeCardJson, 'utf8');

    console.log(`[DONE] [${name}] Factory run completed.`);
}

async function runFactory(seeds) {
    if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    
    console.log(`=== PERSONA FACTORY STARTING (Batch Size: ${seeds.length}) ===`);
    for (const seed of seeds) {
        try {
            await processPersona(seed.name, seed.concept);
        } catch (e) {
            console.error(`[ERROR] [${seed.name}] Failed:`, e.message);
        }
    }
    console.log(`=== ALL TASKS COMPLETED ===`);
}

// Example usage
const batch = [
    { name: "赵菀", concept: "26岁，杭州电商运营，伪装高冷的犬儒主义者，极度缺爱。" },
    // 你可以在这里继续添加新的人工催化种子
];

const inputPath = process.argv[2];
if (inputPath && fs.existsSync(inputPath)) {
    const externalBatch = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
    runFactory(externalBatch);
} else {
    runFactory(batch);
}
