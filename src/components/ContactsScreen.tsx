import React, { useState } from 'react';
import { useStore, Contact } from '../store';
import { format } from 'date-fns';
import { Trash2, Search, MoreVertical, MessageCircle } from 'lucide-react';
import ChatScreen from './ChatScreen';

export default function ContactsScreen({ isDesktop }: { isDesktop?: boolean }) {
  const { contacts, removeContact, clearAllContacts, selectedContactId, setSelectedContactId } = useStore();
  
  const activeChat = contacts.find(c => c.id === selectedContactId) || null;

  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    onConfirm: () => void;
  }>({ isOpen: false, title: '', onConfirm: () => {} });

  const handleClearAll = () => {
    setConfirmDialog({
      isOpen: true,
      title: '确定要清空所有聊天记录吗？',
      onConfirm: () => {
        clearAllContacts();
        setSelectedContactId(null);
        setConfirmDialog({ isOpen: false, title: '', onConfirm: () => {} });
      }
    });
  };

  return (
    <div className="flex h-full w-full bg-[#1a1c20] text-slate-200 overflow-hidden">
      {/* List Pane */}
      <div className="w-[320px] border-r border-white/5 flex flex-col bg-[#111317]">
        <div className="p-4 pt-8 flex items-center justify-between border-b border-white/5">
           <h2 className="text-xl font-bold">消息</h2>
           <button onClick={handleClearAll} className="text-slate-500 hover:text-red-400 transition-colors">
             <Trash2 size={18} />
           </button>
        </div>
        
        <div className="p-3">
          <div className="relative">
             <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
             <input 
               type="text" 
               placeholder="搜索联系人..." 
               className="w-full bg-white/5 border-none rounded-lg py-2 pl-9 pr-3 text-sm focus:ring-1 focus:ring-teal-500/50 outline-none transition-all"
             />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {contacts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-600 px-6 text-center">
              <span className="text-3xl mb-4">🌊</span>
              <p className="text-sm">海内存知己，天涯若比邻。</p>
            </div>
          ) : (
            contacts.map(c => {
              const messages = c.messages || [];
              const lastMsg = messages[messages.length - 1];
              const isToday = lastMsg && new Date(lastMsg.timestamp).toDateString() === new Date().toDateString();
              const timeStr = lastMsg ? format(lastMsg.timestamp, isToday ? 'HH:mm' : 'MM-dd') : '';
              const isActive = selectedContactId === c.id;

              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedContactId(c.id)}
                  className={`w-full p-4 flex items-center gap-3 transition-all hover:bg-white/5 relative ${isActive ? 'bg-teal-500/10' : ''}`}
                >
                  {isActive && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-teal-500 rounded-r-full shadow-lg shadow-teal-500/50" />}
                  
                  <div className="relative shrink-0">
                    <img src={c.avatar} className="w-12 h-12 rounded-xl object-cover shadow-md" />
                    {c.hasUnread && (
                      <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-[#111317]"></span>
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0 text-left">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-[15px] truncate">{c.name}</span>
                      <span className="text-[11px] text-slate-500">{timeStr}</span>
                    </div>
                    <p className="text-[13px] text-slate-500 truncate">{lastMsg?.text || '暂无消息'}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Chat Pane */}
      <div className="flex-1 relative bg-[#0f1115]">
        {activeChat ? (
          <ChatScreen 
            key={activeChat.id}
            contact={activeChat} 
            onBack={() => setSelectedContactId(null)} 
            isDesktop={true}
          />
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-slate-700">
             <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-4">
                <MessageCircle size={40} />
             </div>
             <p className="text-lg font-medium">选择一位好友开始聊天</p>
          </div>
        )}
      </div>

      {/* Global Confirm Dialog */}
      {confirmDialog.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#1a1c20] border border-white/10 rounded-2xl w-full max-w-[320px] overflow-hidden shadow-2xl scale-in animate-in duration-200">
            <div className="p-8 text-center text-slate-200 font-medium">
              {confirmDialog.title}
            </div>
            <div className="flex p-4 gap-3 border-t border-white/5">
              <button 
                onClick={() => setConfirmDialog({ isOpen: false, title: '', onConfirm: () => {} })}
                className="flex-1 py-2 rounded-xl bg-white/5 text-slate-400 hover:text-white transition-colors"
              >
                取消
              </button>
              <button 
                onClick={confirmDialog.onConfirm}
                className="flex-1 py-2 rounded-xl bg-red-500 text-white font-medium hover:bg-red-600 transition-colors shadow-lg shadow-red-500/20"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
