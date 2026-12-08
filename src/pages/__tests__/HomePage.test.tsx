import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import HomePage from '../HomePage';

function renderHome(): ReturnType<typeof render> {
  return render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  );
}

describe('HomePage · 全局搜索', () => {
  it('默认展示 6 组场景与全部入口卡片', () => {
    const { container } = renderHome();
    expect(container.querySelectorAll('a')).toHaveLength(16);
    for (const title of ['买房与住房', '工资与个税', '社保与医保', '生育与家庭', '城市生活', '消费补贴']) {
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    }
  });

  it('搜索「公积金」只保留名称、描述或标签命中的卡片', () => {
    renderHome();
    const search = screen.getByLabelText('搜索计算器');
    fireEvent.change(search, { target: { value: '公积金' } });

    const cards = screen.getAllByRole('heading', { level: 3 }).map((node) => node.textContent);
    expect(cards).toEqual(['公积金贷款', '公积金提取', '城市参数库']);
    expect(screen.queryByRole('heading', { name: '个税汇算' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('匹配到 3 个计算器');
  });

  it('搜索描述与标签同样生效', () => {
    renderHome();
    const search = screen.getByLabelText('搜索计算器');
    fireEvent.change(search, { target: { value: '每年一次' } });

    const cards = screen.getAllByRole('heading', { level: 3 }).map((node) => node.textContent);
    expect(cards).toEqual(['个税汇算', '年终奖计税']);
  });

  it('无结果时显示提示', () => {
    renderHome();
    fireEvent.change(screen.getByLabelText('搜索计算器'), {
      target: { value: '不存在的计算器' },
    });
    expect(screen.getByText('没有匹配的计算器')).toBeInTheDocument();
  });

  it('清空关键词恢复全部卡片', () => {
    const { container } = renderHome();
    const search = screen.getByLabelText('搜索计算器');
    fireEvent.change(search, { target: { value: '公积金' } });
    expect(container.querySelectorAll('a')).toHaveLength(3);

    fireEvent.change(search, { target: { value: '' } });
    expect(container.querySelectorAll('a')).toHaveLength(16);
    expect(screen.queryByText('没有匹配的计算器')).not.toBeInTheDocument();
  });
});
