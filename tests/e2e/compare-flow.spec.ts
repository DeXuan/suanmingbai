import { test, expect } from '@playwright/test';

test.describe('方案对比冒烟', () => {
  test('保存 2 个方案后出现对比表、差异与删除', async ({ page }) => {
    await page.goto('housing-fund');
    await expect(page.getByRole('button', { name: '保存此方案' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '公积金贷款方案对比' })).toHaveCount(0);

    await page.getByRole('button', { name: '保存此方案' }).click();
    await page.getByLabel('贷款金额').fill('500000');
    await page.getByRole('button', { name: '保存此方案' }).click();

    await expect(page.getByRole('heading', { name: '公积金贷款方案对比' })).toBeVisible();
    const table = page.getByRole('table');
    await expect(table.getByText('方案 1')).toBeVisible();
    await expect(table.getByText('方案 2')).toBeVisible();
    await expect(table.getByText('差 ¥2,001.70')).toBeVisible();

    await page.getByRole('button', { name: '删除方案 1' }).click();
    await expect(table.getByText('方案 1')).toHaveCount(0);
  });

  test('历史记录页汇总快照并可清空', async ({ page }) => {
    await page.goto('medical');
    await page.getByRole('button', { name: '保存此方案' }).click();
    await page.goto('history');
    await expect(page.getByRole('heading', { name: '历史记录', exact: true })).toBeVisible();
    await expect(page.getByText('方案 1').first()).toBeVisible();
    await page.getByRole('button', { name: /一键清空/ }).click();
    await expect(page.getByText('还没有保存过方案。')).toBeVisible();
  });
});
