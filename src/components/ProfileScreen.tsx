import { useState } from 'react';
import { useStore, Post } from '../store';
import { Droplet, Waves, ChevronRight, Settings as SettingsIcon, Image as ImageIcon, Send, Clock, User, Heart } from 'lucide-react';
import { MALE_AVATARS, FEMALE_AVATARS } from '../lib/constants';
import SettingsScreen from './SettingsScreen';
import { formatDistanceToNow } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { motion } from 'motion/react';

export default function ProfileScreen() {
  const { profile, bottlesThrown, bottlesPicked, addPost, updateAvatar } = useStore();
  const [showSettings, setShowSettings] = useState(false);
  const [activeTab, setActiveTab] = useState<'posts'|'visitors'|'following'|'followers'>('posts');
  const [newPostContent, setNewPostContent] = useState('');

  if (showSettings) {
    return <SettingsScreen onBack={() => setShowSettings(false)} />;
  }

  const handleAvatarChange = () => {
    const list = profile.gender === 'female' ? FEMALE_AVATARS : MALE_AVATARS;
    const randomAvatar = list[Math.floor(Math.random() * list.length)];
    updateAvatar(randomAvatar);
  };

  const handlePostSubmit = () => {
    if (!newPostContent.trim()) return;
    addPost(newPostContent);
    setNewPostContent('');
  };

  return (
    <div className="relative min-h-screen pb-20 bg-[#000814] text-white">
      {/* Decorative background elements */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-teal-500/10 blur-[100px] rounded-full" />
      <div className="absolute top-1/2 left-0 w-48 h-48 bg-blue-500/10 blur-[80px] rounded-full" />

      {/* Header Profile Area */}
      <div className="pt-16 pb-8 px-8 relative border-b border-white/5 bg-black/20 backdrop-blur-xl">
        <button 
          onClick={() => setShowSettings(true)}
          className="absolute top-10 right-6 text-slate-500 hover:text-white p-3 bg-white/5 rounded-2xl transition-all"
        >
          <SettingsIcon size={22} />
        </button>

        <div className="flex flex-col items-center text-center">
          <div 
            onClick={handleAvatarChange}
            className="w-28 h-28 rounded-3xl overflow-hidden shadow-2xl border-2 border-white/10 relative cursor-pointer group mb-4"
          >
            <img src={profile.avatar} alt="avatar" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
               <ImageIcon className="text-white" size={28} />
            </div>
          </div>
          
          <h1 className="text-2xl font-black tracking-tight mb-2">{profile.name}</h1>
          <p className="text-sm text-slate-400 font-medium max-w-[280px] leading-relaxed mb-4">{profile.bio}</p>
          
          <div className="flex gap-3">
            <span className="px-3 py-1 bg-white/5 border border-white/10 text-slate-300 rounded-full text-[11px] font-bold uppercase tracking-wider">
              {profile.gender === 'male' ? 'Male' : profile.gender === 'female' ? 'Female' : 'Unknown'}
            </span>
            <span className="px-3 py-1 bg-teal-500/10 border border-teal-500/20 text-teal-400 rounded-full text-[11px] font-bold uppercase tracking-wider">
              Looking for: {profile.preference === 'any' ? 'All' : profile.preference === 'male' ? 'Male' : 'Female'}
            </span>
          </div>
        </div>
        
        {/* Stats Summary */}
        <div className="flex justify-around mt-10 pt-6 border-t border-white/5">
          <div className="flex flex-col items-center cursor-pointer group" onClick={() => setActiveTab('following')}>
             <span className="text-xl font-black group-hover:text-teal-400 transition-colors">{profile.following?.length || 0}</span>
             <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Following</span>
          </div>
          <div className="flex flex-col items-center cursor-pointer group" onClick={() => setActiveTab('followers')}>
             <span className="text-xl font-black group-hover:text-teal-400 transition-colors">{profile.followers?.length || 0}</span>
             <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Followers</span>
          </div>
          <div className="flex flex-col items-center cursor-pointer group" onClick={() => setActiveTab('visitors')}>
             <span className="text-xl font-black group-hover:text-teal-400 transition-colors">{profile.visitors?.length || 0}</span>
             <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Visitors</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-black/40 backdrop-blur-md sticky top-0 z-10 border-b border-white/5">
        {[
          { id: 'posts', label: '动态' },
          { id: 'following', label: '关注' },
          { id: 'followers', label: '粉丝' },
          { id: 'visitors', label: '访客' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 py-4 text-[13px] font-black uppercase tracking-widest transition-all relative ${
              activeTab === tab.id ? 'text-teal-400' : 'text-slate-500'
            }`}
          >
            {tab.label}
            {activeTab === tab.id && (
              <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-400 shadow-[0_0_10px_rgba(20,184,166,0.5)]" />
            )}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="p-6 relative z-10">
        {activeTab === 'posts' && (
          <div className="space-y-6">
            {/* Create Post */}
            <div className="bg-white/5 backdrop-blur-md p-6 rounded-[2rem] border border-white/10 shadow-2xl">
              <textarea 
                value={newPostContent}
                onChange={e => setNewPostContent(e.target.value)}
                placeholder="分享此刻的灵魂触动..."
                className="w-full bg-transparent border-none rounded-xl p-0 text-base focus:outline-none resize-none h-24 placeholder:text-slate-700"
              />
              <div className="flex justify-end mt-4 pt-4 border-t border-white/5">
                <button 
                  onClick={handlePostSubmit}
                  disabled={!newPostContent.trim()}
                  className="bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-white px-8 py-2.5 rounded-full text-sm font-black flex items-center gap-2 transition-all shadow-lg shadow-teal-500/20 active:scale-95"
                >
                  <Send size={16} />
                  发布
                </button>
              </div>
            </div>

            {/* Posts List */}
            {(!profile.posts || profile.posts.length === 0) ? (
              <div className="flex flex-col items-center py-20 text-slate-700 font-bold uppercase tracking-widest text-[11px]">
                暂无动态信号
              </div>
            ) : (
              profile.posts.map(post => (
                <div key={post.id} className="bg-white/5 backdrop-blur-md p-6 rounded-[2rem] border border-white/5 shadow-xl">
                  <div className="flex items-center gap-3 mb-6">
                    <img src={profile.avatar} className="w-10 h-10 rounded-2xl object-cover border border-white/10 shadow-lg" />
                    <div>
                      <div className="text-sm font-bold text-white">{profile.name}</div>
                      <div className="text-[10px] text-slate-500 font-medium flex items-center gap-1.5 mt-0.5">
                        <Clock size={10} />
                        {formatDistanceToNow(post.timestamp, { addSuffix: true, locale: zhCN })}
                      </div>
                    </div>
                  </div>
                  <p className="text-base text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {post.content}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {/* Other Tabs content */}
        {(activeTab === 'following' || activeTab === 'followers' || activeTab === 'visitors') && (
          <div className="space-y-4">
            {profile[activeTab]?.length === 0 ? (
               <div className="flex flex-col items-center py-20 text-slate-700 font-bold uppercase tracking-widest text-[11px]">
                 此频率段暂无数据
               </div>
            ) : (
               (profile[activeTab] || []).map((item: any) => (
                 <div key={typeof item === 'string' ? item : item.id} className="group bg-white/5 backdrop-blur-md p-4 rounded-3xl flex items-center gap-4 border border-white/5 hover:bg-white/10 transition-all">
                   <img src={item.avatar || MALE_AVATARS[0]} className="w-12 h-12 rounded-2xl object-cover border border-white/10 shadow-lg" />
                   <div className="flex-1">
                     <div className="text-[15px] font-bold text-white group-hover:text-teal-400 transition-colors">{item.name || '未知灵魂'}</div>
                     <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">
                       {item.timestamp ? formatDistanceToNow(item.timestamp, { addSuffix: true, locale: zhCN }) : 'Active'}
                     </div>
                   </div>
                   <ChevronRight size={18} className="text-slate-700 group-hover:text-white transition-colors" />
                 </div>
               ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
