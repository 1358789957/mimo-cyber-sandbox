import fs from 'fs';
import path from 'path';

const AGENTS_DATA_DIR = path.resolve('./src/lib/agents_data');
const TARGET_DIR = path.resolve('./src/lib/agents_data');

async function syncIndex() {
  const folders = fs.readdirSync(AGENTS_DATA_DIR).filter(f => f.includes('_agent_'));
  console.log(`Syncing ${folders.length} agents from disk...`);

  const allAgents = [];
  
  for (const folder of folders) {
    const metaPath = path.join(AGENTS_DATA_DIR, folder, 'meta.json');
    if (fs.existsSync(metaPath)) {
      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
      allAgents.push(meta);
    }
  }

  // Generate all_agents.json
  fs.writeFileSync(path.join(TARGET_DIR, 'all_agents.json'), JSON.stringify(allAgents, null, 2));

  // Generate agents_index.json (Full)
  const indexData = allAgents.map(a => ({
    id: a.id,
    name: a.name,
    gender: a.gender,
    age: a.age,
    avatar: a.avatar,
    occupation: a.occupation,
    location: a.location,
    traits: a.traits
  }));
  fs.writeFileSync(path.join(TARGET_DIR, 'agents_index.json'), JSON.stringify(indexData, null, 2));

  // Generate agents_index_lite.json (Only first 500 for UI performance)
  fs.writeFileSync(path.join(TARGET_DIR, 'agents_index_lite.json'), JSON.stringify(indexData.slice(0, 500), null, 2));

  console.log(`Successfully synced ${allAgents.length} agents. Created Full and Lite indexes.`);
}

syncIndex();
