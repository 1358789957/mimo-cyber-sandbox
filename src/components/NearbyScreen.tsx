import { useState, useMemo } from 'react';
import { useStore } from '../store';
import { PREDEFINED_AGENTS } from '../lib/agents';
import { generateInitialState } from '../lib/gemini';
import { MapPin } from 'lucide-react';
import BotProfileModal from './BotProfileModal';

export default function NearbyScreen() {
  const { profile, addContact, contacts } = useStore();
  const [selectedAgent, setSelectedAgent] = useState<any>(null);
  
  // Find agents with the same location as user, limit to 30
  const nearbyAgentsList = useMemo(() => {
    if (!profile.location || profile.location === '未知') return [];
    
    const matches = PREDEFINED_AGENTS.filter(a => a.location === profile.location);
    const shuffled = matches.sort(() => Math.random() - 0.5);
    
    const uniqueAvatars = new Set();
    const uniqueList: any[] = [];
    
    for (const a of shuffled) {
      if (!uniqueAvatars.has(a.avatar)) {
        uniqueAvatars.add(a.avatar);
        uniqueList.push({
          ...a,
          id: `nearby_${uniqueList.length}_${Date.now()}`,
          messages: [],
          hasUnread: false,
          distance: (Math.random() * 5 + 0.1).toFixed(1) + 'km',
          ...generateInitialState()
        });
      }
      if (uniqueList.length >= 30) break;
    }
    
    return uniqueList;
  }, [profile.location]);

  const nearbyAgents = useMemo(() => {
    return nearbyAgentsList.map((a) => ({
      ...a,
      isAdded: contacts.some(c => c.name === a.name && c.avatar === a.avatar)
    }));
  }, [nearbyAgentsList, contacts]);

  const handleAdd = (agent: any) => {
    if (agent.isAdded) return;
    const { isAdded, id: _, ...agentData } = agent;
    const newContact = {
      ...agentData,
      id: Math.random().toString(36).substring(7),
      messages: [],
      hasUnread: false,
    };
    addContact(newContact as any);
  };

  return (
    <div className="w-full h-full bg-[#000814] flex flex-col relative overflow-hidden">
      {/* Decorative Background */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(20,184,166,0.1),transparent_50%)]" />
      
      <div className="h-[64px] shrink-0 flex items-center px-6 bg-black/40 backdrop-blur-xl border-b border-white/5 relative z-10">
        <h1 className="text-xl font-black text-white tracking-tight">附近的人</h1>
        <div className="ml-auto flex items-center gap-2">
          <span className="w-2 h-2 bg-teal-500 rounded-full animate-pulse" />
          <span className="text-[10px] text-teal-500 font-bold uppercase tracking-widest">探测中</span>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto relative z-10 p-4">
        {!profile.location || profile.location === '未知' ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-500 text-center gap-4">
            <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-2">
              <MapPin size={40} className="text-slate-700" />
            </div>
            <div>
              <p className="text-lg font-bold text-white">未知坐标</p>
              <p className="text-sm text-slate-500 mt-1">请先在设置中点亮你的所在地区</p>
            </div>
          </div>
        ) : nearbyAgents.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-500 text-center gap-4">
             <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center">
              <MapPin size={40} className="text-slate-700" />
            </div>
            <p className="text-lg font-bold text-white">暂无脉冲信号</p>
          </div>
        ) : (
          <div className="space-y-3 pb-20">
            {nearbyAgents.map((agent: any) => (
              <div 
                key={agent.id} 
                className="group flex items-center p-4 bg-white/5 hover:bg-white/10 backdrop-blur-md border border-white/5 rounded-3xl transition-all cursor-pointer"
                onClick={() => setSelectedAgent(agent)}
              >
                <div className="relative">
                  <img src={agent.avatar} alt="avatar" className="w-[56px] h-[56px] rounded-2xl object-cover shadow-2xl transition-transform group-hover:scale-105" />
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-teal-500 border-2 border-black rounded-full" />
                </div>
                
                <div className="ml-4 flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-white truncate">{agent.name}</h3>
                    <span className="text-[10px] font-bold text-teal-500/70 bg-teal-500/10 px-2 py-0.5 rounded-full">{agent.distance}</span>
                  </div>
                  <p className="text-[13px] text-slate-400 truncate mt-1">{agent.bio}</p>
                </div>
                
                <button 
                  onClick={(e) => { e.stopPropagation(); handleAdd(agent); }}
                  disabled={agent.isAdded}
                  className={`ml-4 shrink-0 px-5 py-2 rounded-2xl text-[12px] font-black tracking-tight transition-all ${
                    agent.isAdded 
                      ? 'bg-white/5 text-slate-600 border border-white/5' 
                      : 'bg-teal-500 text-white shadow-lg shadow-teal-500/20 hover:bg-teal-400 hover:scale-105 active:scale-95'
                  }`}
                >
                  {agent.isAdded ? '已在列表' : '打招呼'}
                </button>
              </div>
            ))}
            <div className="text-center py-8">
              <span className="text-[10px] text-slate-700 font-bold uppercase tracking-[0.3em]">—— 信号边界 ——</span>
            </div>
          </div>
        )}
      </div>

      {selectedAgent && (
        <BotProfileModal contact={selectedAgent} onClose={() => setSelectedAgent(null)} />
      )}
    </div>
  );
}
