const fs = require('fs');
const path = require('path');

// Mock SeededRandom to match the one in agents.ts for consistency
class SeededRandom {
  constructor(seed) { this.seed = seed; }
  next() {
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }
}

const agentsDir = path.join(__dirname, 'src', 'lib', 'agents_data');

if (!fs.existsSync(agentsDir)) {
  fs.mkdirSync(agentsDir, { recursive: true });
}

console.log('Generating 2000 agent folders...');

for (let i = 1; i <= 2000; i++) {
  const agentName = `Agent_${i}`;
  const agentPath = path.join(agentsDir, agentName);
  
  if (!fs.existsSync(agentPath)) {
    fs.mkdirSync(agentPath);
  }
  
  const meta = {
    id: `agent_${i}`,
    index: i,
    status: 'pre_generated',
    generatedAt: new Date().toISOString()
  };
  
  fs.writeFileSync(path.join(agentPath, 'meta.json'), JSON.stringify(meta, null, 2));
}

console.log('Successfully created 2000 agent folders in src/lib/agents_data');
