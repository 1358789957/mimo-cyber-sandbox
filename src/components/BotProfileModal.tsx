import { useState, useEffect } from 'react';
import { Contact, useStore } from '../store';
import { ChevronLeft, Loader2, Tag, MoreHorizontal, Trash2 } from 'lucide-react';
import { generatePosts } from '../lib/gemini';
import { format } from 'date-fns';

export default function BotProfileModal({ contact, onClose }: { contact: Contact, onClose: () => void }) {
  const { apiKey, updateContact } = useStore();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if ((contact.posts || []).length === 0 && !loading) {
      loadPosts();
    }
    // Simulate visitor when opening bot profile
    const timer = setTimeout(() => {
        useStore.getState().addVisitor({
            id: contact.id,
            name: contact.name,
            avatar: contact.avatar,
            timestamp: Date.now()
        });
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  const { profile, toggleFollow } = useStore();
  const isFollowing = profile.following?.some((f: any) => (typeof f === 'string' ? f === contact.id : f.id === contact.id));

  const handleFollow = () => {
    toggleFollow(contact.id, { name: contact.name, avatar: contact.avatar });
    
    // Simulate bot following back sometimes
    if (!isFollowing && !profile.followers?.some((f: any) => f.id === contact.id)) {
        setTimeout(() => {
            useStore.setState(state => {
                const currentFollowers = state.profile.followers || [];
                if (!currentFollowers.some(f => f.id === contact.id)) {
                    return {
                        profile: {
                            ...state.profile,
                            followers: [{
                                id: contact.id, 
                                name: contact.name, 
                                avatar: contact.avatar, 
                                timestamp: Date.now()
                            }, ...currentFollowers]
                        }
                    };
                }
                return state;
            });
        }, Math.random() * 5000 + 2000);
    }
  };

  const loadPosts = async () => {
    setLoading(true);
    try {
      const { imageApiKey, apiBaseUrl, apiModel, apiImageUrl, imageModel } = useStore.getState();
      const posts = await generatePosts(contact, apiKey, { apiKey, imageApiKey, apiBaseUrl, apiModel, apiImageUrl, imageModel });
      updateContact(contact.id, { posts });
    } catch (e: any) {
      console.error("生成动态失败", e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="absolute inset-0 z-50 bg-[#f8f8f8] flex flex-col slide-in-from-right-4 animate-in duration-300">
      {/* Header */}
      <div className="bg-white px-4 h-14 flex items-center justify-between border-b border-slate-100 sticky top-0 z-10">
        <button onClick={onClose} className="p-2 -ml-2 text-slate-800 hover:bg-slate-50 rounded-full transition-colors">
          <ChevronLeft size={24} />
        </button>
        <button className="p-2 text-slate-800 hover:bg-slate-50 rounded-full transition-colors">
          <MoreHorizontal size={20} />
        </button>
      </div>

      <div className="bg-white px-6 py-6 flex gap-5 border-b border-slate-100">
        <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 shadow-sm">
          <img src={contact.avatar} alt="avatar" className="w-full h-full object-cover bg-slate-100" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start mb-1">
            <h2 className="text-xl font-bold text-slate-900 truncate flex items-center gap-2">
              {contact.name}
              <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold ${contact.gender === 'male' ? 'bg-blue-50 text-blue-500' : 'bg-pink-50 text-pink-500'}`}>
                {contact.gender === 'male' ? '♂' : '♀'}
              </span>
            </h2>
            <button 
              onClick={handleFollow}
              className={`px-4 py-1.5 text-xs rounded-full font-bold transition-all ${
                isFollowing 
                  ? 'bg-slate-100 text-slate-400 border border-transparent'
                  : 'bg-blue-500 text-white shadow-lg shadow-blue-500/20 hover:bg-blue-600'
              }`}
            >
              {isFollowing ? '已关注' : '+ 关注'}
            </button>
          </div>
          <p className="text-[11px] text-slate-400 font-medium mb-3">ID: ai_user_{contact.id}</p>
          <div className="flex flex-wrap gap-2 mb-3">
            <span className="text-[11px] font-bold text-slate-500 bg-slate-50 px-2.5 py-1 rounded-md">{contact.location || '未知'}</span>
            <span className="text-[11px] font-bold text-slate-500 bg-slate-50 px-2.5 py-1 rounded-md">{contact.age}岁</span>
          </div>
          <p className="text-[13px] text-slate-600 leading-relaxed italic">“{contact.bio}”</p>
        </div>
      </div>

      {/* Posts */}
      <div className="flex-1 bg-white border-t border-slate-100 overflow-y-auto px-6 py-6">
        <h3 className="text-[14px] text-slate-500 mb-4">个人动态</h3>
        
        <div className="space-y-6 pb-8">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-6 text-slate-400">
              <Loader2 size={24} className="animate-spin mb-2" />
              <span className="text-[13px]">正在加载动态...</span>
            </div>
          ) : (contact.posts || []).length > 0 ? (
            (contact.posts || []).map(post => (
              <div key={post.id} className="flex gap-3 relative group">
                <div className="w-10 h-10 rounded-lg shrink-0 overflow-hidden">
                   <img src={contact.avatar} alt="avatar" className="w-full h-full object-cover bg-slate-100" />
                </div>
                <div className="flex-1 pb-4 border-b border-[#f0f0f0] last:border-0 relative">
                  <div className="flex justify-between items-start">
                    <h4 className="text-[15px] font-medium text-[#576b95] mb-1">{contact.name}</h4>
                    <button 
                      onClick={() => useStore.getState().deletePost(contact.id, post.id)} 
                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 text-slate-400 hover:text-red-500 hover:bg-slate-50 rounded-md"
                      title="删除动态"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <p className="text-[15px] text-slate-900 leading-relaxed mb-1">{post.content}</p>
                  {post.image && (
                    <div className="mt-2 mb-2 rounded-lg overflow-hidden max-w-[240px] shadow-sm border border-slate-100 group/img relative">
                      <img src={post.image} alt="post-img" className="w-full h-auto object-cover cursor-zoom-in transition-transform group-hover/img:scale-105" onClick={() => window.open(post.image)} />
                    </div>
                  )}
                  <div className="text-[12px] text-slate-400">
                    {format(post.timestamp, 'MM-dd HH:mm')}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-10 text-[13px] text-slate-400">
              暂无动态
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
