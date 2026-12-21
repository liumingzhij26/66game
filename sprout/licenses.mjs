// 各发行版共用仓库中的许可原文，避免更新条款时漏掉单文件或网站。
import { readFileSync } from 'node:fs';

const documents = ['COMMERCIAL.md', 'ASSETS-LICENSE.md', 'THIRD-PARTY-NOTICES.md', 'LICENSE'];
export const licenses = [
  '星芽奇旅 · Copyright (C) 2026 星芽奇旅项目贡献者',
  '当前游戏版本仅供个人学习，请勿商用。第三方形象与声音请向各自的版权公司或其他权利人申请授权，项目作者无权代为授权。',
  '自有代码按 GNU AGPL 第 3 版（AGPL-3.0-only）提供，不提供任何担保。项目仅受理自有代码的闭源许可申请。',
  ...documents.map(name => '【' + name + '】\n' + readFileSync(new URL('../' + name, import.meta.url), 'utf8')),
].join('\n\n');
