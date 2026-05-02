import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Droplet, X, Loader2, Heart } from 'lucide-react';
import { useStore } from '../store';
import { generateBottleReply, generateRandomBottle } from '../lib/gemini';
import { cn, FEMALE_AVATARS } from '../lib/constants';
import { PREDEFINED_AGENTS, AgentBlueprint } from '../lib/agents';

interface HomeScreenProps {
  isDesktop?: boolean;
}

// Dynamic online count calculation based on real-world time patterns
function getDynamicOnlineCount() {
  const now = new Date();
  const hour = now.getHours();
  const day = now.getDay();
  // Simple weekend check (can be expanded to real holidays via API if needed)
  const isWeekend = day === 0 || day === 6;
  
  let baseCount = 0;
  
  // Late night (2 AM - 7 AM): Lowest activity
  if (hour >= 2 && hour < 7) {
    baseCount = isWeekend ? 1200 : 450;
  }
  // Morning Commute (7 AM - 10 AM): Spikes on workdays
  else if (hour >= 7 && hour < 10) {
    baseCount = isWeekend ? 1800 : 3500;
  }
  // Daytime (10 AM - 18 PM): Steady, higher on weekends
  else if (hour >= 10 && hour < 18) {
    baseCount = isWeekend ? 6500 : 2200;
  }
  // Prime Time (18 PM - 2 AM): Highest activity
  else {
    baseCount = isWeekend ? 9800 : 7500;
  }
  
  // Add 0-20% random fluctuation to the base
  return Math.floor(baseCount + Math.random() * (baseCount * 0.2));
}

// Module-level so online count persists across navigation
let _persistedOnlineCount = getDynamicOnlineCount();

export default function HomeScreen({ isDesktop }: HomeScreenProps) {
  const [isThrowing, setIsThrowing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [bottleMessage, setBottleMessage] = useState('');
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [onlineCount, setOnlineCount] = useState(_persistedOnlineCount);
  const [directMessageAgent, setDirectMessageAgent] = useState<AgentBlueprint | null>(null);
  const [dmText, setDmText] = useState('');

  const { 
    incrementBottlesThrown, 
    incrementBottlesPicked, 
    bottlesPicked, 
    bottlesThrown,
    addContact,
    addMessage
  } = useStore();

  useEffect(() => {
    const interval = 5000 + Math.random() * 3000;
    const timer = setInterval(() => {
      setOnlineCount(prev => {
        // Recalculate target to allow slow shifting when hour changes
        const target = getDynamicOnlineCount();
        const diff = target - prev;
        
        // Random walk that gently pulls towards the target
        const pullDirection = diff > 0 ? 1 : -1;
        const randomFluctuation = Math.floor(Math.random() * 40) - 20; // -20 to +20
        const step = Math.min(Math.abs(diff), Math.floor(Math.random() * 15)); // max 15 per tick
        
        const next = Math.max(100, prev + (step * pullDirection) + randomFluctuation);
        _persistedOnlineCount = next;
        return next;
      });
    }, interval);
    return () => clearInterval(timer);
  }, []);

  const handleThrowSubmit = () => {
    if (!bottleMessage.trim()) return;
    const msg = bottleMessage;
    setIsThrowing(false);
    setResultMessage('你的心愿已汇入星海～');
    incrementBottlesThrown();
    setBottleMessage('');

    const replyCount = 1 + Math.floor(Math.random() * 3); // 1-3 replies
    const availableBiases: ('interested' | 'random' | 'teasing_hesitant')[] = ['interested', 'interested', 'interested', 'random', 'teasing_hesitant'];
    
    for (let i = 0; i < replyCount; i++) {
      const delay = 3000 + Math.random() * 5000 + (i * 10000);
      const bias = availableBiases[Math.floor(Math.random() * availableBiases.length)];
       setTimeout(async () => {
         try {
           const state = useStore.getState();
           const { contact, initialMessages } = await generateBottleReply(msg, state.apiKey, state.profile.preference, state.profile.agePreference, bias, { apiKey: state.apiKey, apiBaseUrl: state.apiBaseUrl, apiModel: state.apiModel });
           addContact(contact);
           addMessage(contact.id, { id: Math.random().toString(36).substring(7), senderId: 'me', text: msg, timestamp: Date.now() - 60000 });
           initialMessages.forEach((reply, idx) => {
             addMessage(contact.id, { id: Math.random().toString(36).substring(7), senderId: contact.id, text: reply, timestamp: Date.now() + idx * 10 });
           });
           setResultMessage(`收到来自 ${contact.name} 的漂流瓶回复！`);
           setTimeout(() => setResultMessage(null), 4000);
         } catch(e) { console.error(e); }
       }, delay);
    }
    setTimeout(() => setResultMessage(null), 4000);
  };

  const handleSendDM = async () => {
    if (!dmText.trim() || !directMessageAgent) return;
    const msg = dmText;
    const agentData = directMessageAgent;
    setDirectMessageAgent(null);
    setDmText('');
    setResultMessage('消息已发送，等待对方回复...');
    
    try {
      const state = useStore.getState();
      const biases: ('interested' | 'uninterested' | 'random' | 'teasing_hesitant')[] = ['interested', 'random', 'teasing_hesitant'];
      const bias = biases[Math.floor(Math.random() * biases.length)];
      
      const { contact, initialMessages } = await generateBottleReply(msg, state.apiKey, state.profile.preference, state.profile.agePreference, bias);
      
      // Override the generated contact details with our pre-selected agent
      contact.name = agentData.name;
      contact.avatar = agentData.avatar;
      contact.age = agentData.age;
      contact.occupation = agentData.occupation;
      contact.traits = agentData.traits;
      contact.bio = agentData.bio;
      
      addContact(contact);
      addMessage(contact.id, { id: Math.random().toString(36).substring(7), senderId: 'me', text: msg, timestamp: Date.now() - 60000 });
      
      setTimeout(() => {
        initialMessages.forEach((reply, idx) => {
          addMessage(contact.id, { id: Math.random().toString(36).substring(7), senderId: contact.id, text: reply, timestamp: Date.now() + idx * 10 });
        });
        setResultMessage(`收到来自 ${contact.name} 的漂流瓶回复！`);
        setTimeout(() => setResultMessage(null), 4000);
      }, 3000 + Math.random() * 5000);
    } catch(e) { console.error(e); }
    
    setTimeout(() => setResultMessage(null), 4000);
  };

  const handlePickUp = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const state = useStore.getState();
      const { contact, initialMessages } = await generateRandomBottle(state.apiKey, state.profile.preference, state.profile.agePreference, { apiKey: state.apiKey, apiBaseUrl: state.apiBaseUrl, apiModel: state.apiModel });
      addContact(contact);
      initialMessages.forEach((reply, idx) => {
        addMessage(contact.id, { id: Math.random().toString(36).substring(7), senderId: contact.id, text: reply, timestamp: Date.now() + idx * 10 });
      });
      setLoading(false);
      incrementBottlesPicked();
      
      // Navigate to chat immediately
      const { setActiveTab, setSelectedContactId } = useStore.getState();
      setActiveTab('contacts');
      setSelectedContactId(contact.id);
    } catch (err: any) {
      setLoading(false);
      setResultMessage(`捞取失败: ${err.message || '网络波动'}`);
    }

    setTimeout(() => setResultMessage(null), 5000);
  };

  return (
    <div className="relative h-full w-full bg-[#0a0a0a] overflow-hidden flex flex-col items-center justify-center font-sans">
      <div className="absolute inset-0 bg-[#000814]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(20,184,166,0.08),transparent_70%)]" />
        <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" />
      </div>

      {/* 3D Avatar Planet - Denser and Larger */}
      <div className="relative w-full h-[650px] flex items-center justify-center">
         <div className="relative z-10 w-[500px] h-[500px]">
            <Real3DSphere onAvatarClick={(url) => {
              const agentTemplate = PREDEFINED_AGENTS[Math.floor(Math.random() * PREDEFINED_AGENTS.length)];
              setDirectMessageAgent({ ...agentTemplate, avatar: url });
            }} />
         </div>
         
         <div className="absolute z-20 flex flex-col items-center pointer-events-none">
            <motion.div 
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center"
            >
               <div className="w-28 h-24 rounded-full bg-teal-500/5 backdrop-blur-3xl border border-teal-500/20 flex items-center justify-center mb-6 shadow-2xl">
                  <Heart size={48} className="text-teal-400 animate-pulse drop-shadow-[0_0_15px_rgba(20,184,166,0.5)]" />
               </div>
               <div className="bg-black/70 backdrop-blur-2xl border border-white/10 px-10 py-4 rounded-3xl flex flex-col items-center pointer-events-auto shadow-2xl">
                  <div className="flex items-center gap-3 text-teal-300">
                    <span className="w-2 h-2 bg-teal-400 rounded-full animate-ping" />
                    <span className="text-5xl font-black tracking-tighter tabular-nums">{onlineCount.toLocaleString()}</span>
                  </div>
                  <span className="text-[11px] text-slate-500 uppercase tracking-[0.5em] font-bold mt-2">灵魂实时在线</span>
               </div>
            </motion.div>
         </div>
      </div>

      {/* Interaction Controls */}
      <div className="relative z-30 w-full max-w-xl px-6 flex flex-col items-center -mt-8">
        <div className="flex gap-12 w-full justify-center">
          <ControlButton 
            onClick={() => setIsThrowing(true)}
            label="投掷心愿"
            icon="✍️"
            sub="匿名分享此刻"
            color="bg-white/5 hover:bg-white/10 text-white"
          />
          <ControlButton 
            onClick={handlePickUp}
            isLoading={loading}
            label="捞取缘分"
            icon="🌊"
            sub="开启心动邂逅"
            color="bg-teal-500 hover:bg-teal-400 text-white shadow-3xl shadow-teal-500/40"
          />
        </div>

        <div className="mt-14 flex gap-16 text-[10px] text-slate-600 font-black uppercase tracking-[0.4em]">
           <div className="flex items-center gap-2">已漂流 <span className="text-slate-400">{bottlesThrown.toLocaleString()}</span> 次</div>
           <div className="flex items-center gap-2">已连接 <span className="text-slate-400">{bottlesPicked.toLocaleString()}</span> 位</div>
        </div>
      </div>

      {/* Throw Modal */}
      <AnimatePresence>
        {isThrowing && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 z-[100] bg-black/90 backdrop-blur-2xl flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 30, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.9, y: 30, opacity: 0 }}
              className="bg-[#0f1115] border border-white/10 rounded-[3rem] w-full max-w-xl p-12 shadow-2xl relative"
            >
              <button onClick={() => setIsThrowing(false)} className="absolute right-10 top-10 text-slate-500 hover:text-white transition-transform hover:rotate-90"><X size={32} /></button>
              <div className="flex items-center gap-5 mb-12">
                 <div className="w-16 h-14 bg-teal-500 rounded-3xl flex items-center justify-center shadow-lg shadow-teal-500/30">
                    <Droplet size={32} className="text-white" />
                 </div>
                 <div>
                    <h3 className="text-3xl font-black text-white tracking-tight">投掷心愿</h3>
                    <p className="text-slate-500 text-sm font-medium">写下你想说的话，随机传给世界上的某个人</p>
                 </div>
              </div>
              <textarea
                autoFocus value={bottleMessage} onChange={e => setBottleMessage(e.target.value)}
                placeholder="这一刻你想说些什么..."
                className="w-full h-56 p-10 bg-white/5 border border-white/10 focus:border-teal-500/50 rounded-[2.5rem] outline-none resize-none text-2xl text-slate-200 leading-relaxed transition-all placeholder:text-slate-700"
              />
              <button
                onClick={handleThrowSubmit} disabled={!bottleMessage.trim()}
                className="w-full mt-12 py-6 bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-white font-black text-2xl rounded-[2rem] shadow-3xl shadow-teal-500/20 transition-all hover:scale-[1.02] active:scale-95"
              >
                投向星海
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Direct Message Modal */}
      <AnimatePresence>
        {directMessageAgent && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 z-[100] bg-black/90 backdrop-blur-2xl flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 30, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.9, y: 30, opacity: 0 }}
              className="bg-[#0f1115] border border-white/10 rounded-[3rem] w-full max-w-sm p-8 shadow-2xl relative flex flex-col items-center"
            >
              <button onClick={() => setDirectMessageAgent(null)} className="absolute right-6 top-6 text-slate-500 hover:text-white transition-transform hover:rotate-90"><X size={24} /></button>
              
              <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white/10 mb-4 shadow-2xl">
                 <img src={directMessageAgent.avatar} className="w-full h-full object-cover" />
              </div>
              
              <h3 className="text-xl font-bold text-white mb-1">{directMessageAgent.name}</h3>
              <p className="text-slate-500 text-xs font-medium mb-6">正在向她发起搭讪...</p>
              
              <input
                autoFocus value={dmText} onChange={e => setDmText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSendDM()}
                placeholder="发句消息吸引她..."
                className="w-full bg-white/5 border border-white/10 focus:border-teal-500/50 rounded-2xl py-4 px-6 outline-none text-sm text-slate-200 transition-all placeholder:text-slate-600 mb-6"
              />
              
              <button
                onClick={handleSendDM} disabled={!dmText.trim()}
                className="w-full py-4 bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-white font-bold rounded-2xl shadow-xl shadow-teal-500/20 transition-all hover:scale-[1.02] active:scale-95"
              >
                发送
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Real3DSphere({ onAvatarClick }: { onAvatarClick?: (url: string) => void }) {
  const [rotation, setRotation] = useState({ x: 0, y: 0 });
  const points = useMemo(() => {
    const n = 120; // Full dense sphere
    const pts = [];
    const goldenRatio = (1 + Math.sqrt(5)) / 2;
    
    for (let i = 0; i < n; i++) {
      const phi = Math.acos(1 - 2 * (i + 0.5) / n);
      const theta = 2 * Math.PI * i / goldenRatio;
      
      pts.push({
        x: Math.cos(theta) * Math.sin(phi),
        y: Math.sin(theta) * Math.sin(phi),
        z: Math.cos(phi),
        url: FEMALE_AVATARS[i % FEMALE_AVATARS.length]
      });
    }
    return pts;
  }, [FEMALE_AVATARS.length]);

  useEffect(() => {
    let frame: number;
    let lastTime = performance.now();
    
    const animate = (currentTime: number) => {
      const deltaTime = currentTime - lastTime;
      lastTime = currentTime;
      
      setRotation(prev => ({
        x: prev.x + 0.00015 * deltaTime, // Uniform based on time
        y: prev.y + 0.0002 * deltaTime
      }));
      frame = requestAnimationFrame(animate);
    };
    
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  const rotatedPoints = useMemo(() => {
    return points.map(p => {
      // Rotate around Y axis
      const cosY = Math.cos(rotation.y);
      const sinY = Math.sin(rotation.y);
      let nx = p.x * cosY - p.z * sinY;
      let nz = p.x * sinY + p.z * cosY;
      
      // Rotate around X axis
      const cosX = Math.cos(rotation.x);
      const sinX = Math.sin(rotation.x);
      let ny = p.y * cosX - nz * sinX;
      nz = p.y * sinX + nz * cosX;

      return { ...p, nx, ny, nz };
    });
  }, [points, rotation]);

  return (
    <div className="w-full h-full relative cursor-grab active:cursor-grabbing" style={{ perspective: '1000px' }}>
      <motion.div 
        drag
        dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
        dragElastic={0.1}
        onDrag={(e, info) => {
          setRotation(prev => ({
            x: prev.x - info.delta.y * 0.005,
            y: prev.y + info.delta.x * 0.005
          }));
        }}
        className="w-full h-full relative"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {rotatedPoints.map((p, i) => {
          const scale = (p.nz + 2) / 3;
          const opacity = Math.max(0.1, (p.nz + 1.2) / 2.2);
          
          return (
            <div
              key={i}
              className="absolute left-1/2 top-1/2 w-16 h-16 -ml-8 -mt-8"
              style={{
                transform: `translate3d(${p.nx * 272}px, ${p.ny * 272}px, ${p.nz * 272}px) scale(${scale})`,
                zIndex: Math.floor(p.nz * 100),
                opacity: opacity,
                willChange: 'transform'
              }}
            >
               <div 
                 onClick={() => onAvatarClick && onAvatarClick(p.url)}
                 className="w-16 h-16 rounded-full border-2 border-white/20 overflow-hidden shadow-2xl relative group cursor-pointer hover:scale-[1.5] transition-all duration-300 bg-slate-800"
               >
                  <div 
                    className="w-full h-full bg-cover bg-center transition-all duration-500 grayscale-[0.2] group-hover:grayscale-0 group-hover:scale-110"
                    style={{ 
                      backgroundImage: `url(${p.url})`,
                    }} 
                  />
                  <div className="absolute inset-0 bg-teal-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
               </div>
            </div>
          );
        })}
      </motion.div>
    </div>
  );
}

function ControlButton({ label, sub, icon, onClick, color, isLoading }: any) {
  return (
    <button 
      onClick={onClick} disabled={isLoading}
      className={cn(
        "group flex-1 max-w-[280px] p-8 rounded-[2.5rem] transition-all duration-500 border border-white/5 flex flex-col items-center gap-3 relative overflow-hidden shadow-xl",
        color
      )}
    >
      <div className="text-4xl group-hover:scale-125 group-hover:-rotate-12 transition-transform duration-700 mb-2 drop-shadow-lg">
        {isLoading ? <Loader2 className="animate-spin text-white" size={40} /> : icon}
      </div>
      <div className="flex flex-col">
        <span className="font-black text-2xl tracking-tighter leading-none">{label}</span>
        <span className="text-[11px] opacity-40 uppercase tracking-[0.3em] font-bold mt-1">{sub}</span>
      </div>
      <div className="absolute inset-0 bg-gradient-to-tr from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
    </button>
  );
}
