import fs from 'fs';
import path from 'path';
import { PREDEFINED_AGENTS } from '../src/lib/agents';

const TARGET_DIR = path.resolve('./src/lib/agents_data');

if (!fs.existsSync(TARGET_DIR)) {
  fs.mkdirSync(TARGET_DIR, { recursive: true });
}

console.log(`Dumping ${PREDEFINED_AGENTS.length} agents...`);

for (const agent of PREDEFINED_AGENTS) {
  let avatarType = 'normal';
  if (agent.avatar.includes('welfare')) avatarType = 'welfare';
  else if (agent.avatar.includes('high_suppression')) avatarType = 'high_suppression';
  else if (agent.avatar.includes('high_openness')) avatarType = 'high_openness';
  else if (agent.avatar.includes('anime_illustration')) avatarType = 'anime';

  const folderName = `${agent.realName}_${agent.id}_${avatarType}`;
  const folderPath = path.join(TARGET_DIR, folderName);

  if (!fs.existsSync(folderPath)) {
    fs.mkdirSync(folderPath, { recursive: true });
  }

  fs.writeFileSync(path.join(folderPath, 'meta.json'), JSON.stringify(agent, null, 2));
}

// Generate an aggregated file for faster loading in the frontend
fs.writeFileSync(path.join(TARGET_DIR, 'all_agents.json'), JSON.stringify(PREDEFINED_AGENTS, null, 2));

// Generate a lightweight index for UI/Filtering (only ID, Name, Gender, Age, Avatar)
const indexData = PREDEFINED_AGENTS.map(a => ({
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

console.log('Successfully dumped all agents, all_agents.json, and agents_index.json.');
