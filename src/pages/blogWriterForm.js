export const EMPTY_DRAFT = {
  titleFa: '',
  bodyFa: '',
  excerptFa: '',
  gameId: '',
  gameTitle: '',
  slug: '',
  coverImage: '',
  isPublished: true,
  existing: false,
};

export function postToDraft(post) {
  return {
    ...EMPTY_DRAFT,
    titleFa: post.titleFa || post.title || '',
    bodyFa: post.bodyFa || '',
    excerptFa: post.excerptFa || post.excerpt || '',
    gameId: post.relatedGameId || '',
    slug: post.slug || '',
    coverImage: post.coverImage || '',
    isPublished: post.isPublished !== false,
    existing: true,
  };
}

export function coverRequired(draft, isPublished) {
  return Boolean(isPublished) && !String(draft?.coverImage || '').trim();
}

export function existingSavePayload(draft, isPublished) {
  return {
    titleFa: draft.titleFa.trim(),
    bodyFa: draft.bodyFa.trim(),
    excerptFa: draft.excerptFa.trim(),
    relatedGameId: draft.gameId.trim(),
    coverImage: draft.coverImage.trim(),
    isPublished,
  };
}
