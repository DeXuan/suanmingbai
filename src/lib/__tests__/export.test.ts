import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { buildCsv, copyToClipboard, downloadCsv } from '../export';

let clicked: string[] = [];

beforeEach(() => {
  clicked = [];
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    clicked.push(this.download);
  });
  URL.createObjectURL = vi.fn(() => 'blob:mock-url');
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('buildCsv', () => {
  it('普通单元格直接以逗号连接', () => {
    expect(
      buildCsv([
        ['指标', '方案 1'],
        ['月供', '¥4,003.40'],
      ]),
    ).toBe('指标,方案 1\r\n月供,"¥4,003.40"');
  });

  it('含逗号、双引号、换行的单元格正确转义', () => {
    const csv = buildCsv([['含,逗号', '含"引号"', '含\n换行']]);
    expect(csv).toBe('"含,逗号","含""引号""","含\n换行"');
  });

  it('空行与空单元格保持结构', () => {
    expect(buildCsv([['a', ''], []])).toBe('a,\r\n');
  });

  it('公式注入防护：= + - @ 开头单元格前置单引号', () => {
    const csv = buildCsv([['=SUM(A1)', '+1', '-1', '@cmd', '正常']]);
    expect(csv).toBe("'=SUM(A1),'+1,'-1,'@cmd,正常");
  });

  it('公式注入防护：制表符与回车开头同样前置单引号', () => {
    const csv = buildCsv([['\tcmd', '\rcmd']]);
    expect(csv).toContain("'\tcmd");
    expect(csv).toContain("'\rcmd");
  });
});

describe('downloadCsv', () => {
  it('创建 blob 链接并触发下载，文件名透传', () => {
    downloadCsv('compare.csv', [['a', 'b']]);

    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    const blob = (URL.createObjectURL as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Blob;
    expect(blob.type).toBe('text/csv;charset=utf-8');
    expect(clicked).toEqual(['compare.csv']);
    expect(document.body.querySelector('a')).toBeNull();
  });
});

describe('copyToClipboard', () => {
  it('优先使用 navigator.clipboard.writeText', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });

    await expect(copyToClipboard('摘要文本')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('摘要文本');

    vi.unstubAllGlobals();
  });

  it('Clipboard API 不可用时回退到 execCommand', async () => {
    vi.stubGlobal('navigator', {});
    const execCommand = vi.fn().mockReturnValue(true);
    Object.defineProperty(document, 'execCommand', { value: execCommand, configurable: true });

    await expect(copyToClipboard('回退文本')).resolves.toBe(true);
    expect(execCommand).toHaveBeenCalledWith('copy');

    vi.unstubAllGlobals();
  });

  it('两种方式都失败时返回 false 而不抛错', async () => {
    vi.stubGlobal('navigator', {});
    Object.defineProperty(document, 'execCommand', {
      value: vi.fn(() => {
        throw new Error('copy blocked');
      }),
      configurable: true,
    });

    await expect(copyToClipboard('x')).resolves.toBe(false);

    vi.unstubAllGlobals();
  });
});
