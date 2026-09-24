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
