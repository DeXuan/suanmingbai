import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import styles from './HomePage.module.css';

interface Entry {
  to: string;
  mark: string;
  name: string;
  desc: string;
  tag: string;
}

interface Group {
  title: string;
  subtitle: string;
  entries: Entry[];
}

const GROUPS: Group[] = [
  {
    title: '买房与住房',
    subtitle: '从贷款到提前还款，再到公积金提取',
    entries: [
      {
        to: '/housing-fund',
        mark: '房',
        name: '公积金贷款',
        desc: '等额本息/等额本金双算法，公积金 vs 商贷总利息差一目了然',
        tag: '买房必算',
      },
      {
        to: '/mortgage-prepay',
        mark: '贷',
        name: '房贷提前还款',
        desc: '缩期 vs 减月供，两种方案各能省多少利息；支持填写违约金算净节省',
        tag: '还贷必算',
      },
      {
        to: '/mortgage-rate',
        mark: '率',
        name: '房贷利率转换',
        desc: 'LPR + 基点换算新利率，按剩余本金重算月供，对比转换前后月供与总利息差',
        tag: '存量房贷',
      },
      {
        to: '/housing-fund-withdraw',
        mark: '取',
        name: '公积金提取',
        desc: '租房（上海/北京/深圳/其他城市）、购房、还贷三种场景，算出可提取额度与依据',
        tag: '账户变现',
      },
    ],
  },
  {
    title: '工资与个税',
    subtitle: '每年汇算和年终奖发放前算一算',
    entries: [
      {
        to: '/income-tax',
        mark: '税',
        name: '个税汇算',
        desc: '七级累进税率 + 专项附加扣除，算出应退或应补税额',
        tag: '每年一次',
      },
      {
        to: '/year-end-bonus',
        mark: '奖',
        name: '年终奖计税',
        desc: '单独计税 vs 并入综合所得，两种方案总税负对比，直接给出更省方案',
        tag: '每年一次',
      },
    ],
  },
  {
    title: '社保与医保',
    subtitle: '看病、养老、失业、工伤的待遇测算',
    entries: [
      {
        to: '/medical',
        mark: '医',
        name: '医保门诊报销',
        desc: '起付线、报销比例、年度限额三段式计算，支持上海/江西/葫芦岛三地口径对比',
        tag: '高频',
      },
      {
        to: '/medical-account',
        mark: '账',
        name: '医保个人账户',
        desc: '在职按缴费基数 2% 划入、单位比例可调；退休按当地定额，算出每月到账与年度累计',
        tag: '每月到账',
      },
      {
        to: '/pension',
        mark: '养',
        name: '养老金测算',
        desc: '基础养老金 + 个人账户养老金，按缴费年限与指数估算月领取额',
        tag: '长期规划',
      },
      {
        to: '/long-term-care',
        mark: '护',
        name: '长护险待遇',
        desc: '按失能等级、参保类型与当地人均可支配收入，测算月报销额与年度上限',
        tag: '照护刚需',
      },
      {
        to: '/unemployment-benefit',
        mark: '业',
        name: '失业保险金',
        desc: '按累计缴费年限确定 12/18/24 个月上限，算出可领总额与领取期间医保代缴',
        tag: '失业保障',
      },
      {
        to: '/work-injury',
        mark: '伤',
        name: '工伤赔偿',
        desc: '1~10 级一次性伤残补助金，本人工资按社平 60%~300% 自动封顶保底',
        tag: '工伤维权',
      },
    ],
  },
  {
    title: '生育与家庭',
    subtitle: '产假与津贴',
    entries: [
      {
        to: '/maternity-allowance',
        mark: '育',
        name: '生育津贴',
        desc: '按单位月平均工资与产假天数计发，剖宫产、多胞胎自动加成，津贴低于工资时算单位补差',
        tag: '生育必算',
      },
    ],
  },
  {
    title: '城市生活',
    subtitle: '落户与城市参数速查',
    entries: [
      {
        to: '/settlement-points',
        mark: '户',
        name: '落户积分',
        desc: '年龄、学历与职称（取高）、社保年限与基数、纳税逐项计分，对比 120 分标准线',
        tag: '城市生活',
      },
      {
        to: '/cities',
        mark: '城',
        name: '城市参数库',
        desc: '10 个主要城市的医保、公积金、社平工资与落户参数速查，标注可信度与未核实项',
        tag: '参数速查',
      },
    ],
  },
  {
    title: '消费补贴',
    subtitle: '买东西前先看补贴规则',
    entries: [
      {
        to: '/subsidy',
        mark: '补',
        name: '国补到手价',
        desc: '家电 6 类 + 数码 4 类补贴规则，输入售价直接算到手价',
        tag: '购物前',
      },
    ],
  },
];

export default function HomePage(): ReactNode {
  const [keyword, setKeyword] = useState('');
  const query = keyword.trim().toLowerCase();
  const visibleGroups = GROUPS.map((group) => ({
    ...group,
    entries: query
      ? group.entries.filter((entry) =>
          `${entry.name} ${entry.desc} ${entry.tag}`.toLowerCase().includes(query),
        )
      : group.entries,
  })).filter((group) => group.entries.length > 0);
  const matchCount = visibleGroups.reduce((sum, group) => sum + group.entries.length, 0);

  return (
    <div className={styles.wrap}>
      <section className={styles.hero}>
        <h1>
          政策计算，<span className={styles.grad}>算明白</span>
        </h1>
        <p>
          覆盖医保、公积金、个税、养老金等 15 类高频场景。所有参数标注来源，
          计算在浏览器本地完成，方案快照仅保存于本站数据库、不向第三方发送。
        </p>
        <div className={styles.meta}>
          <span>15 个计算器</span>
          <span className={styles.dot}>·</span>
          <span>10 城参数库</span>
          <span className={styles.dot}>·</span>
          <span>参数标注来源</span>
          <span className={styles.dot}>·</span>
          <span>同源 API</span>
        </div>
      </section>

      <section className={styles.search}>
        <label className={styles.searchLabel} htmlFor="home-search">
          搜索计算器
        </label>
        <div className={styles.searchBox}>
          <input
            id="home-search"
            type="search"
            value={keyword}
            placeholder="按名称、描述或标签搜索，如 公积金 / 个税 / 落户"
            onChange={(e) => setKeyword(e.target.value)}
          />
          {keyword ? (
            <button type="button" className={styles.clearBtn} onClick={() => setKeyword('')}>
              清空
            </button>
          ) : null}
        </div>
        {query ? (
          <span className={styles.searchCount} role="status">
            匹配到 {matchCount} 个计算器
          </span>
        ) : null}
      </section>

      <section className={styles.groups} aria-label="计算器列表">
        {visibleGroups.length === 0 ? (
          <p className={styles.empty}>没有匹配的计算器</p>
        ) : (
          visibleGroups.map((group) => (
            <section key={group.title} className={styles.group} aria-labelledby={`group-${group.title}`}>
              <header className={styles.groupHead}>
                <h2 id={`group-${group.title}`}>{group.title}</h2>
                <p>{group.subtitle}</p>
              </header>
              <div className={styles.grid}>
                {group.entries.map((e) => (
                  <Link key={e.to} to={e.to} className={styles.card}>
                    <span className={styles.icon} aria-hidden="true">
                      {e.mark}
                    </span>
                    <div className={styles.cardBody}>
                      <div className={styles.cardHead}>
                        <h3>{e.name}</h3>
                        <span className={styles.tag}>{e.tag}</span>
                      </div>
                      <p>{e.desc}</p>
                    </div>
                    <span className={styles.arrow} aria-hidden="true">
                      →
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ))
        )}
      </section>

      <section className={styles.promise}>
        <h2>为什么可以放心用</h2>
        <div className={styles.promiseGrid}>
          <div>
            <strong>浏览器内计算</strong>
            <p>所有公式在浏览器执行；页面仅允许同源 API 请求（CSP connect-src self）。</p>
          </div>
          <div>
            <strong>口径标注来源</strong>
            <p>每个参数都注明出处文章，结果附口径说明，不做无依据的推断。</p>
          </div>
          <div>
            <strong>匿名存储</strong>
            <p>无需账号，匿名 Cookie 区分数据；无埋点、无第三方分析 SDK，可随时清空。</p>
          </div>
        </div>
      </section>
    </div>
  );
}