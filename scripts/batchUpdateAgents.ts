import fs from 'fs';
import path from 'path';

const TARGET_DIR = path.resolve('./src/lib/agents_data');

/**
 * 批量更新脚本：
 * 该脚本会遍历 agents_data 下所有的 meta.json 文件，
 * 你可以在 transform 函数中定义更新逻辑。
 */

async function batchUpdate() {
  const folders = fs.readdirSync(TARGET_DIR);
  let updatedCount = 0;

  console.log(`Checking ${folders.length} agent folders...`);

  for (const folder of folders) {
    const filePath = path.join(TARGET_DIR, folder, 'meta.json');
    if (fs.existsSync(filePath)) {
      try {
        const content = fs.readFileSync(filePath, 'utf-8');
        const agent = JSON.parse(content);

        // --- 在这里定义你的更新逻辑 ---
        // 示例：给所有 35 岁以上的女性增加一个特殊的标签
        /*
        if (agent.gender === 'female' && agent.age >= 35) {
          if (!agent.traits.includes('成熟包容')) {
            agent.traits.push('成熟包容');
          }
        }
        */
        // ----------------------------

        fs.writeFileSync(filePath, JSON.stringify(agent, null, 2));
        updatedCount++;
      } catch (err) {
        console.error(`Error processing ${filePath}:`, err);
      }
    }
  }

  console.log(`Batch update complete. ${updatedCount} agents processed.`);
}

batchUpdate();
