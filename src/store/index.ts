import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Post, Message, Contact, UserProfile } from '../types';
export type { Post, Message, Contact, UserProfile };

interface AppState {
  apiKey: string;
  imageApiKey: string;
  apiBaseUrl: string;
  apiModel: string;
  apiImageUrl: string;
  imageModel: string;
  setApiKey: (key: string) => void;
  setImageApiKey: (key: string) => void;
  setApiBaseUrl: (url: string) => void;
  setApiModel: (model: string) => void;
  setImageModel: (model: string) => void;

  activeTab: 'home' | 'nearby' | 'contacts' | 'profile';
  setActiveTab: (tab: 'home' | 'nearby' | 'contacts' | 'profile') => void;
  selectedContactId: string | null;
  setSelectedContactId: (id: string | null) => void;
  
  globalAiRules: string;
  setGlobalAiRules: (rules: string) => void;

  profile: UserProfile;
  setProfile: (profile: Partial<UserProfile>) => void;
  
  contacts: Contact[];
  addContact: (contact: Contact) => void;
  updateContact: (id: string, updates: Partial<Contact>) => void;
  removeContact: (id: string) => void;
  addMessage: (contactId: string, message: Message) => void;
  updateMessageFeedback: (contactId: string, messageId: string, feedback: 'up' | 'down' | null) => void;
  deletePost: (contactId: string, postId: string) => void;
  removeLastAIResponse: (contactId: string) => void;
  
  bottlesThrown: number;
  incrementBottlesThrown: () => void;
  
  bottlesPicked: number;
  incrementBottlesPicked: () => void;
  
  toggleFollow: (contactId: string, contactData?: { name: string; avatar: string }) => void;
  addPost: (content: string) => void;
  addVisitor: (visitor: { id: string; name: string; avatar: string; timestamp: number }) => void;
  updateAvatar: (avatarUrl: string) => void;
  clearData: () => void;
  clearAllContacts: () => void;
  blacklist: string[];
  blockContact: (id: string) => void;
  unblockContact: (id: string) => void;
}

const defaultProfile: UserProfile = {
  name: '打工人',
  bio: '我是一只漂流瓶',
  gender: '',
  location: '未知',
  preference: 'any',
  agePreference: 'any',
  avatar: 'https://api.dicebear.com/7.x/notionists/svg?seed=fallback_user&backgroundColor=f1f5f9',
  posts: [],
  visitors: [],
  following: [],
  followers: [],
};

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      apiKey: 'sk-04bb278663764a03b30985de428f2ff1',
      imageApiKey: 'sk-kgaiqmrpokwfbyfcocbshrpqdwyltrgcqnkxszphlqhtgagu',
      apiBaseUrl: 'https://api.deepseek.com',
      apiModel: 'deepseek-v4-pro',
      apiImageUrl: 'https://api.siliconflow.cn/v1/images/generations',
      imageModel: 'Kwai-Kolors/Kolors',
      globalAiRules: '',
      setApiKey: (key) => set({ apiKey: key }),
      setImageApiKey: (key) => set({ imageApiKey: key }),
      setApiBaseUrl: (url) => set({ apiBaseUrl: url }),
      setApiModel: (model) => set({ apiModel: model }),
      setImageModel: (model) => set({ imageModel: model }),
      setGlobalAiRules: (rules) => set({ globalAiRules: rules }),

      activeTab: 'home',
      setActiveTab: (activeTab) => set({ activeTab }),
      selectedContactId: null,
      setSelectedContactId: (selectedContactId) => set({ selectedContactId }),
      
      profile: defaultProfile,
      setProfile: (updates) => set((state) => ({ profile: { ...state.profile, ...updates } })),
      
      contacts: [],
      addContact: (contact) => set((state) => ({ 
        contacts: [{
          ...contact,
          distance: contact.distance || parseFloat((Math.random() * 50 + 0.1).toFixed(1))
        }, ...state.contacts] 
      })),
      updateContact: (id, updates) => set((state) => ({
        contacts: state.contacts.map((c) => c.id === id ? { ...c, ...updates } : c)
      })),
      removeContact: (id) => set((state) => ({
        contacts: state.contacts.filter((c) => c.id !== id)
      })),
      addMessage: (contactId, message) => set((state) => ({
        contacts: state.contacts.map((c) => {
          if (c.id === contactId) {
            const filteredText = message.text.replace(/直接|你倒是|胆子真大|那我就/g, '');
            return {
              ...c,
              messages: [...c.messages, { ...message, text: filteredText }]
            };
          }
          return c;
        })
      })),
      
      updateMessageFeedback: (contactId, messageId, feedback) => set((state) => ({
        contacts: state.contacts.map((c) =>
          c.id === contactId
            ? {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === messageId ? { ...m, feedback } : m
                )
              }
            : c
        )
      })),

      deletePost: (contactId, postId) => set((state) => ({
        contacts: state.contacts.map((c) =>
          c.id === contactId
            ? {
                ...c,
                posts: c.posts?.filter(p => p.id !== postId) || []
              }
            : c
        )
      })),
      
      removeLastAIResponse: (contactId) => set((state) => ({
        contacts: state.contacts.map((c) => {
          if (c.id === contactId) {
            const messages = [...c.messages];
            // Find the last index where senderId is NOT 'me'
            const lastAIIdx = [...messages].reverse().findIndex(m => m.senderId !== 'me');
            if (lastAIIdx === -1) return c;
            const actualIdx = messages.length - 1 - lastAIIdx;
            return {
              ...c,
              messages: messages.slice(0, actualIdx)
            };
          }
          return c;
        })
      })),
      
      bottlesThrown: 0,
      incrementBottlesThrown: () => set((state) => ({ bottlesThrown: state.bottlesThrown + 1 })),
      
      bottlesPicked: 0,
      incrementBottlesPicked: () => set((state) => ({ bottlesPicked: state.bottlesPicked + 1 })),
      
      blacklist: [],
      blockContact: (id) => set((state) => ({
        blacklist: [...new Set([...state.blacklist, id])],
        contacts: state.contacts.filter((c) => c.id !== id) // optionally remove from contacts list too
      })),
      unblockContact: (id) => set((state) => ({
        blacklist: state.blacklist.filter((blockedId) => blockedId !== id)
      })),

      toggleFollow: (contactId, contactData) => set((state) => {
        const following = state.profile.following || [];
        // if following is string[] we should convert or just handle it. We will redefine following as object[] in the interface.
        const isFollowing = following.some(f => (typeof f === 'string' ? f === contactId : f.id === contactId));
        
        let newFollowing = [...following];
        if (isFollowing) {
           newFollowing = newFollowing.filter(f => (typeof f === 'string' ? f !== contactId : f.id !== contactId));
        } else if (contactData) {
           newFollowing.push({ ...contactData, id: contactId, timestamp: Date.now() } as any);
        }

        return {
          profile: {
            ...state.profile,
            following: newFollowing
          }
        };
      }),

      addPost: (content) => set((state) => ({
        profile: {
          ...state.profile,
          posts: [{
            id: Math.random().toString(36).substring(7),
            content,
            timestamp: Date.now()
          }, ...(state.profile.posts || [])]
        }
      })),

      addVisitor: (visitor) => set((state) => {
        const visitors = state.profile.visitors || [];
        // Don't add duplicate in a short time, or just update timestamp
        const filtered = visitors.filter(v => v.id !== visitor.id);
        return {
          profile: {
            ...state.profile,
            visitors: [visitor, ...filtered].slice(0, 50) // keep last 50
          }
        };
      }),

      updateAvatar: (avatarUrl) => set((state) => ({
        profile: {
          ...state.profile,
          avatar: avatarUrl
        }
      })),

      clearData: () => set({ 
        apiKey: '', 
        profile: defaultProfile, 
        contacts: [],
        bottlesThrown: 0,
        bottlesPicked: 0
      }),
      clearAllContacts: () => set({
        contacts: []
      }),
    }),
    {
      name: 'drift-bottle-storage',
    }
  )
);
