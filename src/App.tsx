import { useState, ReactNode, useEffect } from 'react';
import { Compass, MessageCircle, User, MapPin, Settings, Info } from 'lucide-react';
import { cn } from './lib/constants';
import HomeScreen from './components/HomeScreen';
import ContactsScreen from './components/ContactsScreen';
import ProfileScreen from './components/ProfileScreen';
import NearbyScreen from './components/NearbyScreen';
import { useStore } from './store';
import { HIGH_OPENNESS_AVATARS } from './lib/localAvatars';

export default function App() {
  const { contacts, addContact, removeContact, activeTab, setActiveTab, apiKey, apiBaseUrl, apiModel } = useStore();

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    // 强制清理历史遗留的不合规数据（哪怕它保存在了用户的本地缓存里）
    contacts.forEach(c => {
      if (c.id === 'exclusive_welfare_01' || c.name.includes('小野猫')) {
        removeContact(c.id);
      }
    });
  }, [contacts, removeContact]);

  useEffect(() => {
    // 真实时间流激活引擎 (Time-Aware Push Engine)
    const interval = setInterval(async () => {
      if (!apiKey) return;
      const currentContacts = useStore.getState().contacts;
      const currentHour = new Date().getHours();
      
      for (const contact of currentContacts) {
        if (contact.status === 'blocked') continue;
        
        // 要求表面好感度至少达到 50 分才会主动发消息
        const replyCount = contact.replyCount || 0;
        const uiScore = replyCount >= 15 ? 41 + Math.floor((replyCount - 15) / 5) : 0;
        if (uiScore < 50) continue;

        if (contact.hasUnread) continue; // Already waiting for user reply
        if (contact.id === 'system_dev') continue;
        
        let prob = 0.00; 
        
        const isNight = currentHour >= 23 || currentHour <= 4;
        const isStudent = contact.age <= 22;
        const isOfficeWorker = contact.age >= 23 && contact.age <= 30;
        
        if (isStudent && isNight) prob = 0.05; // 5% per minute
        if (isOfficeWorker && (currentHour >= 20 && currentHour <= 23)) prob = 0.03;
        if (contact.opennessIndex && contact.opennessIndex > 0.8 && isNight) prob = 0.10; // High openness night
        if ((contact.interestInUser || 0) > 0.8) prob += 0.05; // High interest
        
        // Window of low probability (morning/afternoon)
        if (currentHour >= 7 && currentHour <= 18) prob = Math.max(0.001, prob * 0.1);

        if (Math.random() < prob) {
          // Trigger!
          try {
            console.log(`[Time-Aware Push Engine] Triggered for ${contact.name}`);
            const m = await import('./lib/gemini');
            const res = await m.generateProactiveMessage(contact, apiKey, { apiKey, apiBaseUrl, apiModel });
            if (res.messages && res.messages.length > 0) {
              const text = res.messages[0];
              const newMessage = {
                id: 'msg_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9),
                senderId: contact.id,
                text,
                timestamp: Date.now()
              };
              useStore.getState().updateContact(contact.id, {
                 messages: [...contact.messages, newMessage],
                 hasUnread: true
              });
              
              if ('Notification' in window && Notification.permission === 'granted') {
                new Notification(contact.name, { body: text, icon: contact.avatar });
              }
            }
          } catch (e) {
            console.error("Failed to generate proactive message", e);
          }
        }
      }
    }, 60000); // Check every minute

    return () => clearInterval(interval);
  }, [apiKey, apiBaseUrl, apiModel]);



  return (
    <div className="flex h-screen w-full bg-[#0a0a0a] text-slate-200 overflow-hidden font-sans select-none">
      {/* Native-style Sidebar */}
      <aside className="w-[72px] bg-[#1a1a1a]/80 backdrop-blur-xl border-r border-white/5 flex flex-col items-center py-8 z-50 shrink-0">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-400 to-blue-500 mb-10 flex items-center justify-center shadow-lg shadow-teal-500/20">
          <Compass size={28} className="text-white" />
        </div>
        
        <div className="flex-1 flex flex-col gap-6">
          <SideNavItem 
            icon={<Compass size={24} />} 
            isActive={activeTab === 'home'} 
            onClick={() => setActiveTab('home')} 
            label="发现"
          />
          <SideNavItem 
            icon={<MapPin size={24} />} 
            isActive={activeTab === 'nearby'} 
            onClick={() => setActiveTab('nearby')} 
            label="附近"
          />
          <SideNavItem 
            icon={<MessageCircle size={24} />} 
            isActive={activeTab === 'contacts'} 
            onClick={() => setActiveTab('contacts')} 
            label="消息"
          />
          <SideNavItem 
            icon={<User size={24} />} 
            isActive={activeTab === 'profile'} 
            onClick={() => setActiveTab('profile')} 
            label="个人"
          />
        </div>

        <div className="mt-auto flex flex-col gap-6">
           <button 
             onClick={() => setActiveTab('profile')}
             className={cn(
               "transition-colors",
               activeTab === 'profile' ? "text-teal-400" : "text-slate-500 hover:text-white"
             )}
           >
             <Settings size={22} />
           </button>
           <button className="text-slate-500 hover:text-white transition-colors"><Info size={22} /></button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 relative overflow-hidden bg-[#0f1115]">
        {activeTab === 'home' && <HomeScreen isDesktop />}
        {activeTab === 'nearby' && <NearbyScreen isDesktop />}
        {activeTab === 'contacts' && <ContactsScreen isDesktop />}
        {activeTab === 'profile' && <ProfileScreen isDesktop />}
      </main>
    </div>
  );
}

function SideNavItem({ icon, isActive, onClick, label }: { icon: ReactNode, isActive: boolean, onClick: () => void, label: string }) {
  return (
    <div className="group relative flex items-center justify-center">
      <button 
        onClick={onClick}
        className={cn(
          "w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 relative z-10",
          isActive ? "bg-teal-500 text-white shadow-lg shadow-teal-500/40" : "text-slate-400 hover:bg-white/10 hover:text-slate-200"
        )}
      >
        {icon}
      </button>
      
      {/* Active Indicator */}
      {isActive && (
        <div className="absolute -left-1 w-1.5 h-6 bg-teal-500 rounded-r-full" />
      )}

      {/* Tooltip */}
      <div className="absolute left-16 px-2 py-1 bg-slate-800 text-white text-[12px] rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-[100] shadow-xl">
        {label}
      </div>
    </div>
  );
}


