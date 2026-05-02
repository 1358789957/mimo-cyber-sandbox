export interface Post {
  id: string;
  content: string;
  image?: string;
  timestamp: number;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  imageUrl?: string;
  timestamp: number;
  feedback?: 'up' | 'down';
}

export interface Contact {
  id: string;
  name: string;
  avatar: string;
  gender: 'male' | 'female';
  location: string;
  traits: string[];
  bio: string;
  age: number;
  occupation: string;
  background?: string;
  posts: Post[];
  messages: Message[];
  hasUnread: boolean;
  isInitialBottle?: boolean;
  replyCount?: number;
  memory?: string[];
  status?: 'active' | 'blocked';
  
  mood?: string;
  socialEnergy?: number;
  interestInUser?: number;
  patience?: number;
  guardedness: number;
  romanceLevel?: number;
  currentScene: string;
  relationshipStage?: string;
  realName?: string;
  suppressionIndex?: number;
  opennessIndex?: number;
  physical?: string;
  distance?: number | string;
  tuningNotes?: string[];
}

export interface UserProfile {
  name: string;
  bio: string;
  gender: 'male' | 'female' | 'other' | '';
  location?: string;
  preference: 'male' | 'female' | 'any';
  agePreference: 'any' | '18-25' | '26-35' | '36-45' | '45+';
  avatar?: string;
  posts?: Post[];
  visitors?: { id: string; name: string; avatar: string; timestamp: number }[];
  following?: { id: string; name: string; avatar: string; timestamp: number }[];
  followers?: { id: string; name: string; avatar: string; timestamp: number }[];
}
