/** @vitest-environment node */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  splitVoiceUrls,
  voiceTrackTitle,
  voiceCoverRequired,
  voicePostToDraft,
  voicePublishPayload,
  voiceRequired,
  voiceSavePayload,
} from './voiceBlogForm';

const src = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), 'AdminVoiceBlog.jsx'),
  'utf8',
);
const layoutSrc = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '../components/admin/AdminLayout.jsx'),
  'utf8',
);

describe('AdminVoiceBlog form', () => {
  it('exposes voice upload, cover, text, and submit into the blog list', () => {
    expect(src).toContain('بلاگ وویس');
    expect(src).toContain('ثبت در لیست بلاگ');
    expect(src).toContain('AudioUploadField');
    expect(src).toContain('ImageUploadField');
    expect(src).toContain('publishBlogWriter');
    expect(src).toContain('updateBlogPost');
    expect(src).toContain('has_voice');
    expect(src).toContain("folder=\"voice\"");
    expect(src).toContain("folder=\"blog\"");
    expect(src).toContain('ZIP');
    expect(src).toContain('۲۰۰ مگابایت');
    expect(src).toContain('تا ۱۰۰');
    expect(layoutSrc).toContain("to: '/voice-blog'");
    expect(layoutSrc).toContain('بلاگ وویس');
  });

  it('maps a voice post and requires voice plus cover on publish', () => {
    const draft = voicePostToDraft({
      slug: 'voice-fc-27',
      titleFa: 'توضیح قیمت',
      bodyFa: 'متن',
      excerptFa: 'خلاصه',
      relatedGameId: 'ps-ea-fc-27',
      coverImage: '',
      voiceUrl: '',
      isPublished: true,
    });
    expect(draft.existing).toBe(true);
    expect(voiceRequired(draft)).toBe(true);
    expect(voiceCoverRequired(draft, true)).toBe(true);
    draft.voiceUrl = '/media/voice/note.mp3';
    draft.coverImage = '/media/blog/cover.webp';
    expect(voiceRequired(draft)).toBe(false);
    expect(voiceCoverRequired(draft, true)).toBe(false);
    expect(voiceSavePayload(draft, true)).toEqual({
      titleFa: 'توضیح قیمت',
      bodyFa: 'متن',
      excerptFa: 'خلاصه',
      relatedGameId: 'ps-ea-fc-27',
      coverImage: '/media/blog/cover.webp',
      voiceUrl: '/media/voice/note.mp3',
      isPublished: true,
    });
    expect(voicePublishPayload(draft, true).voiceUrl).toBe('/media/voice/note.mp3');
  });

  it('splits newline-joined zip voice paths', () => {
    expect(splitVoiceUrls('/media/voice/a.mp3')).toEqual(['/media/voice/a.mp3']);
    expect(
      splitVoiceUrls('/media/voice/a.mp3\n/media/voice/b.m4a'),
    ).toEqual(['/media/voice/a.mp3', '/media/voice/b.m4a']);
    expect(splitVoiceUrls('')).toEqual([]);
    expect(
      voiceTrackTitle('/media/voice/Love-Is-A-Long-Road-a1b2c3d4e5.mp3'),
    ).toBe('Love Is A Long Road');
  });
});
