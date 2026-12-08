import { test, expect } from '@playwright/test';

test.describe('算明白 · v3 功能', () => {
  test('参数与来源页可打开且有内容', async ({ page }) => {
    await page.goto('/web/suanmingbai/sources');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('参数与来源');
    await expect(page.getByText('参数库版本')).toBeVisible();
    await expect(page.locator('table').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: '医保门诊报销' })).toBeVisible();

    await page.getByRole('tab', { name: '城市参数' }).click();
    await expect(page.getByRole('heading', { name: '上海' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '重庆' })).toBeVisible();
  });

  test('首页搜索「公积金」只剩相关卡', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('搜索计算器').fill('公积金');
    const main = page.locator('#main-content');
    await expect(main.getByRole('link', { name: /公积金贷款/ })).toBeVisible();
    await expect(main.getByRole('link', { name: /公积金提取/ })).toBeVisible();
    await expect(main.getByRole('heading', { name: '个税汇算' })).toHaveCount(0);
    await expect(main.getByRole('heading', { name: '医保门诊报销' })).toHaveCount(0);
  });

  test('分享链接：修改年龄后可复制并在新页面回填', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/web/suanmingbai/settlement-points');
    await page.getByLabel('年龄').fill('41');
    await page.getByRole('button', { name: '复制分享链接' }).click();
    await expect(page.getByRole('status').filter({ hasText: '已复制' })).toBeVisible();

    const copiedUrl = await page.evaluate(async () => navigator.clipboard.readText());
    expect(copiedUrl).toContain('?s=');

    await page.goto(copiedUrl);
    await expect(page.getByLabel('年龄')).toHaveValue('41');
  });

  test('分享链接：直接构造 ?s= 可回填数字与字符串字段', async ({ page }) => {
    const token = await page.evaluate(() => {
      const json = JSON.stringify({ age: 38, education: 'master', socialYears: 12 });
      const encoded = encodeURIComponent(json);
      const bytes = new TextEncoder().encode(encoded);
      let binary = '';
      for (const byte of bytes) binary += String.fromCharCode(byte);
      return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    });
    await page.goto(`/web/suanmingbai/settlement-points?s=${token}`);
    await expect(page.getByLabel('年龄')).toHaveValue('38');
    await expect(page.getByLabel('最高学历')).toHaveValue('master');
    await expect(page.getByLabel('社保累计缴纳年限')).toHaveValue('12');
  });

  test('打印与导出按钮存在', async ({ page }) => {
    await page.goto('/web/suanmingbai/medical');
    await expect(page.getByRole('button', { name: '打印结果' })).toBeVisible();
    await expect(page.getByRole('button', { name: '导出结果' })).toBeVisible();
  });

  test('城市对比：选 2 城出现对比表', async ({ page }) => {
    await page.goto('/web/suanmingbai/cities');
    await page.getByRole('checkbox', { name: '对比 上海' }).check();
    await expect(page.getByRole('heading', { name: '城市对比' })).toHaveCount(0);
    await page.getByRole('checkbox', { name: '对比 北京' }).check();
    await expect(page.getByRole('heading', { name: '城市对比' })).toBeVisible();
    const table = page.getByRole('table');
    await expect(table).toBeVisible();
    await expect(table.getByRole('columnheader', { name: '上海' })).toBeVisible();
    await expect(table.getByRole('columnheader', { name: '北京' })).toBeVisible();
  });
});
