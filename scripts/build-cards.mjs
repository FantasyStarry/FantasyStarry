#!/usr/bin/env node
/**
 * FantasyStarry 主页自托管 SVG 数据卡片生成器
 * ---------------------------------------------------------------
 * 数据全部来自 GitHub 官方接口，渲染为自包含 SVG（无脚本、无外部字体、无位图）：
 *   - 仓库列表：GET /users/{owner}/repos?per_page=100&type=owner（过滤 fork）
 *   - 语言分布：GET /repos/{owner}/{repo}/languages，累计 bytes，取前 5 + 「其他」
 *   - 贡献日历：GraphQL contributionsCollection（最近一年）
 *               失败时回退到 https://github.com/users/{owner}/contributions 的 HTML
 * 输出：assets/cards/{stats,langs,heatmap}-{dark,light}.svg
 *
 * 用法：GITHUB_TOKEN=xxx node scripts/build-cards.mjs
 *       （未设置时依次尝试 GITHUB_TOKEN / GH_TOKEN / 本机 gh auth token）
 * 失败时以非 0 退出，且不会写入空数据。Token 永远不会被打印。
 */

import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OWNER = 'FantasyStarry';
const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(REPO_ROOT, 'assets', 'cards');
const API = 'https://api.github.com';
const UA = 'FantasyStarry-profile-cards';
const FONT = "'Noto Sans SC','PingFang SC','Microsoft YaHei','Segoe UI',sans-serif";
const TOP_LANGS = 5;

const THEMES = {
  dark: {
    bg: '#0B1022',
    border: '#232C57',
    text: '#EAF0FF',
    muted: '#98A2C8',
    accent: ['#7C8CFF', '#63E6F0'],
    track: '#171F3D',
    heat: ['#121A38', '#17224A', '#3C4877', '#606DA5', '#8593D2', '#A9B8FF'],
  },
  light: {
    bg: '#FFFFFF',
    border: '#E3E7F2',
    text: '#10142B',
    muted: '#5A6485',
    accent: ['#4E5FD6', '#0E9FB5'],
    track: '#EDF0F8',
    heat: ['#EEF1F7', '#D8DEF5', '#B2BCEA', '#8C99DF', '#6677D4', '#4054C9'],
  },
};

function die(message) {
  console.error('[build-cards] ' + message);
  process.exit(1);
}

/* ------------------------------------------------------------------ *
 * Token
 * ------------------------------------------------------------------ */

function resolveToken() {
  const fromEnv = (process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '').trim();
  if (fromEnv) return fromEnv;
  try {
    const out = execFileSync('gh', ['auth', 'token'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 20000,
    });
    const token = out.trim();
    if (token) return token;
  } catch (error) {
    // 本机没装 gh 或未登录，交给下面的统一报错
  }
  die('未找到 GitHub Token：请设置 GITHUB_TOKEN / GH_TOKEN，或先执行 gh auth login。');
}

const TOKEN = resolveToken();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* ------------------------------------------------------------------ *
 * GitHub 请求
 * ------------------------------------------------------------------ */

async function gh(url, init, attempt) {
  const tries = attempt || 0;
  const headers = Object.assign(
    {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + TOKEN,
      'User-Agent': UA,
    },
    (init && init.headers) || {},
  );
  const response = await fetch(url, Object.assign({}, init, { headers }));
  if ((response.status === 429 || response.status >= 500) && tries < 3) {
    await sleep(1200 * (tries + 1));
    return gh(url, init, tries + 1);
  }
  return response;
}

async function readJson(response, what) {
  if (!response.ok) {
    let detail = '';
    try {
      const body = await response.json();
      if (body && body.message) detail = ' - ' + body.message;
    } catch (error) {
      detail = '';
    }
    throw new Error(what + ' 失败：HTTP ' + response.status + detail);
  }
  return response.json();
}

async function listRepos() {
  const all = [];
  for (let page = 1; page <= 10; page += 1) {
    const response = await gh(API + '/users/' + OWNER + '/repos?per_page=100&type=owner&page=' + page);
    const batch = await readJson(response, '读取仓库列表');
    if (!Array.isArray(batch)) throw new Error('仓库列表返回格式异常');
    all.push(...batch);
    if (batch.length < 100) break;
  }
  return all;
}

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  const runners = [];
  const size = Math.min(limit, items.length);
  for (let i = 0; i < size; i += 1) {
    runners.push((async () => {
      while (cursor < items.length) {
        const index = cursor;
        cursor += 1;
        results[index] = await worker(items[index], index);
      }
    })());
  }
  await Promise.all(runners);
  return results;
}

async function collectLanguages(repos) {
  const totals = new Map();
  await mapLimit(repos, 5, async (repo) => {
    const response = await gh(API + '/repos/' + OWNER + '/' + repo.name + '/languages');
    if (!response.ok) {
      console.warn('[build-cards] 跳过语言数据：' + repo.name + '（HTTP ' + response.status + '）');
      return;
    }
    const body = await response.json();
    for (const name of Object.keys(body)) {
      const bytes = Number(body[name]) || 0;
      if (bytes > 0) totals.set(name, (totals.get(name) || 0) + bytes);
    }
  });
  const rows = Array.from(totals.entries())
    .map(([name, bytes]) => ({ name, bytes }))
    .sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name));
  if (!rows.length) throw new Error('语言数据为空，已终止（不生成空卡片）');
  const total = rows.reduce((sum, row) => sum + row.bytes, 0);
  const head = rows.slice(0, TOP_LANGS);
  const tail = rows.slice(TOP_LANGS);
  const tailBytes = tail.reduce((sum, row) => sum + row.bytes, 0);
  if (tailBytes > 0) head.push({ name: '其他 OTHERS', bytes: tailBytes, merged: true });
  return { rows: head, total, all: rows };
}

/* ------------------------------------------------------------------ *
 * 贡献数据
 * ------------------------------------------------------------------ */

async function contributionsGraphQL() {
  const to = new Date();
  const from = new Date(to.getTime() - 364 * 24 * 60 * 60 * 1000);
  const query = [
    'query($login:String!,$from:DateTime!,$to:DateTime!){',
    '  user(login:$login){',
    '    contributionsCollection(from:$from,to:$to){',
    '      contributionCalendar{',
    '        totalContributions',
    '        weeks{ contributionDays{ date contributionCount } }',
    '      }',
    '    }',
    '  }',
    '}',
  ].join('\n');
  const response = await gh(API + '/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query,
      variables: { login: OWNER, from: from.toISOString(), to: to.toISOString() },
    }),
  });
  const body = await readJson(response, 'GraphQL 查询贡献日历');
  if (Array.isArray(body.errors) && body.errors.length) {
    throw new Error('GraphQL 返回错误：' + body.errors[0].message);
  }
  const user = body && body.data && body.data.user;
  const calendar = user && user.contributionsCollection && user.contributionsCollection.contributionCalendar;
  if (!calendar || !Array.isArray(calendar.weeks) || !calendar.weeks.length) {
    throw new Error('GraphQL 贡献日历为空');
  }
  const days = [];
  for (const week of calendar.weeks) {
    for (const day of week.contributionDays || []) {
      days.push({ date: day.date, count: Number(day.contributionCount) || 0 });
    }
  }
  if (!days.length) throw new Error('GraphQL 贡献日历没有日期数据');
  const sum = days.reduce((acc, day) => acc + day.count, 0);
  return { total: Number(calendar.totalContributions) || sum, days, source: 'graphql' };
}

async function contributionsHtml() {
  const response = await fetch('https://github.com/users/' + OWNER + '/contributions', {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; FantasyStarry-profile-cards)' },
  });
  if (!response.ok) throw new Error('贡献页请求失败：HTTP ' + response.status);
  const html = await response.text();
  const startMatch = html.match(/data-from="(\d{4}-\d{2}-\d{2})/);
  const totalMatch = html.match(/([\d,]+)\s+contributions?\s+in the last year/);
  if (!startMatch || !totalMatch) throw new Error('贡献页结构解析失败（缺少起始日期或总贡献数）');
  const start = new Date(startMatch[1] + 'T00:00:00Z');
  const days = [];
  const pattern = /<tool-tip[^>]*for="contribution-day-component-(\d+)-(\d+)"[^>]*>([\s\S]*?)<\/tool-tip>/g;
  let match = pattern.exec(html);
  while (match) {
    const week = Number(match[1]);
    const weekday = Number(match[2]);
    const label = match[3];
    const counted = label.match(/(\d+)\s+contributions?/);
    const count = counted ? Number(counted[1]) : /No contributions/.test(label) ? 0 : null;
    if (count !== null) {
      const date = new Date(start.getTime() + (week * 7 + weekday) * 86400000);
      days.push({ date: date.toISOString().slice(0, 10), count });
    }
    match = pattern.exec(html);
  }
  if (days.length < 300) throw new Error('贡献页结构解析失败（仅解析到 ' + days.length + ' 天）');
  return { total: Number(totalMatch[1].replace(/,/g, '')) || 0, days, source: 'html' };
}

async function collectContributions() {
  try {
    return await contributionsGraphQL();
  } catch (error) {
    console.warn('[build-cards] GraphQL 取贡献失败（' + error.message + '），改用贡献页 HTML 兜底。');
  }
  return contributionsHtml();
}

/* ------------------------------------------------------------------ *
 * 日历网格
 * ------------------------------------------------------------------ */

function dayStamp(dateString) {
  const parts = String(dateString).split('-').map(Number);
  return Math.floor(Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000);
}

function buildCalendar(days) {
  const counts = new Map();
  let min = Infinity;
  let max = -Infinity;
  for (const day of days) {
    const stamp = dayStamp(day.date);
    if (!Number.isFinite(stamp)) continue;
    counts.set(stamp, (counts.get(stamp) || 0) + day.count);
    if (stamp < min) min = stamp;
    if (stamp > max) max = stamp;
  }
  if (!Number.isFinite(min)) throw new Error('贡献数据为空');
  const start = min - new Date(min * 86400000).getUTCDay();
  const columns = Math.ceil((max - start + 1) / 7);
  const weeks = [];
  const months = [];
  for (let column = 0; column < columns; column += 1) {
    const cells = [];
    for (let row = 0; row < 7; row += 1) {
      const stamp = start + column * 7 + row;
      cells.push(stamp >= min && stamp <= max && counts.has(stamp) ? counts.get(stamp) : null);
    }
    weeks.push(cells);
    months.push(new Date((start + column * 7) * 86400000).getUTCMonth() + 1);
  }
  return { weeks, months, columns };
}

function levelScale(days) {
  const positives = days.map((day) => day.count).filter((count) => count > 0).sort((a, b) => a - b);
  const max = positives.length ? positives[positives.length - 1] : 1;
  const seeds = [1, Math.ceil(max * 0.18), Math.ceil(max * 0.38), Math.ceil(max * 0.62), Math.ceil(max * 0.85)];
  const thresholds = [];
  for (const seed of seeds) {
    thresholds.push(Math.max(seed, thresholds.length ? thresholds[thresholds.length - 1] + 1 : 1));
  }
  return (count) => {
    if (!count) return 0;
    let level = 1;
    for (let i = 0; i < thresholds.length && count >= thresholds[i]; i += 1) level = i + 1;
    return Math.min(level, 5);
  };
}

/* ------------------------------------------------------------------ *
 * SVG 基础工具
 * ------------------------------------------------------------------ */

function esc(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function el(tag, attrs, children) {
  const quote = '"';
  let head = '<' + tag;
  if (attrs) {
    for (const key of Object.keys(attrs)) {
      const value = attrs[key];
      if (value === null || value === undefined || value === false) continue;
      head += ' ' + key + '=' + quote + String(value) + quote;
    }
  }
  const inner = children === null || children === undefined
    ? ''
    : Array.isArray(children)
      ? children.join('')
      : String(children);
  if (!inner) return head + '/>';
  return head + '>' + inner + '</' + tag + '>';
}

function frame(width, height, theme, label, body) {
  const defs = el('defs', {}, el('linearGradient', { id: 'accent', x1: '0', y1: '0', x2: '1', y2: '0' }, [
    el('stop', { offset: '0', 'stop-color': theme.accent[0] }),
    el('stop', { offset: '1', 'stop-color': theme.accent[1] }),
  ]));
  const border = el('rect', {
    x: '0.5',
    y: '0.5',
    width: String(width - 1),
    height: String(height - 1),
    rx: '18',
    fill: theme.bg,
    stroke: theme.border,
    'stroke-width': '1',
  });
  const open = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height
    + '" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="' + esc(label)
    + '" font-family="' + FONT + '">';
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + open + '\n' + defs + '\n' + border + '\n' + body + '\n</svg>\n';
}

function eyebrow(label, theme, x, y) {
  return el('text', {
    x: String(x === undefined ? 20 : x),
    y: String(y === undefined ? 24 : y),
    'font-size': '12',
    fill: 'url(#accent)',
    'letter-spacing': '1.2',
  }, esc(label));
}

function fmtPct(value) {
  if (!Number.isFinite(value) || value <= 0) return '0%';
  if (value < 0.1) return '<0.1%';
  return value.toFixed(1) + '%';
}

function fmtShare(share, bytes) {
  if (bytes > 0 && share <= 0) return '<0.1%';
  return share.toFixed(1) + '%';
}

// 按最大余数法把占比凑成 1 位小数且合计正好 100.0
function roundPercents(weights) {
  const total = weights.reduce((sum, weight) => sum + weight, 0) || 1;
  const raw = weights.map((weight) => (weight / total) * 1000);
  const units = raw.map((value) => Math.floor(value + 1e-9));
  let remainder = 1000 - units.reduce((sum, value) => sum + value, 0);
  const order = raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value + 1e-9) }))
    .sort((a, b) => b.fraction - a.fraction);
  let cursor = 0;
  while (remainder > 0 && order.length > 0) {
    units[order[cursor % order.length].index] += 1;
    cursor += 1;
    remainder -= 1;
  }
  return units.map((value) => value / 10);
}

/* ------------------------------------------------------------------ *
 * 卡片渲染
 * ------------------------------------------------------------------ */

function renderStats(input, theme) {
  const width = 420;
  const height = 190;
  const metrics = [
    { x: 115, y: 86, value: input.repoCount, label: '原创仓库 REPOS' },
    { x: 305, y: 86, value: input.stars, label: '星标 STARS' },
    { x: 115, y: 156, value: input.followers, label: '关注者 FOLLOWERS' },
    { x: 305, y: 156, value: input.contributions, label: '近一年贡献 CONTRIBUTIONS' },
  ];
  const parts = [eyebrow('数据 STATS', theme)];
  parts.push(el('line', { x1: '210', y1: '56', x2: '210', y2: '178', stroke: theme.border, 'stroke-width': '1', 'stroke-opacity': '0.6' }));
  parts.push(el('line', { x1: '20', y1: '124', x2: '400', y2: '124', stroke: theme.border, 'stroke-width': '1', 'stroke-opacity': '0.6' }));
  for (const metric of metrics) {
    parts.push(el('text', {
      x: String(metric.x),
      y: String(metric.y),
      'text-anchor': 'middle',
      'font-size': '30',
      'font-weight': '700',
      fill: theme.text,
      style: 'font-variant-numeric: tabular-nums',
    }, esc(String(metric.value))));
    parts.push(el('text', {
      x: String(metric.x),
      y: String(metric.y + 20),
      'text-anchor': 'middle',
      'font-size': '11',
      fill: theme.muted,
    }, esc(metric.label)));
  }
  return frame(width, height, theme, 'FantasyStarry 数据统计卡片', parts.join('\n'));
}

function renderLangs(input, theme) {
  const width = 420;
  const height = 190;
  const top = 50;
  const pitch = 22;
  const barX = 106;
  const barWidth = 252;
  const pctX = 400;
  const shares = roundPercents(input.rows.map((row) => row.bytes));
  const parts = [eyebrow('语言 LANGS', theme)];
  input.rows.forEach((row, index) => {
    const share = shares[index];
    const baseline = top + index * pitch + 9;
    const barY = top + index * pitch + 2;
    const filled = Math.max(3, (barWidth * share) / 100);
    parts.push(el('text', {
      x: '20',
      y: String(baseline),
      'font-size': '11',
      fill: theme.text,
    }, esc(row.name)));
    parts.push(el('rect', { x: String(barX), y: String(barY), width: String(barWidth), height: '6', rx: '3', fill: theme.track }));
    parts.push(el('rect', {
      x: String(barX),
      y: String(barY),
      width: filled.toFixed(1),
      height: '6',
      rx: '3',
      fill: 'url(#accent)',
      'fill-opacity': row.merged ? '0.55' : '1',
    }));
    parts.push(el('text', {
      x: String(pctX),
      y: String(baseline),
      'text-anchor': 'end',
      'font-size': '11',
      fill: theme.muted,
      style: 'font-variant-numeric: tabular-nums',
    }, esc(fmtShare(share, row.bytes))));
  });
  return frame(width, height, theme, 'FantasyStarry 语言分布卡片', parts.join('\n'));
}

function renderHeatmap(input, theme) {
  const width = 860;
  const height = 190;
  const cell = 11;
  const columns = input.weeks.length;
  const x0 = 20;
  const padding = 20;
  // 左右各留 20px 内边距，与 stats/langs 卡保持一致；53 列均分剩余宽度
  const gap = Math.max(3, (width - padding * 2 - columns * cell) / (columns - 1));
  const gridWidth = columns * cell + (columns - 1) * gap;
  const y0 = 64;
  const right = x0 + gridWidth;
  const parts = [eyebrow('贡献 ACTIVITY', theme, x0)];
  parts.push(el('text', {
    x: String(right),
    y: '24',
    'text-anchor': 'end',
    'font-size': '12',
    fill: theme.muted,
  }, [
    '共 ',
    el('tspan', {
      'font-size': '15',
      'font-weight': '700',
      fill: theme.text,
      style: 'font-variant-numeric: tabular-nums',
    }, esc(String(input.total))),
    ' 次',
  ]));
  const monthStarts = [];
  let previousMonth = -1;
  for (let column = 0; column < columns; column += 1) {
    const month = input.months[column];
    if (month !== previousMonth) {
      const labelX = x0 + column * (cell + gap);
      const labelWidth = month >= 10 ? 30 : 25;
      if (labelX + labelWidth <= right - 2) monthStarts.push({ x: labelX, month });
      previousMonth = month;
    }
  }
  // 只在月份切换的那一列打标签；相邻标签过近时丢弃靠前的一个（通常是首尾不满的残月），保证不重叠
  const monthLabels = [];
  for (const start of monthStarts) {
    while (monthLabels.length && start.x - monthLabels[monthLabels.length - 1].x < 42) monthLabels.pop();
    monthLabels.push(start);
  }
  for (const label of monthLabels) {
    parts.push(el('text', { x: String(label.x), y: '54', 'font-size': '10', fill: theme.muted }, label.month + '月'));
  }
  for (let column = 0; column < columns; column += 1) {
    const cells = input.weeks[column];
    for (let row = 0; row < 7; row += 1) {
      const count = cells[row];
      if (count === null) continue;
      parts.push(el('rect', {
        x: String(x0 + column * (cell + gap)),
        y: String(y0 + row * (cell + gap)),
        width: String(cell),
        height: String(cell),
        rx: '2.5',
        fill: theme.heat[input.level(count)],
      }));
    }
  }
  parts.push(el('text', {
    x: String(x0 + Math.round(gridWidth / 2)),
    y: '180',
    'text-anchor': 'middle',
    'font-size': '10',
    fill: theme.muted,
  }, '数据每日自动更新'));
  return frame(width, height, theme, 'FantasyStarry 近一年贡献热力图', parts.join('\n'));
}

/* ------------------------------------------------------------------ *
 * 主流程
 * ------------------------------------------------------------------ */

async function main() {
  const repos = (await listRepos()).filter((repo) => !repo.fork);
  if (!repos.length) throw new Error('没有取到任何非 fork 仓库，已终止');
  const stars = repos.reduce((sum, repo) => sum + (Number(repo.stargazers_count) || 0), 0);
  const user = await readJson(await gh(API + '/users/' + OWNER), '读取用户信息');
  const followers = Number(user.followers) || 0;
  const langs = await collectLanguages(repos);
  const contributions = await collectContributions();
  const calendar = buildCalendar(contributions.days);
  const level = levelScale(contributions.days);

  const statsData = {
    repoCount: repos.length,
    stars,
    followers,
    contributions: contributions.total,
  };
  const heatmapData = {
    weeks: calendar.weeks,
    months: calendar.months,
    total: contributions.total,
    level,
  };

  const files = [
    ['stats-dark.svg', renderStats(statsData, THEMES.dark)],
    ['stats-light.svg', renderStats(statsData, THEMES.light)],
    ['langs-dark.svg', renderLangs(langs, THEMES.dark)],
    ['langs-light.svg', renderLangs(langs, THEMES.light)],
    ['heatmap-dark.svg', renderHeatmap(heatmapData, THEMES.dark)],
    ['heatmap-light.svg', renderHeatmap(heatmapData, THEMES.light)],
  ];

  await mkdir(OUT_DIR, { recursive: true });
  for (const [name, svg] of files) {
    await writeFile(join(OUT_DIR, name), svg, 'utf8');
  }

  const top = langs.rows
    .filter((row) => !row.merged)
    .slice(0, 3)
    .map((row) => row.name + ' ' + fmtPct((row.bytes / langs.total) * 100))
    .join(' / ');
  console.log('[build-cards] repos=' + statsData.repoCount
    + ' stars=' + statsData.stars
    + ' followers=' + statsData.followers
    + ' contributions=' + statsData.contributions
    + ' (' + contributions.source + ')'
    + ' langs=' + top
    + ' -> ' + files.length + ' svg @ assets/cards');
}

main().catch((error) => {
  die(error && error.message ? error.message : String(error));
});
