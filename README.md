<!--
  个人主页 · 幻想星辰
  主图由 scripts/build-hero.py 生成；数据卡片由 scripts/build-cards.mjs 生成并由 GitHub Actions 每日刷新。
  想改文案直接改这里，图片不要手改。
-->

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://github.com/FantasyStarry/FantasyStarry/raw/main/assets/hero-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="https://github.com/FantasyStarry/FantasyStarry/raw/main/assets/hero-light.svg">
    <img src="https://github.com/FantasyStarry/FantasyStarry/raw/main/assets/hero-light.svg" width="100%" alt="幻想星辰 · FantasyStarry — 把想法做成工具，把工具做成习惯">
  </picture>
</p>

## 01 · 关于我

### 白天做工业软件，晚上造工具。

工作里常和工业现场打交道：六维力传感器的串口通信、Modbus 报文的字节序、车间里扫码流转的每一道工序。
下班后的终端里，则是 Rust 小工具、TypeScript 插件，和一堆想让 AI 替我跑腿的脚本。

最近把大部分精力放在 **DeepSeek Harness（DSH）插件生态** 上 —— 让终端、待办和 token 账单，都变成能自己长出来的东西。

<p>
  <code>全栈开发</code>&nbsp;
  <code>嵌入式上位机</code>&nbsp;
  <code>AI Agent 工具</code>&nbsp;
  <code>终端重度用户</code>
</p>

## 02 · 技术栈

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://skillicons.dev/icons?i=ts%2Cjs%2Crust%2Cpython%2Ccs%2Cjava%2Cgo%2Cdart%2Creact%2Cnextjs%2Cnodejs%2Cmysql%2Cgit%2Cgithub%2Cdocker%2Clinux&amp;theme=dark&amp;perline=8">
    <source media="(prefers-color-scheme: light)" srcset="https://skillicons.dev/icons?i=ts%2Cjs%2Crust%2Cpython%2Ccs%2Cjava%2Cgo%2Cdart%2Creact%2Cnextjs%2Cnodejs%2Cmysql%2Cgit%2Cgithub%2Cdocker%2Clinux&amp;theme=light&amp;perline=8">
    <img src="https://skillicons.dev/icons?i=ts%2Cjs%2Crust%2Cpython%2Ccs%2Cjava%2Cgo%2Cdart%2Creact%2Cnextjs%2Cnodejs%2Cmysql%2Cgit%2Cgithub%2Cdocker%2Clinux&amp;theme=light&amp;perline=8" alt="TypeScript · JavaScript · Rust · Python · C# · Java · Go · Dart · React · Next.js · Node.js · MySQL · Git · GitHub · Docker · Linux">
  </picture>
</p>

<p align="center"><sub>前端 React / Next.js &nbsp;·&nbsp; 后端 Spring Boot / Node &nbsp;·&nbsp; 桌面 WPF &nbsp;·&nbsp; 嵌入式 Modbus 与串口调试</sub></p>

## 03 · 数据一览

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://github.com/FantasyStarry/FantasyStarry/raw/main/assets/cards/stats-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="https://github.com/FantasyStarry/FantasyStarry/raw/main/assets/cards/stats-light.svg">
    <img src="https://github.com/FantasyStarry/FantasyStarry/raw/main/assets/cards/stats-light.svg" width="400" alt="仓库、星标、关注者与近一年贡献">
  </picture>
  &nbsp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://github.com/FantasyStarry/FantasyStarry/raw/main/assets/cards/langs-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="https://github.com/FantasyStarry/FantasyStarry/raw/main/assets/cards/langs-light.svg">
    <img src="https://github.com/FantasyStarry/FantasyStarry/raw/main/assets/cards/langs-light.svg" width="400" alt="语言分布">
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://github.com/FantasyStarry/FantasyStarry/raw/main/assets/cards/heatmap-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="https://github.com/FantasyStarry/FantasyStarry/raw/main/assets/cards/heatmap-light.svg">
    <img src="https://github.com/FantasyStarry/FantasyStarry/raw/main/assets/cards/heatmap-light.svg" width="100%" alt="近一年贡献热力图">
  </picture>
</p>

<p align="center"><sub>数据取自 GitHub API，由 Actions 每天 11:00（北京时间）自动刷新</sub></p>

## 04 · 精选项目

| 项目 | 一句话 |
| :--- | :--- |
| **[dsh-todo-time-log](https://github.com/FantasyStarry/dsh-todo-time-log)**<br><sub>`TypeScript` · DSH 插件</sub> | 把待办变成时间账本：自动记录创建与完成时间，用表格、看板、甘特图和日历四种视图看清真实耗时。 |
| **[dsh-orca](https://github.com/FantasyStarry/dsh-orca)**<br><sub>`TypeScript` · DSH 插件</sub> | 运行在 DSH 内核里的终端前端：流式渲染、工具调用卡片、分级审批规则，零内核改动、卸载无残留。 |
| **[dsh-token-stats](https://github.com/FantasyStarry/dsh-token-stats)**<br><sub>`JavaScript` · DSH 插件</sub> | 按天、按模型拆分 token 用量，把账单换算成人民币，热力图、7/30 天明细和 CSV 一并奉上。 |
| **[workshop-system](https://github.com/FantasyStarry/workshop-system)**<br><sub>`Java` · Spring Boot + React</sub> | 预制构件车间的全流程管理：订单、追溯、扫码流转、工序质检与实时进度，配套微信小程序。 |
| **[fund-flow-dashboard](https://github.com/FantasyStarry/fund-flow-dashboard)**<br><sub>`Python` · 轻量 Web</sub> | 基金实时行情看板，用极简技术栈做出金融终端般的数据密度与响应式体验。 |
| **[nexo-note](https://github.com/FantasyStarry/nexo-note)**<br><sub>`Rust` · CLI</sub> | 本地 Markdown 知识库命令行：分类、标签、搜索、版本管理，可被 agent 通过 skill 直接调用。 |

<p align="right"><sub><a href="https://github.com/FantasyStarry?tab=repositories">全部仓库 →</a></sub></p>

## 05 · 最近在折腾

- 🐋 **DSH 插件** · Orca 终端前端、token 账单、待办时间日志，正在把终端之外的工作流也搬进终端。
- 🦀 **Rust** · 一个本地 Markdown 知识库 CLI，试着让「记笔记」变成 agent 能直接调用的一等公民。
- 🔧 **工控上位机** · WPF + Modbus 的六维力调试台，还在持续打磨。
- 📈 **基金小工具** · 估值看板与资金流看板，纯粹因为自己每天都要看。

## 06 · 找到我

<p align="center">
  <a href="https://github.com/FantasyStarry"><img src="https://img.shields.io/badge/GitHub-FantasyStarry-4E5FD6?style=flat-square&amp;logo=github&amp;logoColor=white" alt="GitHub"></a>
  <a href="mailto:LeoMax020826@outlook.com"><img src="https://img.shields.io/badge/Email-LeoMax020826%40outlook.com-C8483B?style=flat-square&amp;logo=gmail&amp;logoColor=white" alt="Email"></a>
  <a href="https://github.com/FantasyStarry?tab=repositories"><img src="https://img.shields.io/badge/Repos-ALL-4E5FD6?style=flat-square&amp;logo=git&amp;logoColor=white" alt="Repositories"></a>
  <img src="https://komarev.com/ghpvc/?username=FantasyStarry&amp;label=VISITORS&amp;color=6B7394&amp;style=flat-square" alt="Visitors">
</p>

<p align="center"><sub>✨ 谢谢你路过这片星海 · 愿你我都能成为自己的光</sub></p>