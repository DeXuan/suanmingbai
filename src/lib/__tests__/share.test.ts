import { describe, it, expect } from 'vitest';
import { decodeShareState, encodeShareState } from '../share';

/** 测试辅助：把任意文本编码为 base64url（用于构造非法 JSON 场景） */
function toBase64Url(text: string): string {
  return Buffer.from(text, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

describe('encodeShareState / decodeShareState', () => {
  it('中文、数字、布尔值往返一致', () => {
    const input = {
      age: 35,
      name: '张三',
      retired: false,
      rate: 2.6,
      tags: ['公积金', '个税'],
    };
    const token = encodeShareState(input);

    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeShareState(`?s=${token}`)).toEqual(input);
    expect(decodeShareState(`s=${token}`)).toEqual(input);
    expect(decodeShareState(`?foo=1&s=${token}`)).toEqual(input);
  });

  it('空对象与嵌套对象往返一致', () => {
    expect(decodeShareState(`?s=${encodeShareState({})}`)).toEqual({});
    const nested = { a: { b: [1, 2, 3] }, c: true };
    expect(decodeShareState(`?s=${encodeShareState(nested)}`)).toEqual(nested);
  });

  it('编码结果为 URL 安全字符，不含 + / =', () => {
    const token = encodeShareState({ text: '含特殊字符：?&=/+ 空格', n: -1 });
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('非法输入返回 null', () => {
    expect(decodeShareState('')).toBeNull();
    expect(decodeShareState('?')).toBeNull();
    expect(decodeShareState('?s=')).toBeNull();
    expect(decodeShareState('?s=%%%')).toBeNull();
    expect(decodeShareState('?s=not_base64!')).toBeNull();
    expect(decodeShareState('?s=abc')).toBeNull();
  });

  it('可解析但不是 JSON 对象时返回 null', () => {
    expect(decodeShareState(`?s=${toBase64Url(encodeURIComponent('123'))}`)).toBeNull();
    expect(decodeShareState(`?s=${toBase64Url(encodeURIComponent('"文本"'))}`)).toBeNull();
    expect(decodeShareState(`?s=${toBase64Url(encodeURIComponent('[1,2]'))}`)).toBeNull();
    expect(decodeShareState(`?s=${toBase64Url(encodeURIComponent('{oops'))}`)).toBeNull();
  });
});
