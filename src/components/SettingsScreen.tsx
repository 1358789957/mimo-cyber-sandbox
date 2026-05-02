import { useState } from 'react';
import { useStore } from '../store';
import { ChevronLeft, TerminalSquare } from 'lucide-react';
import { LOCATIONS } from '../lib/constants';

export default function SettingsScreen({ onBack }: { onBack: () => void }) {
  const { profile, setProfile, apiKey, setApiKey, imageApiKey, setImageApiKey, apiBaseUrl, setApiBaseUrl, apiModel, setApiModel, imageModel, setImageModel, globalAiRules, setGlobalAiRules, contacts, addContact, setActiveTab, setSelectedContactId } = useStore();
  const [keyInput, setKeyInput] = useState(apiKey);
  const [imageKeyInput, setImageKeyInput] = useState(imageApiKey);
  const [baseUrlInput, setBaseUrlInput] = useState(apiBaseUrl);
  const [modelInput, setModelInput] = useState(apiModel);
  const [imageModelInput, setImageModelInput] = useState(imageModel);
  const [aiRulesInput, setAiRulesInput] = useState(globalAiRules || '');
  const [profileInput, setProfileInput] = useState({
    ...profile,
    location: profile.location || '未知'
  });

  const handleSave = () => {
    setApiKey(keyInput);
    setImageApiKey(imageKeyInput);
    setApiBaseUrl(baseUrlInput);
    setApiModel(modelInput);
    setImageModel(imageModelInput);
    setGlobalAiRules(aiRulesInput);
    setProfile(profileInput);
    onBack();
  };

  return (
    <div className="min-h-full bg-[#f8f8f8] pb-20 fade-in slide-in-from-right-4 duration-300 animate-in absolute inset-0 z-50">
      <div className="bg-[#f8f8f8] px-4 py-3 flex items-center justify-between border-b border-[#e5e5e5] sticky top-0 z-10 pt-10">
        <button onClick={onBack} className="p-2 -ml-2 text-slate-800 flex items-center z-20">
          <ChevronLeft size={24} />
        </button>
        <h1 className="text-[17px] font-medium text-slate-900 absolute w-full text-center left-0 flex-1">
          设置
        </h1>
        <div className="w-8 shrink-0 relative z-20 flex justify-end">
          <button onClick={handleSave} className="text-[#07c160] font-medium text-[15px]">完成</button>
        </div>
      </div>

      <div className="mt-4 bg-white border-y border-[#e5e5e5]">
        <div className="px-4 py-3 border-b border-[#f0f0f0]">
          <label className="block text-[15px] text-slate-800 mb-2">我的昵称</label>
          <input 
            type="text" 
            value={profileInput.name}
            onChange={e => setProfileInput({...profileInput, name: e.target.value})}
            className="w-full bg-transparent focus:outline-none text-[15px] text-slate-500 placeholder:text-slate-300"
            placeholder="怎么称呼你？"
          />
        </div>
        <div className="px-4 py-3 border-b border-[#f0f0f0]">
          <label className="block text-[15px] text-slate-800 mb-2">个性签名</label>
          <input 
            type="text" 
            value={profileInput.bio}
            onChange={e => setProfileInput({...profileInput, bio: e.target.value})}
            className="w-full bg-transparent focus:outline-none text-[15px] text-slate-500 placeholder:text-slate-300"
            placeholder="一句话介绍自己"
          />
        </div>
        <div className="px-4 py-3 border-b border-[#f0f0f0]">
          <label className="block text-[15px] text-slate-800 mb-2">我的性别</label>
          <select 
            value={profileInput.gender}
            onChange={e => setProfileInput({...profileInput, gender: e.target.value as any})}
            className="w-full bg-transparent focus:outline-none text-[15px] text-slate-500"
          >
            <option value="">保密</option>
            <option value="male">男生</option>
            <option value="female">女生</option>
          </select>
        </div>
        <div className="px-4 py-3">
          <label className="block text-[15px] text-slate-800 mb-2">所在地区</label>
          <select 
            value={profileInput.location}
            onChange={e => setProfileInput({...profileInput, location: e.target.value})}
            className="w-full bg-transparent focus:outline-none text-[15px] text-slate-500"
          >
            {LOCATIONS.map(loc => (
              <option key={loc} value={loc}>{loc}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-2 px-4 py-2">
        <label className="block text-[13px] text-slate-500 mb-2 ml-1">我想要捞到谁的瓶子？</label>
        <div className="flex gap-2">
          {(['any', 'male', 'female'] as const).map(p => (
            <button
              key={p}
              onClick={() => setProfileInput({...profileInput, preference: p})}
              className={`flex-1 py-2 text-[14px] rounded-lg border transition-all ${
                profileInput.preference === p 
                  ? 'bg-[#07c160] border-[#07c160] text-white font-medium' 
                  : 'bg-white border-[#e5e5e5] text-slate-600'
              }`}
            >
              {p === 'any' ? '不限' : p === 'male' ? '男生' : '女生'}
            </button>
          ))}
        </div>
        <div className="flex gap-2 mt-2 flex-wrap">
          {(['any', '18-25', '26-35', '36-45', '45+'] as const).map(a => (
            <button
              key={a}
              onClick={() => setProfileInput({...profileInput, agePreference: a})}
              className={`flex-1 min-w-[60px] py-1.5 text-[12px] rounded-md border transition-all ${
                profileInput.agePreference === a 
                  ? 'bg-[#07c160] border-[#07c160] text-white font-medium' 
                  : 'bg-white border-[#e5e5e5] text-slate-600'
              }`}
            >
              {a === 'any' ? '年龄不限' : a}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 bg-white border-y border-[#e5e5e5]">
        <div className="px-4 py-3 border-b border-[#f0f0f0]">
          <label className="block text-[15px] text-slate-800 mb-2">聊天 API Key (DeepSeek/SiliconFlow)</label>
          <input 
            type="password" 
            value={keyInput}
            onChange={e => setKeyInput(e.target.value)}
            className="w-full bg-transparent focus:outline-none text-[15px] text-slate-500 placeholder:text-slate-300 font-mono"
            placeholder="DeepSeek 或 SiliconFlow 的 Key"
          />
        </div>
        <div className="px-4 py-3 border-b border-[#f0f0f0]">
          <label className="block text-[15px] text-slate-800 mb-2">生图 API Key (SiliconFlow)</label>
          <input 
            type="password" 
            value={imageKeyInput}
            onChange={e => setImageKeyInput(e.target.value)}
            className="w-full bg-transparent focus:outline-none text-[15px] text-slate-500 placeholder:text-slate-300 font-mono"
            placeholder="必须使用 SiliconFlow 的 Key 以支持生图"
          />
        </div>
        <div className="px-4 py-3 border-b border-[#f0f0f0]">
          <label className="block text-[15px] text-slate-800 mb-2">API Base URL (非必填)</label>
          <input 
            type="text" 
            value={baseUrlInput}
            onChange={e => setBaseUrlInput(e.target.value)}
            className="w-full bg-transparent focus:outline-none text-[15px] text-slate-500 placeholder:text-slate-300 font-mono"
            placeholder="例如: https://api.openai.com/v1"
          />
        </div>
        <div className="px-4 py-3 border-b border-[#f0f0f0]">
          <label className="block text-[15px] text-slate-800 mb-2">自定义模型 Model</label>
          <input 
            type="text" 
            value={modelInput}
            onChange={e => setModelInput(e.target.value)}
            className="w-full bg-transparent focus:outline-none text-[15px] text-slate-500 placeholder:text-slate-300 font-mono"
            placeholder="deepseek-v4-pro 等"
          />
        </div>
        <div className="px-4 py-3">
          <label className="block text-[15px] text-slate-800 mb-2">生图模型 Image Model</label>
          <input 
            type="text" 
            value={imageModelInput}
            onChange={e => setImageModelInput(e.target.value)}
            className="w-full bg-transparent focus:outline-none text-[15px] text-slate-500 placeholder:text-slate-300 font-mono"
            placeholder="Kwai-Kolors/Kolors 等"
          />
        </div>
      </div>

      <div className="mt-4 bg-white border-y border-[#e5e5e5]">
        <div className="px-4 py-3">
          <label className="block text-[15px] font-bold text-teal-600 mb-2 flex items-center gap-2">
            内测通道：最高权限 AI 调教指令
          </label>
          <p className="text-[12px] text-slate-400 mb-3">
            如果您觉得大模型回复缺少“人味”，可以在这里强行写下规矩（例如：不要说“嗯哼”，语气必须粗暴一点，每句话少于10个字等）。此设定将凌驾于所有角色卡之上。
          </p>
          <textarea 
            value={aiRulesInput}
            onChange={e => setAiRulesInput(e.target.value)}
            className="w-full bg-slate-50 rounded-xl p-3 focus:outline-none text-[14px] text-slate-700 placeholder:text-slate-300 min-h-[100px] border border-slate-200"
            placeholder="写下你的调教指令..."
          />
          <button 
            onClick={() => {
              const devId = 'system_dev';
              if (!contacts.find(c => c.id === devId)) {
                addContact({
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
              setActiveTab('contacts');
              setSelectedContactId(devId);
              onBack();
            }}
            className="w-full mt-3 py-3 bg-slate-900 text-white rounded-xl font-medium text-[14px] flex items-center justify-center gap-2 hover:bg-slate-800 transition-colors"
          >
            <TerminalSquare size={16} />
            唤醒大模型直接对话终端 (God Mode)
          </button>
        </div>
      </div>

      <p className="px-5 mt-2 text-[12px] text-slate-400 leading-relaxed">
        如果不设置 Base URL，默认使用 Gemini 官方接口服务。设置 Base URL 后将自动使用 OpenAI 格式进行请求。
      </p>
    </div>
  );
}
