import { describe, it, expect } from 'vitest';
import { buildResultFileName } from '../../components/CalcResult';

describe('结果导出文件名', () => {
  it('按 YYYYMMDD-HHmm 生成文件名', () => {
    expect(buildResultFileName(new Date(2026, 11, 8, 9, 5))).toBe(
      'suanmingbai-result-20261208-0905.json',
    );
  });

  it('月/日/时/分个位数补零', () => {
    expect(buildResultFileName(new Date(2026, 0, 2, 3, 4))).toBe(
      'suanmingbai-result-20260102-0304.json',
    );
  });
});
