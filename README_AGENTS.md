# AI 社交智能体人格系统手册

本项目实现了一个包含 **10,000+** 独特人格的社交仿真系统。每个智能体都有独立的人格背景、行为参数和社交逻辑。

## 1. 核心人格参数 (The Soul Parameters)

每个智能体的 `meta.json` 中包含以下核心行为坐标：

*   **压抑指数 (suppressionIndex)**: 0.0 - 1.0。
    *   越高越倾向于隐藏真实欲望，表达委婉、克制、闷骚。
    *   低压抑者表达直接、火辣。
*   **开放指数 (opennessIndex)**: 0.0 - 1.0。
    *   越高越容易接受深度情感/暧昧内容，内心向往浪漫。
    *   高开放 + 高压抑 = 典型的“欲拒还迎”，拉扯感最强。
*   **社交能量 (socialEnergy)**: 0.0 - 1.0。
    *   决定回复的字数和积极性。数值低时回复会显得敷衍、简短。
*   **防备心 (defensiveLevel)**: 决定对隐私问题的回避程度。
*   **网感 (internetNativeLevel)**: 决定是否使用网络流行语和梗。

## 2. 目录结构

*   `src/lib/agents.ts`: 智能体加载核心。当前配置为从磁盘 `agents_data` 目录动态加载。
*   `src/lib/agents_data/`: 物理存档目录。每个智能体拥有一个文件夹，包含 `meta.json` 档案。
*   `scripts/`: 工具脚本目录。

## 3. 工具脚本说明

所有的脚本建议使用 `npx tsx` 运行。

### A. 导出/同步脚本 (`scripts/dumpAgents.ts`)
*   **作用**: 将 `agents.ts` 中定义的逻辑批量生成并导出到 `agents_data` 文件夹。
*   **用法**: `npx tsx scripts/dumpAgents.ts`
*   **注意**: 导出时会自动为文件夹增加唯一 ID 后缀，防止重名覆盖。

### B. 批量更新脚本 (`scripts/batchUpdateAgents.ts`)
*   **作用**: 当你需要对已存在的 10,000 个 JSON 文件进行统一修改时（例如统一增加某个属性、调整某类人的性格参数），使用此脚本。
*   **用法**: 修改脚本内的 `transform` 逻辑部分，然后运行 `npx tsx scripts/batchUpdateAgents.ts`。

### C. 匹配与过滤逻辑
*   匹配系统位于 `src/lib/gemini.ts` 的 `getMatchingAgent` 函数中。
*   它支持性别过滤、年龄段过滤，并会自动排除用户已经认识（contacts 中已存在）的智能体，确保不会重复遇到。

## 4. 扩展建议
*   **头像关联**: 目前头像路径在 `meta.json` 中定义。可以通过批量更新脚本将具体的图片路径与文件夹一一对应。
*   **动态性格**: 可以在 `batchUpdateAgents.ts` 中编写逻辑，根据用户的聊天频率定期微调这些 JSON 文件中的 `socialEnergy` 或 `romanceLevel`。
