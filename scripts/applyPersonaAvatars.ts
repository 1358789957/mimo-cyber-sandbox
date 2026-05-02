import fs from 'fs';
import path from 'path';

const AVATARS_ROOT = path.resolve('./public/avatars');
const AGENTS_DATA_DIR = path.resolve('./src/lib/agents_data');

interface AgentMeta {
  id: string;
  name: string;
  gender: string;
  age: number;
  avatar: string;
  selfPresentation: any;
  [key: string]: any;
}

function getImagesFromFolder(folderName: string) {
  const folderPath = path.join(AVATARS_ROOT, folderName);
  if (!fs.existsSync(folderPath)) return [];
  return fs.readdirSync(folderPath).filter(f => /\.(jpg|jpeg|png|webp|bmp)$/i.test(f)).map(f => `/avatars/${folderName}/${f}`);
}

async function assignAvatars() {
  console.log("Scanning avatar folders...");
  
  const sexyPool = getImagesFromFolder('1_Sexy_Hot');
  const cutePool = getImagesFromFolder('2_Cute_Pure_Female');
  const insPool = getImagesFromFolder('4_Atmosphere_INS');
  
  // Also try to find some Chinese named folders if they exist
  // (In the environment, names might be encoded, but we can try common ones)
  const allFolders = fs.readdirSync(AVATARS_ROOT, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name);
    
  console.log(`Found pools: Sexy(${sexyPool.length}), Cute(${cutePool.length}), INS(${insPool.length})`);

  const agentFolders = fs.readdirSync(AGENTS_DATA_DIR).filter(f => f.includes('_agent_'));
  console.log(`Processing ${agentFolders.length} agents...`);

  let assignedCount = 0;
  let sexyIdx = 0, cuteIdx = 0, insIdx = 0;

  for (const folder of agentFolders) {
    const metaPath = path.join(AGENTS_DATA_DIR, folder, 'meta.json');
    if (!fs.existsSync(metaPath)) continue;

    const meta: AgentMeta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
    const sp = meta.selfPresentation || {};

    let chosenAvatar = '';

    // Priority 1: Sexy/Hot (Openness > 0.7)
    if (sp.opennessIndex > 0.7 && sexyPool.length > 0) {
      chosenAvatar = sexyPool[sexyIdx % sexyPool.length];
      sexyIdx++;
    } 
    // Priority 2: Cute/Pure (Softness > 0.6 or age < 24)
    else if ((sp.softnessLevel > 0.6 || meta.age < 24) && cutePool.length > 0) {
      chosenAvatar = cutePool[cuteIdx % cutePool.length];
      cuteIdx++;
    }
    // Priority 3: INS/Atmosphere (Aesthetic > 0.7)
    else if (sp.aestheticLevel > 0.7 && insPool.length > 0) {
      chosenAvatar = insPool[insIdx % insPool.length];
      insIdx++;
    }

    if (chosenAvatar) {
      meta.avatar = chosenAvatar;
      fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2));
      assignedCount++;
    }
  }

  console.log(`Successfully assigned ${assignedCount} new avatars!`);
  console.log("Remember to run dumpAgents.ts or update the index to sync changes to the frontend.");
}

assignAvatars();
