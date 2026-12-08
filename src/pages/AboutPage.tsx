import type { ReactNode } from 'react';
import { PageHeader } from '../components/PageHeader';
import styles from './AboutPage.module.css';

export default function AboutPage(): ReactNode {
  return (
    <div>
      <PageHeader title="关于算明白" desc="把知识库里反复解释的政策账，做成可以自己算一遍的工具。" />

      <section className={`card ${styles.block}`}>
        <h2>它解决什么问题</h2>
        <p>
          AI 晨报知识库里，计算/测算类内容有 399 篇。医保报销怎么算、公积金能省多少利息、个税能退多少——
          这些账在文章里被反复解释，但读者看完仍需自己拿计算器算。算明白把它们变成一组可直接输入的
          计算器：填入你的数字，得到你的结果。
        </p>
      </section>

      <section className={`card ${styles.block}`}>
        <h2>隐私承诺</h2>
        <ul>
          <li>
            <strong>浏览器内计算</strong>：所有公式在浏览器执行，页面只允许同源接口请求
            （CSP <code>connect-src 'self'</code>）。
          </li>
          <li>
            <strong>匿名存储</strong>：无需账号，服务端用匿名签名 Cookie 区分数据；不向第三方发送，可随时清空。
          </li>
          <li>
            <strong>口径可查</strong>：每个计算器的参数都标注来源文章与适用地区，结果附口径说明。
          </li>
        </ul>
      </section>

      <section className={`card ${styles.block}`}>
        <h2>重要提示</h2>
        <p className={styles.warn}>
          本工具为学习与参考用途，计算结果不构成任何决策依据。各地医保、公积金、税务、补贴政策存在差异且会调整，
          实际办理请以参保地/当地主管部门最新公布的口径为准。
        </p>
      </section>

      <section className={`card ${styles.block}`}>
        <h2>版本</h2>
        <p>v0.2.0 · 2026-12-08 · 包含 15 个政策计算器与 10 城参数库；所有参数标注来源，未核实项不编造。</p>
      </section>
    </div>
  );
}
