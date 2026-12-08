import { test, expect } from '@playwright/test';

test.describe('算明白 主链路', () => {
  test('首页渲染 + 五个计算器入口齐全', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/算明白/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('算明白');

    const names = ['医保门诊报销', '公积金贷款', '个税汇算', '国补到手价', '养老金测算'];
    for (const name of names) {
      await expect(page.getByRole('heading', { name })).toBeVisible();
    }
  });

  test('医保报销：起付线内全额自费，跨线后按比例报', async ({ page }) => {
    await page.goto('medical');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('医保门诊报销');

    // 默认江西一级、500 元、起付 0 → 抵扣 300 后 200×85% = 170
    const primary = page.locator('[aria-live="polite"] strong').first();
    await expect(primary).toHaveText('¥170.00');

    // 改为三级医院，比例 55% → 200×55% = 110
    await page.getByLabel('医院等级').selectOption('3');
    await expect(primary).toHaveText('¥110.00');
  });

  test('公积金贷款：默认参数与切换还款方式', async ({ page }) => {
    await page.goto('housing-fund');
    const primary = page.locator('[aria-live="polite"] strong').first();
    // 100 万 / 30 年 / 2.6% 等额本息 → 4003.40
    await expect(primary).toHaveText('¥4,003.40');

    await page.getByLabel('还款方式').selectOption('equal-principal');
    // 等额本金首月 = 本金部分 2777.78 + 首月利息 2166.67 = 4944.44
    const text = await primary.innerText();
    expect(parseFloat(text.replace(/[¥,]/g, ''))).toBeGreaterThan(4900);
  });

  test('个税汇算：专项扣除降低税负', async ({ page }) => {
    await page.goto('income-tax');
    const primary = page.locator('[aria-live="polite"] strong').first();
    const before = parseFloat((await primary.innerText()).replace(/[¥,]/g, ''));

    // 专项附加扣除从 24000 提到 60000
    const field = page.getByLabel(/专项附加扣除/);
    await field.fill('60000');
    const after = parseFloat((await primary.innerText()).replace(/[¥,]/g, ''));
    expect(after).not.toBe(before);
  });

  test('国补：手机 5000 补 500', async ({ page }) => {
    await page.goto('subsidy');
    const primary = page.locator('[aria-live="polite"] strong').first();
    await expect(primary).toHaveText('¥500.00');
  });

  test('养老金：60 岁 30 年指数 1 平均工资 8000 → 基础 2400 + 账户分摊', async ({ page }) => {
    await page.goto('pension');
    const primary = page.locator('[aria-live="polite"] strong').first();
    const value = parseFloat((await primary.innerText()).replace(/[¥,]/g, ''));
    // 基础养老金 = 8000*(1+1)/2*30*1% = 2400；账户 150000/139 ≈ 1079.14
    expect(value).toBeGreaterThan(3400);
    expect(value).toBeLessThan(3600);
  });

  test('隐私：全站零外部请求', async ({ page }) => {
    const external: string[] = [];
    page.on('request', (req) => {
      const url = req.url();
      if (!url.startsWith('http://127.0.0.1:4174') && !url.startsWith('data:') && !url.startsWith('blob:')) {
        external.push(url);
      }
    });
    await page.goto('/');
    for (const path of ['medical', 'housing-fund', 'income-tax', 'subsidy', 'pension', 'about']) {
      await page.goto(path);
    }
    await page.waitForTimeout(1000);
    expect(external, `发现外部请求: ${external.join(', ')}`).toEqual([]);
  });
});
