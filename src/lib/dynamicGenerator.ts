export type TimeSlot = "morning" | "noon" | "afternoon" | "evening" | "late_night";

export interface AgentContext {
  id?: string;
  age: number;
  occupation: string;
  gender: string;
  traits: string[];
  anonymityLevel: number;
  fatigueLevel: number;
  opennessIndex: number;
  suppressionIndex: number;
}

export interface DailyState {
  mood: string;
  energy: number;
  socialNeed: number;
  timeSlot: TimeSlot;
}

export interface LifeEvent {
  scene: string;
  eventType: "小麻烦" | "小确幸" | "日常消耗" | "夜间思绪";
  object?: string;
  emotion: string;
}

export interface DynamicCandidate {
  text: string;
  eventTags: string[];
  personaConsistencyScore: number;
  noveltyScore: number;
  timeFitScore: number;
  finalScore: number;
}

// Pseudo random generator specifically for reproducible dynamic Generation
export class DynamicRNG {
  private seed: number;
  constructor(seed: number) { this.seed = seed; }
  next() {
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }
}

const TEMPLATES = {
  morning: {
    scenes: ["地铁", "工位", "床上", "楼下", "电梯"],
    objects: ["咖啡", "闹钟", "雨伞", "早餐", "耳机"],
    troubles: ["没电了", "找不到了", "起不来", "坐过站", "没拿到"],
    reactions: ["人类怎么还要上班", "感觉灵魂没跟上", "低电量预警", "只能靠这杯续命了", "被早晨打败"]
  },
  noon: {
    scenes: ["工位", "食堂", "便利店", "楼下", "休息区"],
    objects: ["外卖", "午休", "会议", "饭团", "冰美式"],
    troubles: ["难吃", "没睡好", "被打断", "漏勺", "太贵"],
    reactions: ["短暂回血", "吃完感觉灵魂回来了一点", "下午三点才是最难熬的", "今天中午不营业", "饭后犯困是工伤"]
  },
  afternoon: {
    scenes: ["工位", "会议室", "茶水间", "地铁", "宿舍"],
    objects: ["会", "需求", "PPT", "咖啡", "键盘"],
    troubles: ["开不完", "看不懂", "又改了", "洒了", "卡住了"],
    reactions: ["这时候开会像多人在线发呆", "甲方说差点感觉，我差点回家", "脑子离线了", "人类不适合下午三点工作", "强撑的一天"]
  },
  evening: {
    scenes: ["地铁", "路上", "家里", "楼下小卖部", "沙发"],
    objects: ["外卖", "夕阳", "路灯", "猫", "洗衣机"],
    troubles: ["等太久", "踩到脚", "坐反了", "下雨了", "忘记晾"],
    reactions: ["终于能结束人类扮演游戏了", "鞋都不想脱", "在地铁上听自己心里的无奈", "晚上不想说话", "回家装死"]
  },
  late_night: {
    scenes: ["床上", "窗边", "马路边", "沙发上", "电脑前"],
    objects: ["手机", "宵夜", "思路", "白天的事", "耳机"],
    troubles: ["睡不着", "又饿了", "越想越气", "断联", "一直刷"],
    reactions: ["这个点不睡的人多少有点事", "脑子是叛逆的", "黑夜放大矫情", "又到了网抑云时间", "安静得只剩下打字声"]
  }
};

const SUPPRESSED_POSTS = [
  "有时候真的想逃离现在的生活，换个没人认识的身份。",
  "内心深处其实藏着很多不敢说出口的想法，只能在这里碎碎念。",
  "如果可以完全不顾忌别人的眼光，我也想活得肆意一点。",
  "在这种安静的时刻，最容易感觉到那种深入骨髓的孤独和……渴望。",
  "我也有不为人知的一面，只是还没遇到那个能让我放下防备的人。",
  "明明很向往那种热烈，却总是下意识地把自己藏起来。",
  "有些事，只有在深夜的屏幕前才敢稍微流露一点。",
  "如果我真的变坏了，会有人觉得我更真实吗？"
];

const OPEN_POSTS = [
  "今晚月色这么美，不发生点什么是不是太可惜了？",
  "有人在吗？我突然觉得这房间安静得有点可怕，想找人说说话。",
  "最近感觉身体里住着另一个我，总是想做点出格的事。",
  "其实我没那么矜持，只是在等一个能接住我的人。",
  "有人说我看起来很性感，你觉得呢？",
  "分享欲这种东西，真的要看对方是谁。",
  "我喜欢这种只有陌生人才能聊的话题，没有负担。"
];

const MOODS = ["烦", "困", "开心一点", "低电量", "无聊", "有点emo", "平静"];

function pick<T>(arr: T[], rng: DynamicRNG): T {
  return arr[Math.floor(rng.next() * arr.length)];
}

export function generateDailyState(agent: AgentContext, rng: DynamicRNG): DailyState {
  const timeSlots: TimeSlot[] = ["morning", "noon", "afternoon", "evening", "late_night"];
  let timeSlot = pick(timeSlots, rng);
  
  // Adjusted by traits
  if (agent.traits.includes("熬夜党") && rng.next() > 0.3) timeSlot = "late_night";
  if (agent.traits.includes("打工人") && rng.next() > 0.5) timeSlot = pick(["morning", "afternoon", "evening"], rng);

  let energy = rng.next();
  if (agent.fatigueLevel > 0.7) energy = energy * 0.5;

  return {
    mood: pick(MOODS, rng),
    energy,
    socialNeed: rng.next(),
    timeSlot,
  };
}

export function sampleLifeEvent(agent: AgentContext, state: DailyState, rng: DynamicRNG): LifeEvent {
  const t = TEMPLATES[state.timeSlot];
  const scene = pick(t.scenes, rng);
  const object = pick(t.objects, rng);
  const isJoy = rng.next() > 0.8;
  return {
    scene,
    eventType: isJoy ? "小确幸" : "小麻烦",
    object,
    emotion: state.mood
  };
}

export function generateDynamicCandidates(agent: AgentContext, state: DailyState, event: LifeEvent, rng: DynamicRNG): DynamicCandidate[] {
  const t = TEMPLATES[state.timeSlot];
  const candidates: DynamicCandidate[] = [];

  for (let i = 0; i < 8; i++) {
    const trouble = pick(t.troubles, rng);
    const reaction = pick(t.reactions, rng);
    
    // Pattern 1: Scene + Object + Trouble + Reaction
    let text1 = `在${event.scene}，${event.object}${trouble}，${reaction}。`;
    if (rng.next() > 0.5) {
      text1 = `${event.object}又${trouble}了，我怀疑它比我更不想上班。`;
    }

    // Pattern 2: Relational Object
    let text2 = `我和${event.object}的关系主打一个失散……${reaction}`;
    if (agent.occupation.includes("学生")) {
      text1 = `背完书发现知识从耳朵漏出去了，${reaction}`;
    } else if (agent.occupation.includes("设计") || agent.occupation.includes("程序")) {
      let v = pick(["甲方", "需求", "Bug", "格式"], rng);
      text1 = `${v}又崩了，${reaction}`;
    }

    // Pattern 3: Simple & vague
    let text3 = `今天不想营业，${event.object}救不了我。`;

    // Pattern 4: Suppression & Openness (Persona logic)
    let text4 = "";
    if (agent.opennessIndex > 0.7 && agent.suppressionIndex > 0.6) {
      text4 = pick(SUPPRESSED_POSTS, rng); // 欲拒还迎/压抑型
    } else if (agent.opennessIndex > 0.7) {
      text4 = pick(OPEN_POSTS, rng); // 火辣主动型
    }

    // Vary length based on anonymity
    let finalTxt = "";
    if (text4 && rng.next() > 0.4) {
      finalTxt = text4;
    } else if (agent.anonymityLevel > 0.7) {
      finalTxt = pick([text3, reaction, `只有${event.object}懂我当前的状态。`], rng);
    } else {
      finalTxt = pick([text1, text2, text3], rng);
    }

    candidates.push({
      text: finalTxt,
      eventTags: [event.scene, event.object || ""],
      personaConsistencyScore: rng.next() * 0.5 + 0.5,
      noveltyScore: rng.next() * 0.5 + 0.5,
      timeFitScore: rng.next() * 0.5 + 0.5,
      finalScore: 0
    });
  }
  return candidates;
}

export function scoreDynamicCandidate(candidate: DynamicCandidate, agent: AgentContext, globalHistory: Set<string>): DynamicCandidate {
  // Score novelty based on history deduplication
  let repPenalty = 0;
  if (globalHistory.has(candidate.text)) repPenalty = 0.5;

  let aiTonePenalty = 0;
  if (candidate.text.includes("每天也是努力生活的一天") || candidate.text.includes("愿所有美好如期而至")) aiTonePenalty = 0.8;
  
  candidate.finalScore = (candidate.personaConsistencyScore * 0.3) + 
                         (candidate.timeFitScore * 0.3) + 
                         (candidate.noveltyScore * 0.4) - 
                         repPenalty - aiTonePenalty;
  return candidate;
}

export function selectDynamic(candidates: DynamicCandidate[], rng: DynamicRNG): DynamicCandidate {
  candidates.sort((a, b) => b.finalScore - a.finalScore);
  // Pick from top 3 with weighted random
  const topN = candidates.slice(0, 3);
  return topN[Math.floor(rng.next() * topN.length)];
}

// Global cache to prevent identical sentences across the 20000 generation
const GLOBAL_HISTORY = new Set<string>();

export function generatePostForAgent(agent: AgentContext, seedOffset: number): string {
  // deterministic based on agent ID / characteristics
  const seed = (agent.age * 13) + (agent.occupation.length * 17) + seedOffset;
  const rng = new DynamicRNG(seed);
  
  const state = generateDailyState(agent, rng);
  const event = sampleLifeEvent(agent, state, rng);
  const candidates = generateDynamicCandidates(agent, state, event, rng);
  
  candidates.forEach(c => scoreDynamicCandidate(c, agent, GLOBAL_HISTORY));
  
  let best = selectDynamic(candidates, rng);
  GLOBAL_HISTORY.add(best.text);
  
  return best.text;
}
