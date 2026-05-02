import { PREDEFINED_AGENTS } from '../agents';

// This is the centralized pool of 2,000 distinct agents
export const agentsPool = PREDEFINED_AGENTS;
export const getAgentById = (id: string) => agentsPool.find(a => a.id === id);
export const getRandomAgent = () => agentsPool[Math.floor(Math.random() * agentsPool.length)];
