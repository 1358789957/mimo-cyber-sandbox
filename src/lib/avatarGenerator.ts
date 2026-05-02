import { REAL_FEMALE_AVATARS } from './constants';
import { HIGH_SUPPRESSION_AVATARS } from './localAvatars';

export type AvatarCategory = 'real_female' | 'high_suppression' | 'scenery_object' | 'anime_illustration' | 'meme_emoji' | 'default_minimal' | 'professional_modern' | 'cute_playful';

export interface Randomizer {
  next: () => number;
}

export interface SelfPresentation {
  exposureLevel: number;
  anonymityLevel: number;
  aestheticLevel: number;
  humorLevel: number;
  softnessLevel: number;
  fatigueLevel: number;
  defensiveLevel: number;
  socialEnergy: number;
  internetNativeLevel: number;
  romanticSignal: number;
  suppressionIndex?: number;
  opennessIndex?: number;
}

const cycleCounters: Record<string, number> = {
  high_suppression: 0,
  real_female: 0
};

export function generateCommunityAvatar(rng: Randomizer, seedString: string, sp?: SelfPresentation, gender?: 'male' | 'female'): string {
  const pick = (arr: string[]) => arr[Math.floor(rng.next() * arr.length)];
  const cyclePick = (arr: string[], key: string) => {
    if (!arr || arr.length === 0) return '';
    const idx = cycleCounters[key] % arr.length;
    cycleCounters[key]++;
    return arr[idx];
  };
  
  let selectedCategory: AvatarCategory = 'anime_illustration';

  // Smart Category Selection
  if (gender === 'female') {
    if (sp && sp.suppressionIndex && sp.suppressionIndex >= 0.6 && HIGH_SUPPRESSION_AVATARS.length > 0) {
      selectedCategory = 'high_suppression';
    } else {
      selectedCategory = 'real_female';
    }
  } else if (sp) {
    if (sp.anonymityLevel > 0.8) {
      selectedCategory = 'default_minimal';
    } else if (sp.aestheticLevel > 0.7) {
      selectedCategory = 'scenery_object';
    } else if (sp.humorLevel > 0.7) {
      selectedCategory = 'meme_emoji';
    } else if (sp.softnessLevel > 0.7) {
      selectedCategory = 'cute_playful';
    } else if (sp.fatigueLevel > 0.7) {
      selectedCategory = 'default_minimal';
    } else {
      selectedCategory = 'anime_illustration';
    }
  } else {
    const rand = rng.next();
    if (rand < 0.4) selectedCategory = 'anime_illustration';
    else if (rand < 0.7) selectedCategory = 'scenery_object';
    else selectedCategory = 'meme_emoji';
  }

  const bgColors = 'f1f5f9,e2e8f0,f8fafc,cbd5e1';

  switch (selectedCategory) {
    case 'high_suppression':
      return cyclePick(HIGH_SUPPRESSION_AVATARS, 'high_suppression');
    case 'real_female':
      return cyclePick(REAL_FEMALE_AVATARS, 'real_female');
    case 'anime_illustration': 
    case 'cute_playful': 
    case 'meme_emoji': 
    case 'professional_modern': 
    case 'default_minimal': 
      return cyclePick(REAL_FEMALE_AVATARS, 'real_female'); // Fallback to safe local avatars to prevent network block
    case 'scenery_object':
    default:
      return cyclePick(REAL_FEMALE_AVATARS, 'real_female');
  }
}
