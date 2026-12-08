# 算明白 SuanMingBai

> 政策的事，算明白再说。

**15 个政策计算器 + 10 城参数库**，方案快照保存在本站 PostgreSQL（匿名 Cookie 隔离），参数逐项标注来源。

[![CI](https://github.com/DeXuan/suanmingbai/actions/workflows/ci.yml/badge.svg)](https://github.com/DeXuan/suanmingbai/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

## 为什么做这个

政策文章里反复解释却很少有人替你算的账：医保能报多少、公积金能省多少、个税能退多少、落户还差几分。
「算明白」把这些规则变成可直接输入的计算器：填入你的数字，得到你的结果，并告诉你每个参数出自哪里。

## 功能

### 15 个计算器

| 场景 | 计算器 |
|---|---|
| 医保 | 医保门诊报销、医保个人账户、长护险待遇 |
| 社保 | 养老金测算、生育津贴、失业保险金、工伤赔偿 |
| 住房 | 公积金贷款、房贷提前还款、房贷利率转换、公积金提取 |
| 收入 | 个税汇算、年终奖计税 |
| 城市 | 落户积分、城市参数库 |
| 消费 | 国补到手价 |

### 产品能力

- **城市参数库**：上海、北京、广州、深圳、杭州、成都、南京、武汉、西安、重庆 10 城，逐项标注 `高可信 / 中可信 / 估算值`，未核实字段显示「未核实」，不编造数字。
- **参数与来源**：独立页面汇总全部政策参数的取值、来源与口径说明，可按计算器/关键词检索。
- **分享链接**：任意计算器的输入可一键编码进 URL，复制链接即可还原同一组测算条件。
- **打印 / 导出**：结果区支持浏览器打印（自动隐藏导航与按钮）与导出 JSON。
- **城市对比**：城市参数库支持勾选最多 3 个城市并排比较关键指标。
- **方案对比与历史**：每个计算器可保存多个方案，对比差异并导出 CSV。

## 截图

| 首页 | 计算器 |
|---|---|
| ![首页](docs/screenshots/home.png) | ![公积金贷款](docs/screenshots/calculator-housing-fund.png) |

| 城市参数库 | 参数与来源 |
|---|---|
| ![城市参数库](docs/screenshots/city-params.png) | ![参数与来源](docs/screenshots/sources.png) |

## 快速开始

```bash
npm ci
npm run dev          # http://127.0.0.1:5181/web/suanmingbai/
npm test             # Vitest 单元测试
npm run test:e2e     # Playwright E2E（首次需 npx playwright install chromium）
npm run build        # tsc + vite build
npm run lint
```

## 架构

```
src/
├── components/          # ErrorBoundary / Layout / CalcResult / ComparePanel / SavePlanBar / Field / ShareButton
├── pages/               # 首页 / 15 个计算器页 / 城市参数库 / 参数与来源 / 历史 / 关于
├── hooks/               # useTheme / useCalcHistory / useShareState
├── lib/
│   ├── calculators/     # 15 个纯函数计算器：(input) => CalcOutcome
│   ├── compareColumns.ts
│   ├── api.ts           # 同源数据服务客户端（/toolapi）
│   ├── share.ts         # URL 分享状态编解码
│   └── format.ts
├── data/
│   ├── policies.json    # 全国政策参数库（version / updatedAt / sources）
│   ├── registry.ts      # 参数注册表（参数 → 值 → 来源）
│   └── cities/          # 10 城参数库（JSON + 类型化加载器）
└── types/
```

设计原则：

- **计算与数据分离**：计算器是纯函数，政策参数集中在 JSON，便于核对与更新。
- **服务端持久化**：方案快照写入 PostgreSQL（同源 `/toolapi`），匿名签名 Cookie 区分用户；无账号、无第三方分析 SDK；CSP `connect-src 'self'` 仅允许同源请求。
- **口径可追溯**：每个参数节点带 `sources`，引用知识库政策文章或法规文号。

## 数据服务（PostgreSQL）

方案快照通过同源 `/toolapi` 写入 PostgreSQL（服务端代码：[tool-data-service](https://github.com/DeXuan/tool-data-service)）：

- 匿名签名 Cookie（`tool_uid`）区分用户，无账号体系；
- 表 `calc_snapshots` 保存 input/outcome JSONB，每个计算器最多 5 条；
- 本地 sessionStorage 仅作为离线缓存，API 不可用时自动降级；
- CSP 为 `connect-src 'self'`，仅允许同源请求。

## 测试与质量

- **200 个 Vitest 单元测试 + 19 个 Playwright E2E**，覆盖 15 个计算器、分享链接、参数注册表与城市对比。
- CI（GitHub Actions）执行 lint / test / build / e2e。
- Lighthouse（desktop）：Performance / Accessibility / Best Practices 均为 100。

## 数据来源与免责声明

政策参数来自公开政策文件、统计公报与知识库文章的交叉核对。政策会调整、各地口径存在差异，计算结果仅用于学习与参考，不构成决策依据；实际办理请以当地主管部门最新公布为准。

## 设计参考

- [OpenFisca](https://github.com/openfisca/openfisca-core)：规则即代码、核心引擎与地方参数包解耦、参数注册表思想。
- [PolicyEngine](https://github.com/PolicyEngine/policyengine-us)：结果依据透明、版本与校准说明。

## License

MIT
