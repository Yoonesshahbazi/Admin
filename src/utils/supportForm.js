export const MAX_ATTACHMENTS = 2;
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
export const ATTACHMENT_ACCEPT =
  'image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif,.pdf,application/pdf';

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
]);
const ALLOWED_EXT = /\.(jpe?g|png|webp|gif|pdf)$/i;

export function attachmentError(file) {
  if (!file) return 'فایل را انتخاب کن.';
  const typeOk = ALLOWED_TYPES.has(file.type) || ALLOWED_EXT.test(file.name || '');
  if (!typeOk) return 'فقط تصویر یا PDF مجاز است.';
  if (file.size > MAX_ATTACHMENT_BYTES) return 'هر فایل باید کمتر از ۵ مگابایت باشد.';
  return '';
}

export function limitAttachments(existing, incoming) {
  const next = [...(existing || [])];
  let error = '';
  for (const file of incoming || []) {
    if (next.length >= MAX_ATTACHMENTS) {
      error = 'حداکثر ۲ فایل می‌توانی پیوست کنی.';
      break;
    }
    const problem = attachmentError(file);
    if (problem) {
      error = problem;
      continue;
    }
    next.push(file);
  }
  return { files: next, error };
}

export function validateStaffTicket({ userId, category, subject, body }) {
  if (!userId) return 'کاربر را انتخاب کن.';
  if (!category) return 'دسته موضوع را انتخاب کن.';
  const title = String(subject || '').trim();
  const text = String(body || '').trim();
  if (!title) return 'عنوان را بنویس.';
  if (title.length > 160) return 'عنوان حداکثر ۱۶۰ کاراکتر است.';
  if (!text) return 'شرح را بنویس.';
  if (text.length > 4000) return 'شرح حداکثر ۴۰۰۰ کاراکتر است.';
  return '';
}

export function ticketFormData({ category, subject, body, files, userId }) {
  const data = new FormData();
  if (userId != null && userId !== '') data.append('userId', String(userId));
  data.append('category', category || '');
  data.append('subject', String(subject || '').trim());
  data.append('body', String(body || '').trim());
  for (const file of files || []) data.append('files', file);
  return data;
}
