/** @vitest-environment node */
import { describe, expect, it } from 'vitest';
import { deriveStoreCrawlFields, normalizeHttpUrl } from './storeCrawlFields';

describe('normalizeHttpUrl', () => {
  it('prepends https when scheme is missing', () => {
    expect(normalizeHttpUrl('yungcenter.ir/shop')).toBe(
      'https://yungcenter.ir/shop',
    );
  });

  it('keeps existing scheme', () => {
    expect(normalizeHttpUrl('http://shop.ir')).toBe('http://shop.ir');
  });
});

describe('deriveStoreCrawlFields', () => {
  it('always sets crawlerKey to store id for online stores', () => {
    const out = deriveStoreCrawlFields({
      storeId: 'yungcenter',
      storeKind: 'online',
      url: 'yungcenter.ir/shop',
    });
    expect(out.crawlerKey).toBe('yungcenter');
    expect(out.originUrl).toBe('https://yungcenter.ir');
    expect(out.url).toBe('https://yungcenter.ir/shop');
  });

  it('clears crawler fields for physical stores', () => {
    const out = deriveStoreCrawlFields({
      storeId: 'overlord',
      storeKind: 'physical',
      url: 'https://overlord.ir',
    });
    expect(out.crawlerEnabled).toBe(false);
    expect(out.crawlerKey).toBe('');
    expect(out.originUrl).toBe('');
  });
});
