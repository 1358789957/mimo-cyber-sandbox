import React, { useState, useEffect, useRef } from 'react';
import { useStore, Contact } from '../store';
import { ChevronLeft, Loader2, MoreHorizontal, Trash2, ImagePlus, Smile, Plus, Send, User, ShieldCheck, Heart, ThumbsUp, ThumbsDown, RefreshCcw } from 'lucide-react';
import { format } from 'date-fns';
import { generateChatReply, generateGodModeFeedback } from '../lib/gemini';
import { cn, AVATARS } from '../lib/constants';
import BotProfileModal from './BotProfileModal';
import { motion, AnimatePresence } from 'motion/react';
import { generateImage } from '../lib/image';

interface ChatScreenProps {
  contact: Contact;
  onBack: () => void;
  isDesktop?: boolean;
}

export default function ChatScreen({ contact: initialContact, onBack, isDesktop }: ChatScreenProps) {
  const { apiKey, imageApiKey, apiImageUrl, imageModel, contacts, addMessage, updateContact, profile, removeContact, updateMessageFeedback, removeLastAIResponse } = useStore();
  const contact = contacts.find(c => c.id === initialContact.id) || initialContact;
  
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isWaitingForApi, setIsWaitingForApi] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferAmount, setTransferAmount] = useState('');
  const [isSendingImage, setIsSendingImage] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isTuningMode, setIsTuningMode] = useState(false);
  const [devMessages, setDevMessages] = useState<{senderId: string, text: string}[]>([]);
  const [isDevTyping, setIsDevTyping] = useState(false);
  
  // Simulated Image States
  const [showImageModal, setShowImageModal] = useState(false);
  const [imageDesc, setImageDesc] = useState('');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const turnVersionRef = useRef(0);
  const quietTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const randBetween = (min: number, max: number) => min + Math.random() * (max - min);

  useEffect(() => {
    if (contact.hasUnread) {
      updateContact(contact.id, { hasUnread: false });
    }
  }, [contact.id]);

  const messages = contact.messages || [];

  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'instant' });
      isFirstRender.current = false;
    } else {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, isTyping]);

  const scheduleReply = (extraMsg?: any) => {
    if (isWaitingForApi || isTyping) {
      setIsTyping(false);
      turnVersionRef.current += 1;
    }
    if (quietTimerRef.current) clearTimeout(quietTimerRef.current);
    quietTimerRef.current = setTimeout(() => {
      startAgentReply();
    }, randBetween(800, 1800));
  };

  const handleSend = () => {
    if (!inputText.trim()) return;
    const textToSend = inputText;
    setInputText('');
    setShowEmojiPicker(false);

    const userMsg = {
      id: Math.random().toString(36).substring(7),
      senderId: 'me',
      text: textToSend,
      timestamp: Date.now()
    };
    addMessage(contact.id, userMsg);
    scheduleReply(userMsg);
  };

  const handleRegenerate = () => {
    if (isWaitingForApi || isTyping) return;
    
    // 1. Find last user message
    const lastUserMsg = [...contact.messages].reverse().find(m => m.senderId === 'me');
    if (!lastUserMsg) return;

    // 2. Remove last AI response
    removeLastAIResponse(contact.id);

    // 3. Trigger new reply
    scheduleReply(lastUserMsg);
  };

  const handleImageSend = () => {
    if (!imageDesc.trim()) return;
    const mockMsg = { 
      id: Math.random().toString(36).substring(7), 
      senderId: 'me', 
      text: `[发送了一张图片: ${imageDesc}]`, 
      timestamp: Date.now() 
    };
    addMessage(contact.id, mockMsg);
    scheduleReply(mockMsg);
    setShowImageModal(false);
    setImageDesc('');
  };

  const startAgentReply = async () => {
    turnVersionRef.current += 1;
    const myVersion = turnVersionRef.current;
    const stale = () => myVersion !== turnVersionRef.current;

    setIsWaitingForApi(true);
    await new Promise(r => setTimeout(r, randBetween(400, 1500)));
    if (stale()) { setIsWaitingForApi(false); return; }

    try {
      const currentContact = useStore.getState().contacts.find(c => c.id === contact.id) || contact;
      const freshestMessages = currentContact?.messages || [];
      const { apiBaseUrl, apiModel } = useStore.getState();
      const apiPromise = generateChatReply(currentContact, freshestMessages, apiKey, false, { apiKey, apiBaseUrl, apiModel });

      await new Promise(r => setTimeout(r, randBetween(600, 2200)));
      if (stale()) { setIsWaitingForApi(false); return; }

      setIsTyping(true);
      const response = await apiPromise;
      
      const oldReplyCount = currentContact.replyCount || 0;
      const newReplyCount = oldReplyCount + 1;
      let newStatus = currentContact.status;
      
      if (response.behavior === 'block' || response._stateUpdates?.relationshipStage === '决裂') {
         newStatus = 'blocked';
      }

      if (response._stateUpdates || newReplyCount > oldReplyCount || newStatus !== currentContact.status) {
        updateContact(contact.id, { 
          ...(response._stateUpdates || {}), 
          replyCount: newReplyCount,
          status: newStatus 
        });
      }
      
      const isMemoryTrigger = newReplyCount === 5 || newReplyCount === 10 || newReplyCount === 15 || (newReplyCount > 15 && (newReplyCount - 15) % 40 === 0);
      if (isMemoryTrigger) {
         import('../lib/gemini').then(m => m.extractAndSaveMemory(currentContact, freshestMessages, apiKey, { apiKey, apiBaseUrl, apiModel })).catch(console.error);
      }

      if (stale()) { setIsTyping(false); setIsWaitingForApi(false); return; }

      let splitReplies = response.messages || [];
      const behavior = response.behavior;
      if (splitReplies.length === 0) splitReplies = ['...'];

      if (behavior === 'seen_but_hesitate') {
        setIsTyping(false);
        await new Promise(r => setTimeout(r, randBetween(3000, 7000)));
        if (stale()) { setIsWaitingForApi(false); return; }
      } else if (behavior === 'occasional_reply') {
        await new Promise(r => setTimeout(r, randBetween(2000, 5000)));
        if (stale()) { setIsTyping(false); setIsWaitingForApi(false); return; }
      }

      for (let i = 0; i < splitReplies.length; i++) {
        const reply = splitReplies[i];
        setIsTyping(true);
        await new Promise(r => setTimeout(r, randBetween(1200, 3500)));
        if (stale()) { setIsTyping(false); setIsWaitingForApi(false); return; }

        setIsTyping(false);
        addMessage(contact.id, {
          id: Math.random().toString(36).substring(7),
          senderId: contact.id,
          text: reply,
          timestamp: Date.now()
        });

        if (i < splitReplies.length - 1) {
          await new Promise(r => setTimeout(r, randBetween(600, 1800)));
          if (stale()) { setIsWaitingForApi(false); return; }
        }
      }

      // Handle Image Generation Trigger (Temporarily Disabled for Beta)
      if (response.triggerImagePrompt) {
        console.log("Image generation temporarily disabled. Prompt was:", response.triggerImagePrompt);
      }


      // Handle New Dynamic Post Trigger
      if (response.triggerNewPost && response.triggerNewPost.content) {
        let postImageUrl = undefined;
        if (response.triggerNewPost.imagePrompt) {
          try {
            const keyToUse = imageApiKey || apiKey;
            postImageUrl = await generateImage(response.triggerNewPost.imagePrompt, keyToUse, apiImageUrl, imageModel);
          } catch (e) {
            console.error("Post image generation failed:", e);
          }
        }

        const newPost = {
          id: Math.random().toString(36).substring(7),
          content: response.triggerNewPost.content,
          image: postImageUrl,
          timestamp: Date.now()
        };

        // Add to contact's posts (at the beginning)
        updateContact(contact.id, {
          posts: [newPost, ...contact.posts]
        });
        
        console.log("Agent posted a new dynamic:", newPost);
      }
    } catch (e: any) {
      addMessage(contact.id, {
        id: Math.random().toString(36).substring(7),
        senderId: contact.id,
        text: "信号波动中... " + e.message,
        timestamp: Date.now()
      });
      setIsTyping(false);
    } finally {
      setIsWaitingForApi(false);
    }
  };

   const replyCount = contact.replyCount || 0;
   const stage = contact.relationshipStage || '陌生';
   
   const handleAwakeGodMode = () => {
      const devId = 'system_dev';
      if (!contacts.find(c => c.id === devId)) {
        useStore.getState().addContact({
          id: devId,
          name: '🤖 底层调教引擎',
          avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=godmode&backgroundColor=000000',
          gender: 'female',
          location: '硅基世界',
          traits: ['上帝视角', '无所不知', '绝对理性'],
          bio: '我是大模型本体，你可以和我直接对话来调试我的底层逻辑。',
          age: 999,
          occupation: '底层架构师',
          posts: [],
          messages: [],
          hasUnread: false,
          guardedness: 0,
          currentScene: '分析模式'
        });
      }
      useStore.getState().setActiveTab('contacts');
      useStore.getState().setSelectedContactId(devId);
      setShowMenu(false);
      onBack(); // Go back to contact list so the new selection is picked up
   };
   
   // --- Deterministic Favorability UI ---
   const isNumberStage = replyCount >= 15;
   const heartsCount = isNumberStage ? 1 : Math.floor(replyCount / 5);
   const score = isNumberStage ? 41 + Math.floor((replyCount - 15) / 5) : 0;

   const EMOJI_LIST = ["😂","🤣","😍","🥰","😘","😉","😏","🤔","😳","🥺","😭","😤","😡","🥵","🥶","🤯","🤮","🤭","🥱","😴","❤️","💔","🔥","✨","🌹","👀","👍","👎","🙏","🤝","💪","🎉","🌟","🌈","🌻","🌺","🍂","☕","🍻","🍺","🫦","💦","🍑","🍆","👅","🍒","🍌","🛌","🏩","⛓️","👙","🍔","🍕","🍰","🧁","🍦","🐶","🐱","🐰","🐼","🦋"];

   const handleEmojiClick = (emoji: string) => setInputText(prev => prev + emoji);

   const handleTransferSend = () => {
     const amt = parseFloat(transferAmount);
     if (!amt || amt <= 0) return;
     const mockMsg = { id: Math.random().toString(36).substring(7), senderId: 'me', text: `[向对方转账 ￥${amt.toFixed(2)}]`, timestamp: Date.now() };
     addMessage(contact.id, mockMsg);
     scheduleReply(mockMsg);
     setShowTransferModal(false);
     setTransferAmount('');
   };

   return (
     <div className="flex h-full w-full bg-[#0a0a0a] text-slate-200 overflow-hidden relative">
       <div className="absolute inset-0 z-0">
          <img src={contact.avatar} className="w-full h-full object-cover opacity-10 blur-3xl scale-110" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a]/80 via-transparent to-[#0a0a0a]" />
       </div>

       <div className="flex-1 flex flex-col relative z-10 min-w-0 min-h-0 overflow-hidden">
         <header data-tauri-drag-region className="shrink-0 h-24 pt-6 border-b border-white/5 bg-black/40 backdrop-blur-2xl flex items-center justify-between px-8 z-50">
            <div className="flex items-center gap-4">
               {!isDesktop && (
                 <button onClick={onBack} className="p-2 -ml-2 hover:bg-white/5 rounded-full transition-colors"><ChevronLeft size={24} /></button>
               )}
               <div className="relative cursor-pointer group" onClick={() => setShowProfile(true)}>
                  <img src={contact.avatar} className="w-12 h-12 rounded-xl object-cover ring-2 ring-white/5 group-hover:ring-teal-500/50 transition-all" />
                  <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-green-500 rounded-full border-4 border-[#121212]" />
               </div>
               <div>
                  <div className="flex items-center gap-2">
                     <h2 className="font-bold text-lg">{contact.name}</h2>
                     <ShieldCheck size={14} className="text-teal-400" />
                      <div className="ml-2 flex items-center bg-white/5 rounded-full px-2 py-0.5 border border-white/10 gap-1.5">
                         <span className="text-[10px] text-pink-400 font-bold flex items-center gap-1">
                            {/* Render Hearts */}
                            {isNumberStage ? (
                                <Heart size={10} className="fill-pink-400" />
                            ) : (
                                Array.from({ length: 3 }).map((_, i) => (
                                    <Heart key={i} size={10} className={i < heartsCount ? "fill-pink-400" : "text-white/20"} />
                                ))
                            )}
                            {stage} {isNumberStage ? `(${score})` : ''}
                         </span>
                      </div>
                  </div>
                  <p className="text-[11px] text-slate-500 tracking-widest uppercase font-bold">
                     {isTyping ? <span className="text-teal-400 animate-pulse">正在输入中...</span> : `在线 · 离你 ${contact.distance ? (String(contact.distance).toLowerCase().endsWith('km') ? contact.distance : contact.distance + 'km') : '1.2km'}`}
                  </p>
               </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setShowDeleteConfirm(true)} className="p-3 text-slate-500 hover:text-red-400 hover:bg-white/5 rounded-xl transition-all"><Trash2 size={20} /></button>
              <button onClick={() => setShowProfile(true)} className="p-3 text-slate-500 hover:text-white hover:bg-white/5 rounded-xl transition-all"><MoreHorizontal size={20} /></button>
           </div>
        </header>

        <div className="flex-1 overflow-y-auto px-8 py-8 space-y-8 scroll-smooth">
          {messages.map((msg, idx) => {
            const isMe = msg.senderId === 'me';
            return (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} mb-6 group`}>
                <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-[70%]`}>
                    <div className={cn("px-5 py-3.5 rounded-[1.5rem] text-[15px] leading-relaxed shadow-2xl relative group", isMe ? "bg-teal-500 text-white rounded-tr-none" : "bg-white/5 border border-white/10 text-slate-200 backdrop-blur-md rounded-tl-none")}>
                      {msg.imageUrl && (
                        <div className="mb-2 rounded-xl overflow-hidden">
                          <img src={msg.imageUrl} alt="chat-image" className="w-full h-auto max-h-[300px] object-cover cursor-zoom-in" onClick={() => window.open(msg.imageUrl)} />
                        </div>
                      )}
                      {msg.text}
                      <span className="absolute bottom-1 right-3 text-[9px] opacity-0 group-hover:opacity-40 transition-opacity">{format(msg.timestamp, 'HH:mm')}</span>
                   </div>
                   <div className="flex gap-2 mt-1.5 ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
                     {!isMe && contact.id !== 'system_dev' && (
                       <>
                         <button 
                           onClick={() => updateMessageFeedback(contact.id, msg.id, msg.feedback === 'up' ? null : 'up')}
                           className={cn("p-1.5 rounded-full transition-colors", msg.feedback === 'up' ? "bg-teal-500/20 text-teal-400" : "bg-white/5 text-slate-500 hover:text-teal-400 hover:bg-white/10")}
                         >
                           <ThumbsUp size={12} />
                         </button>
                         <button 
                           onClick={() => updateMessageFeedback(contact.id, msg.id, msg.feedback === 'down' ? null : 'down')}
                           className={cn("p-1.5 rounded-full transition-colors", msg.feedback === 'down' ? "bg-red-500/20 text-red-400" : "bg-white/5 text-slate-500 hover:text-red-400 hover:bg-white/10")}
                         >
                           <ThumbsDown size={12} />
                         </button>
                       </>
                     )}
                     {!isMe && idx === messages.length - 1 && (
                       <button onClick={handleRegenerate} className="p-1.5 rounded-full transition-colors bg-white/5 text-slate-500 hover:text-teal-400 hover:bg-white/10" title="重新生成">
                         <RefreshCcw size={12} />
                       </button>
                     )}
                   </div>
                </div>
              </motion.div>
            );
          })}
          {(isTyping || isSendingImage) && (
             <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                <div className="bg-white/5 border border-white/10 px-4 py-3 rounded-2xl rounded-tl-none">
                   <div className="flex items-center gap-2">
                      <div className="flex gap-1">
                         <span className="w-1.5 h-1.5 bg-teal-500 rounded-full animate-bounce" />
                         <span className="w-1.5 h-1.5 bg-teal-500 rounded-full animate-bounce delay-150" />
                         <span className="w-1.5 h-1.5 bg-teal-500 rounded-full animate-bounce delay-300" />
                      </div>
                      {isSendingImage && <span className="text-[12px] text-teal-500 font-bold ml-1 animate-pulse">正在传输照片...</span>}
                   </div>
                </div>
             </motion.div>
          )}
          <div ref={messagesEndRef} className="h-4" />
        </div>

         <div className="shrink-0 p-6 bg-gradient-to-t from-black/40 to-transparent">
            <div className="max-w-4xl mx-auto relative group">
               {contact.status === 'blocked' ? (
                  <div className="bg-[#1a1a1a] border border-red-500/30 rounded-[2rem] py-4 text-center shadow-2xl backdrop-blur-xl">
                     <p className="text-red-400 font-bold tracking-widest text-sm">对方开启了免打扰模式，消息无法送达</p>
                  </div>
               ) : (
                  <>
                     <div className="absolute inset-0 bg-teal-500/20 blur-2xl opacity-0 group-focus-within:opacity-100 transition-opacity" />
                     <div className="relative bg-[#1a1a1a] border border-white/10 rounded-[2rem] p-2 pr-4 flex items-center gap-2 shadow-2xl backdrop-blur-xl">
                        <button onClick={() => setShowTransferModal(true)} className="p-3 text-slate-500 hover:text-white transition-colors"><Plus size={22} /></button>
                        <button onClick={() => setShowImageModal(true)} className="p-3 text-slate-500 hover:text-white transition-colors -ml-2"><ImagePlus size={22} /></button>
                        <textarea
                          value={inputText}
                          onChange={(e) => setInputText(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
                          placeholder={`给 ${contact.name} 发送消息...`}
                          className="flex-1 bg-transparent border-none outline-none py-3 px-2 text-slate-200 placeholder:text-slate-600 resize-none h-12 leading-relaxed"
                        />
                        <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} className={`p-3 transition-colors ${showEmojiPicker ? 'text-teal-400' : 'text-slate-500 hover:text-white'}`}><Smile size={22} /></button>
                        <button onClick={() => handleSend()} disabled={!inputText.trim()} className="w-10 h-10 bg-teal-500 hover:bg-teal-400 shadow-teal-500/20 rounded-full flex items-center justify-center transition-all shadow-lg">
                           {isWaitingForApi ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                        </button>
                     </div>
                     {showEmojiPicker && (
                       <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="absolute bottom-full mb-2 left-0 right-0 bg-[#1a1a1a] border border-white/10 rounded-2xl p-4 shadow-2xl backdrop-blur-xl z-20">
                         <div className="grid grid-cols-10 gap-1">
                           {EMOJI_LIST.map((emoji, i) => (<button key={i} onClick={() => handleEmojiClick(emoji)} className="w-9 h-9 flex items-center justify-center text-xl hover:bg-white/10 rounded-lg transition-colors">{emoji}</button>))}
                         </div>
                       </motion.div>
                     )}
                  </>
               )}
            </div>
         </div>
      </div>

      {/* Image Modal */}
      {showImageModal && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-6" onClick={() => setShowImageModal(false)}>
          <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} onClick={e => e.stopPropagation()} className="bg-[#1a1a1a] border border-white/10 rounded-[2rem] p-8 w-full max-w-md shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-teal-500 to-blue-500" />
            <h3 className="text-xl font-black mb-2">发送图片</h3>
            <p className="text-xs text-slate-500 mb-6">由于目前处于匿名加密频道，请描述你要发送的图片内容，对方将根据描述进行脑补回应。</p>
            <textarea
              value={imageDesc}
              onChange={e => setImageDesc(e.target.value)}
              placeholder="例如：一张我刚洗完澡拍的照片，头发还湿着..."
              className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-4 text-base text-white placeholder:text-slate-700 outline-none focus:border-teal-500/50 min-h-[120px] resize-none mb-6"
              autoFocus
            />
            <div className="flex gap-3">
              <button onClick={() => setShowImageModal(false)} className="flex-1 py-3 rounded-2xl bg-white/5 text-slate-400 font-bold hover:bg-white/10 transition-all">取消</button>
              <button onClick={handleImageSend} disabled={!imageDesc.trim()} className="flex-1 py-3 rounded-2xl bg-teal-500 text-white font-black hover:bg-teal-400 disabled:opacity-50 transition-all shadow-lg shadow-teal-500/20">发送描述</button>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Transfer Modal */}
      {showTransferModal && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={() => setShowTransferModal(false)}>
          <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} onClick={e => e.stopPropagation()} className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-6 w-80 shadow-2xl">
            <h3 className="text-lg font-bold mb-1">转账给 {contact.name}</h3>
            <p className="text-xs text-slate-500 mb-4">转账后对方会根据性格决定是否收款</p>
            <input
              type="number"
              value={transferAmount}
              onChange={e => setTransferAmount(e.target.value)}
              placeholder="输入转账金额"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-2xl text-center text-white placeholder:text-slate-700 outline-none focus:border-teal-500 mb-4"
              autoFocus
              onKeyDown={e => e.key === 'Enter' && handleTransferSend()}
            />
            <div className="flex gap-2">
              <button onClick={() => setShowTransferModal(false)} className="flex-1 py-2.5 rounded-xl bg-white/5 text-slate-400 hover:bg-white/10 transition-colors">取消</button>
              <button onClick={handleTransferSend} disabled={!transferAmount || parseFloat(transferAmount) <= 0} className="flex-1 py-2.5 rounded-xl bg-teal-500 text-white font-bold hover:bg-teal-400 disabled:opacity-50 transition-colors">转账</button>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Desktop Sidebar */}
      {isDesktop && (
        <aside className="w-80 border-l border-white/5 bg-black/10 backdrop-blur-md flex flex-col p-8 overflow-y-auto">
           <div className="flex flex-col items-center text-center mb-10">
              <motion.img whileHover={{ scale: 1.05 }} src={contact.avatar} className="w-40 h-40 rounded-3xl object-cover shadow-2xl mb-6 ring-4 ring-white/5" />
              <h3 className="text-xl font-bold mb-1">{contact.name}</h3>
              <p className="text-sm text-slate-500 font-medium">✨ 正在寻找有趣的灵魂</p>
           </div>
            <div className="space-y-6">
               <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                  <h4 className="text-[10px] uppercase tracking-widest font-bold text-slate-500 mb-3">基本信息</h4>
                  <div className="grid grid-cols-2 gap-4 text-xs font-medium">
                     <div><span className="text-slate-600 block mb-1">年龄</span>{contact.age || 24}岁</div>
                     <div><span className="text-slate-600 block mb-1">城市</span>{contact.location || '未知'}</div>
                     <div><span className="text-slate-600 block mb-1">职业</span>{contact.occupation || '自由职业'}</div>
                  </div>
               </div>
               <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                  <h4 className="text-[10px] uppercase tracking-widest font-bold text-slate-500 mb-3">她的性格</h4>
                  <div className="flex flex-wrap gap-2">
                     {(contact.traits || ['高冷', '神秘', '随机']).slice(0, 4).map(tag => (<span key={tag} className="px-2 py-1 bg-teal-500/10 text-teal-400 rounded-md text-[10px] font-bold">#{tag}</span>))}
                  </div>
               </div>
               <button 
                  onClick={() => {
                    if (devMessages.length === 0) {
                      setDevMessages([{ senderId: 'system', text: `已加载 ${contact.name} 的上下文记录。我是全局模型架构师，请告诉我你对刚刚的对话哪里不满意？` }]);
                    }
                    setIsTuningMode(true);
                  }} 
                  className="w-full flex items-center justify-center gap-2 p-3 rounded-2xl font-bold transition-all border bg-white/5 border-white/5 text-slate-400 hover:bg-white/10"
               >
                  <ShieldCheck size={18} /> 打开针对此人的调教面板
               </button>
            </div>
        </aside>
      )}

      {/* Tuning Modal */}
      <AnimatePresence>
        {isTuningMode && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
              className="bg-[#12141a] border border-red-500/30 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col h-[70vh]"
            >
              <div className="p-4 border-b border-white/10 flex items-center justify-between bg-red-500/10">
                <div className="flex items-center gap-2 text-red-400 font-bold">
                  <ShieldCheck size={20} />
                  <span>全局规则架构师 (当前案发现场：{contact.name})</span>
                </div>
                <button onClick={() => setIsTuningMode(false)} className="p-2 text-slate-400 hover:text-white"><Plus className="rotate-45" size={24}/></button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {devMessages.map((msg, idx) => (
                  <div key={idx} className={cn("flex w-full", msg.senderId === 'me' ? "justify-end" : "justify-start")}>
                    <div className={cn("max-w-[85%] p-3 rounded-2xl text-sm leading-relaxed", msg.senderId === 'me' ? "bg-red-500 text-white rounded-tr-sm" : "bg-white/10 text-slate-200 rounded-tl-sm")}>
                      {msg.text}
                    </div>
                  </div>
                ))}
                {isDevTyping && (
                  <div className="flex w-full justify-start">
                    <div className="max-w-[85%] p-3 rounded-2xl bg-white/10 text-slate-200 rounded-tl-sm flex items-center gap-2 text-sm">
                      <Loader2 size={16} className="animate-spin" /> 架构师思考中...
                    </div>
                  </div>
                )}
              </div>
              
              <div className="p-4 border-t border-white/10 bg-black/20">
                <div className="flex items-center gap-2">
                  <input
                    id="tuningInput"
                    type="text"
                    disabled={isDevTyping}
                    placeholder="输入反馈（例如：她说话太客气了）"
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-500/50 disabled:opacity-50"
                    onKeyDown={async e => {
                      if (e.key === 'Enter') {
                        const val = e.currentTarget.value;
                        if (val.trim() && !isDevTyping) {
                          const inputMsg = val.trim();
                          e.currentTarget.value = '';
                          
                          setDevMessages(prev => [...prev, { senderId: 'me', text: inputMsg }]);
                          setIsDevTyping(true);
                          
                          try {
                            const res = await generateGodModeFeedback(contact.messages, devMessages, inputMsg, apiKey);
                            setDevMessages(prev => [...prev, { senderId: 'system', text: res.reply }]);
                            if (res.newGlobalRule) {
                              const currentRules = useStore.getState().globalAiRules;
                              useStore.getState().setGlobalAiRules(currentRules + (currentRules ? '\n' : '') + res.newGlobalRule);
                              setDevMessages(prev => [...prev, { senderId: 'system', text: `【已将以下指令永久写入全局记忆】：\n${res.newGlobalRule}` }]);
                            }
                          } catch (err) {
                            setDevMessages(prev => [...prev, { senderId: 'system', text: '请求失败，请检查网络或 API Key。' }]);
                          } finally {
                            setIsDevTyping(false);
                          }
                        }
                      }
                    }}
                  />
                  <button 
                    disabled={isDevTyping}
                    onClick={async () => {
                      const input = document.getElementById('tuningInput') as HTMLInputElement;
                      if (input && input.value.trim() && !isDevTyping) {
                        const inputMsg = input.value.trim();
                        input.value = '';
                        
                        setDevMessages(prev => [...prev, { senderId: 'me', text: inputMsg }]);
                        setIsDevTyping(true);
                        
                        try {
                          const res = await generateGodModeFeedback(contact.messages, devMessages, inputMsg, apiKey);
                          setDevMessages(prev => [...prev, { senderId: 'system', text: res.reply }]);
                          if (res.newGlobalRule) {
                            const currentRules = useStore.getState().globalAiRules;
                            useStore.getState().setGlobalAiRules(currentRules + (currentRules ? '\n' : '') + res.newGlobalRule);
                            setDevMessages(prev => [...prev, { senderId: 'system', text: `【已将以下指令永久写入全局记忆】：\n${res.newGlobalRule}` }]);
                          }
                        } catch (err) {
                          setDevMessages(prev => [...prev, { senderId: 'system', text: '请求失败，请检查网络或 API Key。' }]);
                        } finally {
                          setIsDevTyping(false);
                        }
                      }
                    }}
                    className="p-3 bg-red-500 hover:bg-red-600 text-white rounded-xl shadow-lg shadow-red-500/20 transition-all disabled:opacity-50 disabled:bg-slate-700"
                  >
                    <Send size={18} />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} className="bg-[#121212] border border-white/10 p-6 rounded-2xl w-full max-w-sm">
              <h3 className="text-xl font-bold mb-2">删除对话？</h3>
              <p className="text-slate-400 mb-6">您确定要删除与 {contact.name} 的整个对话记录吗？此操作不可逆。</p>
              <div className="flex gap-3">
                <button onClick={() => setShowDeleteConfirm(false)} className="flex-1 py-3 bg-white/5 rounded-xl font-bold hover:bg-white/10 transition-colors">取消</button>
                <button onClick={() => { setShowDeleteConfirm(false); removeContact(contact.id); }} className="flex-1 py-3 bg-red-500/20 text-red-500 rounded-xl font-bold hover:bg-red-500/30 transition-colors">确认删除</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {showProfile && <BotProfileModal contact={contact} onClose={() => setShowProfile(false)} />}
    </div>
  );
}
