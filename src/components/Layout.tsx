import type { ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import styles from './Layout.module.css';
import { useTheme } from '../hooks/useTheme';

interface NavItem {
  to: string;
  label: string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  { title: '总览', items: [{ to: '/', label: '首页' }] },
  {
    title: '社保与医疗',
    items: [
      { to: '/medical', label: '医保报销' },
      { to: '/medical-account', label: '医保个人账户' },
      { to: '/long-term-care', label: '长护险待遇' },
      { to: '/pension', label: '养老金测算' },
      { to: '/maternity-allowance', label: '生育津贴' },
      { to: '/unemployment-benefit', label: '失业保险金' },
      { to: '/work-injury', label: '工伤赔偿' },
    ],
  },
  {
    title: '住房',
    items: [
      { to: '/housing-fund', label: '公积金贷款' },
      { to: '/mortgage-prepay', label: '房贷提前还款' },
      { to: '/mortgage-rate', label: '房贷利率转换' },
      { to: '/housing-fund-withdraw', label: '公积金提取' },
    ],
  },
  {
    title: '收入与消费',
    items: [
      { to: '/income-tax', label: '个税汇算' },
      { to: '/year-end-bonus', label: '年终奖计税' },
      { to: '/subsidy', label: '国补到手价' },
    ],
  },
  {
    title: '城市生活',
    items: [
      { to: '/settlement-points', label: '落户积分' },
      { to: '/cities', label: '城市参数库' },
    ],
  },
  {
    title: '其他',
    items: [
      { to: '/sources', label: '参数与来源' },
      { to: '/history', label: '历史记录' },
      { to: '/about', label: '关于' },
    ],
  },
];

export default function Layout(): ReactNode {
  const { theme, toggle } = useTheme();

  return (
    <div className={styles.shell}>
      <header className={styles.header} data-app-header>
        <NavLink to="/" className={styles.brand} aria-label="算明白 政策计算器 首页">
          <span className={styles.logo} aria-hidden="true">
            算
          </span>
          <span className={styles.brandText}>
            <strong>算明白</strong>
            <small>政策计算器</small>
          </span>
        </NavLink>
        <div className={styles.headerRight}>
          <span className={styles.badge}>数据持久化</span>
          <button
            type="button"
            className={styles.themeBtn}
            onClick={toggle}
            aria-label={theme === 'dark' ? '切换到浅色主题' : '切换到深色主题'}
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>
        </div>
      </header>

      <div className={styles.body}>
        <nav className={styles.side} aria-label="主导航" data-app-nav>
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className={styles.group}>
              <p className={styles.groupTitle}>{group.title}</p>
              <ul>
                {group.items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      className={({ isActive }) =>
                        isActive ? `${styles.navLink} ${styles.active}` : styles.navLink
                      }
                    >
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <main className={styles.main} id="main-content">
          <Outlet />
        </main>
      </div>

      <footer className={styles.footer} data-app-footer>
        <span>计算在本浏览器完成 · 快照保存于本站数据库</span>
        <span className={styles.sep}>·</span>
        <span>v0.1.0</span>
      </footer>
    </div>
  );
}
