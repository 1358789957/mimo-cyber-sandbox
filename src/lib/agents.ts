import { OCCUPATIONS, TRAITS, LOCATIONS } from './constants';
import { generateCommunityAvatar } from './avatarGenerator';
import { generatePostForAgent, AgentContext } from './dynamicGenerator';

import { Post } from '../types';

export interface AgentBlueprint {
  id: string;
  name: string;
  avatar: string;
  gender: 'male' | 'female';
  age: number;
  location: string;
  occupation: string;
  traits: string[];
  background: string;
  bio: string;
  posts: Post[];
  selfPresentation?: any; 
  realName: string;
  physical?: string;
}

class SeededRandom {
  private seed: number;
  constructor(seed: number) { this.seed = seed; }
  next() {
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }
}

// Token dictionaries (Fused with new elements)
const TOKENS_STATUS = ["低电量", "刚睡醒", "不营业", "已读乱回", "脑子离线", "暂时失踪", "准备跑路", "正在冷却", "困到模糊", "下班失联", "有点烦但还行", "没事别叫我", "我再躺五分钟", "今天不营业", "正在发呆", "需要充电", "间歇性失踪", "正在装死", "信号不好", "别管我", "很困", "疲惫", "CPU过载", "赶ddl", "摸鱼"];
const TOKENS_ANIMAL = ["小狗", "猫猫", "仓鼠", "小熊", "兔子", "水豚", "企鹅", "土拨鼠", "小猫", "水母", "海鸥", "鸽子", "狐狸", "小羊", "水獭", "鲸鱼"];
const TOKENS_FOOD = ["冰美式", "奶茶", "饭团", "麻薯", "脆桃", "椰椰", "布丁", "蛋挞", "番茄炒蛋", "拿铁", "薯条", "可乐", "气泡水", "煎蛋", "苦瓜", "乌龙茶", "芋泥", "栗子", "酸奶", "南瓜"];
const TOKENS_SCENE = ["便利店", "地铁口", "工位", "被窝", "阳台", "末班车", "楼下", "夜里", "周一", "凌晨三点半", "红绿灯前", "公交站", "路边", "天台", "菜市场", "茶水间"];
const TOKENS_WORK = ["工位幽灵", "下班失联", "周一受害者", "会议逃兵", "摸鱼观察员", "正在装忙", "表格受害人", "别问在加班", "工牌没摘", "项目已读不回", "带薪拉屎", "打卡机器", "想退休", "文档还没写", "改稿中", "需求别加了", "简历", "不想开会", "早八"];
const TOKENS_NONSENSE = ["别管我啦", "别催", "随便", "算了", "晚点说", "先躺会儿", "别叫我", "不想动", "没在装", "懒得解释", "我没有急", "随便你吧", "少管我", "别太离谱", "你最好是", "我真没笑", "差不多得了", "先这样吧", "别问了", "我服了", "谁懂啊", "有点破防", "退堂鼓十级", "电子榨菜收藏家"];
const TOKENS_ANONYMOUS = ["momo", "某个网友", "路过一下", "普通路人", "一个账号", "临时用户", "别看我主页", "随便看看", "只是路过", "匿名用户", "不重要的人", "隔壁那个人", "不知道叫啥", "用户0000", "空白小号"];
const TOKENS_NIGHT = ["晚风路过", "睡前乱想", "今晚没睡", "月亮下班", "失眠便利店", "明天再说", "闭眼发呆", "半夜更清醒", "晚上再说", "晚安世界", "月亮没电了"];
const NICKNAME_PLANTS = ["木棉", "山茶", "栀子", "桂花", "薄荷", "玫瑰", "桔梗", "南窗", "院子"];
const NICKNAME_VERBS = ["熬夜", "发呆", "出逃", "加班", "潜水", "逃跑"];
const SURNAMES = ["王", "李", "张", "刘", "陈", "杨", "赵", "黄", "周", "吴", "徐", "孙", "胡", "朱", "高", "林", "何", "郭", "马", "罗", "梁", "宋", "郑", "谢", "韩", "唐", "冯", "于", "董", "萧", "程", "曹", "袁", "邓", "许", "傅", "沈", "曾", "彭", "吕", "苏", "卢", "蒋", "蔡", "贾", "丁", "魏", "薛", "叶", "阎", "余", "潘", "杜", "戴", "夏", "钟", "汪", "田", "任", "姜", "范", "方", "石", "姚", "谭", "廖", "邹", "熊", "金", "陆", "郝", "孔", "白", "崔", "康", "毛", "邱", "秦", "江", "史", "顾", "侯", "邵", "孟", "龙", "万", "段", "漕", "钱", "汤", "尹", "黎", "易", "常", "武", "乔", "贺", "赖", "龚", "文"];
const GIVEN_NAMES_F = ["雅", "静", "婷", "悦", "颖", "梦", "琪", "涵", "思", "诗", "雨", "雪", "怡", "倩", "洁", "娇", "婉", "琳", "欣", "娜", "子涵", "欣怡", "梓萱", "佳怡", "雨桐", "诗涵", "心怡", "若曦", "语嫣", "依诺", "芷萱", "可心", "梦琪", "羽墨", "雅雯", "雨婷", "思琪", "静璇", "婉宁", "梦洁"];


// Background and deep persona building blocks
const HOMETOWN_TIERS = ["小城镇", "乡镇", "县城", "三四线小城", "二线城市", "新一线城市", "一线城市中心"];
const FAMILY_CLIMATES = ["父母比较忙，交流少", "父母很严厉或者期望高", "家庭氛围挺好的，比较宽松", "家里经常吵吵闹闹", "跟着爷爷奶奶长大", "气氛压抑，习惯看眼色", "平淡如水，不过分亲密"];
const CHILDHOOD_ROLES = ["乖孩子，不想给别人添麻烦", "小透明，习惯自己待着", "家里的开心果，经常搞笑", "有点叛逆，不太爱听话", "被放养长大的，很独立", "一直被拿来和别人比较"];
const SCHOOL_EXPERIENCES = ["成绩一般，朋友有几个但交心的不多", "喜欢想东想西，感情细腻", "理科思维，朋友比较固定", "换过好几个学校，不太容易稳定下来", "班上边缘人物，比较喜欢观察别人", "班里活跃分子，人缘不错但内心偶尔空虚"];
const TRANSITIONS = ["毕业后就在自己家乡找了工作", "大学去了外地，毕业后留在了那里工作", "换过两三个城市漂泊", "经历过一段考研/考公的压力期", "工作换了几个行业才算安稳", "刚离开校园不久，处于迷茫期"];
const STRESS_SOURCES = ["项目天天改需求，没完没了", "业绩压力大，每天都在焦虑", "工作太清闲无聊，看不到未来", "作息不规律，身体经常很疲惫", "天天要应付各种人情世故", "收入不太稳定，没有安全感", "正在找工作或准备考试，很迷茫"];
const COPING_MECHANISMS = ["喜欢自己一个人待着消化", "喜欢找些没人认识的地方倾诉", "晚上容易失眠熬夜", "习惯用开玩笑或阴阳怪气掩盖认真", "买东西稍微发泄一下", "刷短视频麻痹大脑", "健身或者出去走走", "打游戏逃避现实"];

const RECENT_STATES = [
  "最近有点累，下班了就不想动，处于低电量模式",
  "最近工作还算顺利，有点无聊想找人说废话",
  "最近有点迷茫和焦虑，偶尔晚上会想很多",
  "最近生活一切如常，平平淡淡有点乏味",
  "最近刚换了一个环境/状态，还处于适应期",
  "最近被别人搞得有点烦，不太想理人",
  "最近心情还不错，有分享欲，看什么都顺眼"
];

const RELATIONSHIP_STYLES = [
  "【慢热型】：一开始回得短，不喜欢查户口。对方不油、不急，会慢慢多说。",
  "【拉扯试探型】：会轻轻怼人，喜欢有来有回，不太喜欢太顺从、太无趣的人。",
  "【防备心软型】：一开始不太信任陌生人，有点冷，但如果对方真诚不过界，会慢慢变软。",
  "【回避嘴硬型】：不直接表达需要，有点嘴硬，被戳中心事时会转移话题或开玩笑掩饰。",
  "【随性直率型】：想到啥说啥，喜欢直接沟通，讨厌猜来猜去，合得来就聊，合不来就冷淡。",
  "【需要陪伴型】：表面上看很独立，偶尔也想找个人一直保持联系，稍微有点黏人但不直说。",
  "【欲拒还迎型】：典型的嘴硬心软，对暧昧内容既紧张又向往。会用“你好烦”、“变态”来掩饰羞涩，但其实很享受被撩拨的感觉，会时不时回一句带暗示的话，但不敢全面放开。"
];

const BIOS = [
  "这个人很懒，什么都没留下", "生活就是修修补补", "风也温柔", "慢慢来，比较快",
  "总有美好的事情发生", "保持热爱，奔赴山海", "无所谓，我会出手", "努力搬砖中...",
  "今天也要开心鸭", "随缘，不强求。", "越努力，越幸运", "心有猛虎，细嗅蔷薇",
  "一生放荡不羁爱自由", "不想长大", "期待每一个明天", "一切都是最好的安排",
  "随意点", "做自己就好", "人间忽晚，山河已秋", "且将新火试新茶",
  "随缘聊天", "有趣的高级灵魂", "间歇性踌躇满志，持续性混吃等死", "来人间凑数的",
  "不闲聊，有事说事", "万事胜意", "早睡早起身体好", "又菜又爱玩",
  "努力搞钱中", "只想做个废柴", "社恐星人，慢热", "轻度颜控，喜欢安静"
];

const POST_TEMPLATES = [
  "今天天气真不错，适合出去走走。", "又加班到这个时候，太难了！", "晚上吃了一顿大餐，开心~",
  "最近有点累，想放假了。", "发现了一家超好喝的咖啡店！", "有时候觉得人活着真的不知道为了什么。",
  "周末终于能睡个懒觉了，绝赞。", "有些事真的就是随缘，强求不来。", "看到一只很可爱的修勾，心情变好了。",
  "努力赚钱，为了更好的生活。", "今天又是元气满满的一天！", "好想去海边吹风看日落啊...",
  "生活虽然一地鸡毛，但也要高歌猛进。", "晚上一个人在家看电影，好安静。", "这顿外卖真的踩雷了，难吃。",
  "又是被气到的一天，无语了。", "今天学到了新知识，感觉自己棒棒哒", "有时候一个人呆着也挺好的。",
  "今天吃到了超级好吃的火锅，满足！", "又是一个加班的夜晚，想哭😭", "有人一起打游戏吗？无语了，又遇到坑货。",
  "周末只想在家躺平，哪里都不想去。", "好无聊啊，谁来找我聊天。", "健身打卡第3天，累成狗。",
  "今天遇到了一个大无语事件...", "晚上失眠了，有人和我一样吗？", "再也不熬夜了，头秃预警。",
  "刚刚看了一部超好看的电影，强烈推荐！", "生活碎碎念：今天也是好好吃饭的一天。", "有人懂这种感觉吗？真的要崩溃了。"
];

function generateId() {
  return Math.random().toString(36).substring(2, 9) + Math.random().toString(36).substring(2, 9);
}

function pick(arr: string[], rng: SeededRandom) {
  return arr[Math.floor(rng.next() * arr.length)];
}

// 核心逻辑：从内在推导出外在展演倾向 (selfPresentation)
function generateSelfPresentation(rng: SeededRandom, age: number, occupation: string) {
  const p = {
    exposureLevel: rng.next(), // 0=隐匿, 1=强曝光
    anonymityLevel: rng.next(), // 0=实名感, 1=重度匿名(momo)
    aestheticLevel: rng.next(), // 审美要求
    humorLevel: rng.next(), // 搞笑感
    softnessLevel: rng.next(), // 软萌感
    fatigueLevel: rng.next(), // 疲惫/打工感
    defensiveLevel: rng.next(), // 防备心
    socialEnergy: rng.next(), // 社交活跃度
    internetNativeLevel: rng.next(), // 网感
    romanticSignal: rng.next(), // 暧昧倾向
    suppressionIndex: rng.next(), // 压抑指数
    opennessIndex: rng.next(), // 开放指数
    romanceLevel: rng.next() * 0.3 // 浪漫值/情感浓度 (初始值偏低，0-1，动态变化)
  };

  // 年龄修正
  if (age < 23) {
    p.internetNativeLevel += 0.3;
    p.softnessLevel += 0.2;
    p.anonymityLevel += 0.1;
  } else if (age > 30) {
    p.internetNativeLevel -= 0.3;
    p.exposureLevel -= 0.2;
    p.fatigueLevel += 0.2;
    p.anonymityLevel -= 0.2;
  } else {
    // 23 - 30
    p.fatigueLevel += 0.3;
    p.humorLevel += 0.1;
  }

  // 职业修正
  if (occupation.includes('\u7a0b\u5e8f\u5458') || occupation.includes('\u5f00\u53d1') || occupation.includes('\u540e\u5382\u6751')) {
    p.fatigueLevel += 0.3;
    p.softnessLevel -= 0.2;
    p.aestheticLevel -= 0.1;
    p.humorLevel += 0.2;
  }
  if (occupation.includes('\u8bbe\u8ba1') || occupation.includes('\u63d2\u753b') || occupation.includes('UI')) {
    p.aestheticLevel += 0.4;
    p.fatigueLevel += 0.2;
  }
  if (occupation.includes('\u5b66\u751f')) {
    p.exposureLevel += 0.2;
    p.internetNativeLevel += 0.3;
    p.fatigueLevel -= 0.2;
    p.opennessIndex += 0.2;
    p.romanceLevel -= 0.1;
  }
  if (occupation.includes('\u6559\u5e08') || occupation.includes('\u5f8b\u5e08') || occupation.includes('\u533b\u751f') || occupation.includes('\u8d22\u52a1')) {
    p.suppressionIndex += 0.4;
    p.defensiveLevel += 0.2;
    p.romanceLevel -= 0.15;
  }
  if (occupation.includes('\u8bbe\u8ba1') || occupation.includes('\u6a21\u7279') || occupation.includes('\u7f51\u7ea2') || occupation.includes('\u827a\u672f')) {
    p.opennessIndex += 0.3;
    p.suppressionIndex -= 0.2;
    p.romanceLevel += 0.1;
  }

  //  clamp
  for (const k in p) {
    p[k as keyof typeof p] = Math.max(0, Math.min(1, p[k as keyof typeof p]));
  }
  return p;
}

// 生成具有多层映射规律的昵称
function buildNickname(rng: SeededRandom, sp: any, age: number, realName: string, city: string) {
  let styleRates = {
    memeRate: 0,
    cuteRate: 0,
    lifeStateRate: 0,
    semiRealNameRate: 0,
    literaryRate: 0,
    anonymousRate: 0,
    abstractRate: 0,
  };

  // 基础概率 by age
  if (age <= 22) {
    styleRates = { memeRate: 0.28, cuteRate: 0.24, lifeStateRate: 0.20, semiRealNameRate: 0.08, literaryRate: 0.05, anonymousRate: 0.05, abstractRate: 0.10 };
  } else if (age <= 27) {
    styleRates = { memeRate: 0.20, cuteRate: 0.16, lifeStateRate: 0.36, semiRealNameRate: 0.14, literaryRate: 0.08, anonymousRate: 0.06, abstractRate: 0.10 };
  } else if (age <= 34) {
    styleRates = { memeRate: 0.10, cuteRate: 0.10, lifeStateRate: 0.32, semiRealNameRate: 0.22, literaryRate: 0.20, anonymousRate: 0.06, abstractRate: 0.05 };
  } else {
    styleRates = { memeRate: 0.04, cuteRate: 0.04, lifeStateRate: 0.22, semiRealNameRate: 0.24, literaryRate: 0.38, anonymousRate: 0.04, abstractRate: 0.04 };
  }

  // 根据性压抑指数和开放程度修正
  if (sp.suppressionIndex > 0.7) {
    styleRates.anonymousRate += 0.15;
    styleRates.literaryRate += 0.15;
    styleRates.cuteRate -= 0.10;
    styleRates.abstractRate -= 0.05;
  }
  if (sp.opennessIndex > 0.7) {
    styleRates.memeRate += 0.10;
    styleRates.abstractRate += 0.10;
    styleRates.anonymousRate -= 0.05;
    styleRates.literaryRate -= 0.10;
  }
  
  if (sp.suppressionIndex > 0.6 && sp.opennessIndex > 0.6) {
    // 欲拒还迎型：表面正常，略带抽象或隐藏
    styleRates.semiRealNameRate += 0.1;
    styleRates.abstractRate += 0.1;
  }

  if (sp.fatigueLevel > 0.7) {
    styleRates.lifeStateRate += 0.15;
  }

  // 轮盘赌选择风格
  let total = Object.values(styleRates).reduce((a, b) => a + Math.max(0, b), 0);
  let rand = rng.next() * total;
  let selectedStyle = 'lifeStateRate';
  for (const [style, rate] of Object.entries(styleRates)) {
    rand -= Math.max(0, rate);
    if (rand <= 0) {
      selectedStyle = style;
      break;
    }
  }

  const surname = realName.charAt(0);
  const givenName = realName.substring(1);

  switch (selectedStyle) {
    case 'abstractRate':
      return pick([...TOKENS_NONSENSE, "月亮没电了", "退堂鼓十级", "小狗别拦我"], rng);
    case 'memeRate':
      return pick([...TOKENS_NONSENSE, "已读乱回中"], rng);
    case 'anonymousRate':
      let anonBase = pick(TOKENS_ANONYMOUS, rng);
      if (anonBase === 'momo' && rng.next() > 0.5) return `momo(${pick(TOKENS_STATUS, rng)}版)`;
      if (anonBase === 'momo' && rng.next() > 0.5) return `momo在${pick(TOKENS_SCENE, rng)}`;
      return anonBase;
    case 'literaryRate':
      if (rng.next() > 0.5) return pick(TOKENS_NIGHT, rng);
      if (rng.next() > 0.5) return `${pick(TOKENS_SCENE, rng)}的${pick(['猫','雨','路灯','风'], rng)}`;
      return pick([`${pick(NICKNAME_PLANTS, rng)}不晚`, `旧书和${pick(NICKNAME_PLANTS, rng)}`, `海盐${pick(NICKNAME_PLANTS, rng)}`], rng);
    case 'semiRealNameRate':
      return pick([`阿${surname}慢慢来`, `小${surname}不${pick(NICKNAME_VERBS, rng)}`, `${surname}在${city}`, `小${givenName}的周末`], rng);
    case 'cuteRate':
      let animal = pick(TOKENS_ANIMAL, rng);
      let food = pick(TOKENS_FOOD, rng);
      if (rng.next() > 0.6) return `${food}脑袋`;
      if (rng.next() > 0.5) return `困困${animal}`;
      return `${animal}不吃${food}`;
    case 'lifeStateRate':
    default:
      if (rng.next() > 0.5) return pick(TOKENS_WORK, rng);
      if (rng.next() > 0.5) return pick(TOKENS_STATUS, rng);
      return pick([`${pick(TOKENS_SCENE, rng)}的${pick(TOKENS_ANIMAL, rng)}`, `晚点回信`, `不想${pick(NICKNAME_VERBS, rng)}`], rng);
  }
}

import agentsIndexLite from './agents_data/agents_index_lite.json';

// Use the lite version (500 agents) for initial UI to keep bundle size small
const VITE_AGENTS = agentsIndexLite as any[];

export const PREDEFINED_AGENTS: AgentBlueprint[] = (() => {
  // Vite environment: return the imported index
  if (typeof (import.meta as any).glob === 'function') {
    return VITE_AGENTS;
  }
  
  // Node.js environment: generate agents for dump scripts
  const rng = new SeededRandom(54321);
  const arr: AgentBlueprint[] = [];
  for (let i = 1; i <= 10000; i++) {
    const gender = 'female';
    const age = Math.floor(rng.next() * (55 - 18 + 1)) + 18;
    let occupationOptions = [];
    if (age <= 22) {
      occupationOptions = ["学生", "在校生", "实习生", "待业", "兼职模特", "画师", "自由职业"];
    } else if (age > 35) {
      occupationOptions = ["企业高管", "大学教师", "医生", "资深律师", "店长", "公司创始人", "投资人", "自由撰稿人"];
    } else {
      occupationOptions = OCCUPATIONS;
    }
    const occupation = pick(occupationOptions, rng);
    const location = pick(LOCATIONS, rng);
    const sp = generateSelfPresentation(rng, age, occupation);
    const realName = pick(SURNAMES, rng) + pick(GIVEN_NAMES_F, rng);
    const name = buildNickname(rng, sp, age, realName, location.replace('市', ''));
    const avatarSeed = `${i}_${gender}_${name}`;
    const avatar = generateCommunityAvatar(rng, avatarSeed, sp, gender);
    const EXCLUSIVE_PAIRS: [string, string][] = [
      ["温柔", "暴躁"],
      ["温柔", "冷漠"],
      ["内向", "社牛"],
      ["内向", "外向"],
      ["理智", "感性"],
      ["悲观", "乐观"],
      ["固执", "随便"],
      ["话痨", "沉默"],
      ["自信", "自卑"],
      ["乖巧", "叛逆"],
      ["热情", "冷漠"],
      ["单纯", "老练"],
      ["冲动", "冷静"],
      ["独立", "依赖"],
      ["勤奋", "懒惰"],
      ["诚实", "虚伪"],
      ["谦虚", "骄傲"],
      ["坚强", "脆弱"],
      ["直率", "委婉"],
      ["严谨", "马虎"]
    ];

    const pickTraits = (count: number) => {
      const selected: string[] = [];
      const pool = [...TRAITS];
      while (selected.length < count && pool.length > 0) {
        const idx = Math.floor(rng.next() * pool.length);
        const trait = pool.splice(idx, 1)[0];
        
        // Check if trait is compatible with already selected traits
        const isConflict = selected.some(s => 
          EXCLUSIVE_PAIRS.some(pair => (pair[0] === s && pair[1] === trait) || (pair[1] === s && pair[0] === trait))
        );
        
        if (!isConflict) {
          selected.push(trait);
        }
      }
      return selected;
    };

    const traits = pickTraits(Math.floor(rng.next() * 3) + 3); // Pick 3-5 traits
    
    arr.push({
      id: `agent_${i}`,
      name,
      avatar,
      gender,
      age,
      location,
      occupation,
      traits,
      background: `你是一个深度的虚拟人类角色。职业倾向是${occupation}... [Generated Persona]`,
      bio: pick(BIOS, rng),
      posts: [],
      selfPresentation: sp,
      realName,
      physical: pick([
        "black long straight hair, clean skin",
        "brown wavy hair, casual style",
        "short bob hair, energetic look",
        "ponytail, sporty vibe",
        "glasses, intellectual look",
        "slight makeup, elegant features",
        "natural look, messy hair",
        "dyed hair, fashionable",
        "round face, cute expressions",
        "slim face, cool and calm look"
      ], rng)
    });
  }
  return arr;
})();

// Helper to load the full metadata for a specific agent lazily
export async function loadFullAgent(id: string): Promise<AgentBlueprint | null> {
  if (typeof (import.meta as any).glob !== 'function') return null;
  
  try {
    const modules = import.meta.glob('./agents_data/*/meta.json');
    const path = Object.keys(modules).find(p => p.includes(`_${id}_`));
    
    if (path) {
      const mod = await modules[path]() as any;
      return mod.default || mod;
    }
    return null;
  } catch (err) {
    console.error("Failed to load full agent data for", id, err);
    return null;
  }
}
