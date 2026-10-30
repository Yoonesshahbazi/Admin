export function voiceTrackTitle(src, fallback = 'وویس') {
  const raw = String(src || '').trim();
  if (!raw) return fallback;
  let leaf = raw.split(/[?#]/)[0].split('/').pop() || '';
  try {
    leaf = decodeURIComponent(leaf);
  } catch {
    /* keep encoded leaf */
  }
  const stem = leaf.replace(/\.[a-z0-9]{2,5}$/i, '');
  const untitled = stem.replace(/-[0-9a-f]{10}$/i, '');
  const pretty = untitled.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return pretty || fallback;
}

export function splitVoiceUrls(value) {
  const raw = String(value || '').trim();
  if (!raw) return [];
  if (raw.startsWith('[')) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item || '').trim()).filter(Boolean);
      }
    } catch {
      /* plain path */
    }
  }
  return raw
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export const EMPTY_VOICE_DRAFT = {
  titleFa: '',
  bodyFa: '',
  excerptFa: '',
  gameId: '',
  slug: '',
  coverImage: '',
  voiceUrl: '',
  isPublished: true,
  existing: false,
};

export function voicePostToDraft(post) {
  return {
    ...EMPTY_VOICE_DRAFT,
    titleFa: post.titleFa || post.title || '',
    bodyFa: post.bodyFa || '',
    excerptFa: post.excerptFa || post.excerpt || '',
    gameId: post.relatedGameId || '',
    slug: post.slug || '',
    coverImage: post.coverImage || '',
    voiceUrl: post.voiceUrl || '',
    isPublished: post.isPublished !== false,
    existing: true,
  };
}

export function voiceRequired(draft) {
  return !String(draft?.voiceUrl || '').trim();
}

export function voiceCoverRequired(draft, isPublished) {
  return Boolean(isPublished) && !String(draft?.coverImage || '').trim();
}

export function voiceSavePayload(draft, isPublished) {
  return {
    titleFa: draft.titleFa.trim(),
    bodyFa: draft.bodyFa.trim(),
    excerptFa: draft.excerptFa.trim(),
    relatedGameId: draft.gameId.trim(),
    coverImage: draft.coverImage.trim(),
    voiceUrl: draft.voiceUrl.trim(),
    isPublished,
  };
}

export function voicePublishPayload(draft, isPublished) {
  return {
    titleFa: draft.titleFa.trim(),
    bodyFa: draft.bodyFa.trim(),
    excerptFa: draft.excerptFa.trim(),
    gameId: draft.gameId.trim(),
    slug: draft.slug.trim(),
    coverImage: draft.coverImage.trim(),
    voiceUrl: draft.voiceUrl.trim(),
    isPublished,
  };
}
