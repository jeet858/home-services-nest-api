// S3 key layout. Public: services/*, bookings/*, profiles/*/photo/*. Everything else is private
// (the bucket policy grants public read on those prefixes only).
//
//   services/<service>/cover-<ts>.<ext>
//   services/<service>/<subservice>/image-<ts>.<ext>
//   profiles/<name>-<id8>/photo/passport-<ts>.<ext>
//   profiles/<name>-<id8>/kyc/aadhaar-<ts>.<ext> | pan-<ts>.<ext>
//   profiles/<name>-<id8>/documents/<doc>-<ts>.<ext>
//   bookings/<bookingId>/issue|after/<ts>.<ext>

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export const slugify = (s: unknown) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60) || 'untitled';

const ext = (mimetype: string) => EXT[mimetype] ?? 'jpg';
// Timestamp suffix: a replaced image gets a new key, so caches never serve the old one.
const stamp = () => `${Date.now()}${Math.random().toString(36).slice(2, 6)}`;

type Owner = { id: string; name?: string | null };
const profileDir = (p: Owner) => `profiles/${slugify(p.name)}-${p.id.slice(0, 8)}`;

export const serviceCoverKey = (service: unknown, mimetype: string) => `services/${slugify(service)}/cover-${stamp()}.${ext(mimetype)}`;

export const subserviceImageKey = (service: unknown, subservice: unknown, mimetype: string) =>
  `services/${slugify(service)}/${slugify(subservice)}/image-${stamp()}.${ext(mimetype)}`;

export type ProfileSlot = 'photo' | 'aadhaar' | 'pan';
/** Photo is public; Aadhaar/PAN are private (see isPrivateSlot). */
export const profileKey = (p: Owner, slot: ProfileSlot, mimetype: string) =>
  slot === 'photo'
    ? `${profileDir(p)}/photo/passport-${stamp()}.${ext(mimetype)}`
    : `${profileDir(p)}/kyc/${slot}-${stamp()}.${ext(mimetype)}`;

export const isPrivateSlot = (slot: ProfileSlot) => slot !== 'photo';

export const profileDocKey = (p: Owner, docName: unknown, mimetype: string) =>
  `${profileDir(p)}/documents/${slugify(docName)}-${stamp()}.${ext(mimetype)}`;

export const bookingPhotoKey = (bookingId: string, kind: 'issue' | 'after', mimetype: string) =>
  `bookings/${bookingId}/${kind}/${stamp()}.${ext(mimetype)}`;
