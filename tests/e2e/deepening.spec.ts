import { test, expect } from '@playwright/test';

test.describe('算明白 · 深化功能', () => {
  test('落户积分：43 岁本科 10 年社保 = 120 分', async ({ page }) => {
    await page.goto('/web/suanmingbai/settlement-points');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('落户积分');

    await page.getByLabel('年龄').fill('43');
    await page.getByLabel('最高学历').selectOption('bachelor');
    await page.getByLabel('社保累计缴纳年限').fill('10');

    const primary = page.locator('[aria-live="polite"] strong').first();
    await expect(primary).toHaveText('120 分');
  });

  test('公积金提取：深圳按月缴存额 80% 计算', async ({ page }) => {
    await page.goto('/web/suanmingbai/housing-fund-withdraw');
    await page.getByLabel('租房城市').selectOption('shenzhen');
    await page.getByRole('spinbutton', { name: /^月缴存额/ }).fill('5000');
    await page.getByRole('spinbutton', { name: /^公积金账户余额/ }).fill('60000');

    const primary = page.locator('[aria-live="polite"] strong').first();
    await expect(primary).toHaveText('¥48,000.00');
  });

  test('房贷提前还款：违约金 2% 扣减后净节省', async ({ page }) => {
    await page.goto('/web/suanmingbai/mortgage-prepay');
    await page.getByRole('spinbutton', { name: /^剩余本金/ }).fill('500000');
    await page.getByRole('spinbutton', { name: /^剩余期数/ }).fill('120');
    await page.getByRole('spinbutton', { name: /^贷款年利率/ }).fill('4.8');
    await page.getByRole('spinbutton', { name: /^提前还款金额/ }).fill('100000');
    await page.getByRole('spinbutton', { name: /^提前还款违约金比例/ }).fill('2');

    const primary = page.locator('[aria-live="polite"] strong').first();
    await expect(primary).toHaveText('¥50,381.40');
  });

  test('城市参数库：展示 10 个城市卡片', async ({ page }) => {
    await page.goto('/web/suanmingbai/cities');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('城市参数库');
    await expect(page.locator('article')).toHaveCount(10);
    for (const city of ['上海', '北京', '广州', '深圳', '杭州', '成都', '南京', '武汉', '西安', '重庆']) {
      await expect(page.getByRole('heading', { name: city })).toBeVisible();
    }
  });
});
