// Location and photo evidence attached to a polling unit result.

/**
 * OK: a fix from around that moment. LAST_KNOWN: no new fix, so an earlier one is given (see
 * `fix_at`). Anything else: there is no location, and this is why.
 */
export type GeoStatus = 'OK' | 'LAST_KNOWN' | 'DENIED' | 'UNAVAILABLE' | 'TIMEOUT' | 'UNSUPPORTED';

export interface GeoStamp {
  status: GeoStatus;
  latitude: number | null;
  longitude: number | null;
  /** Radius in metres that the phone is 95% sure of */
  accuracy_m: number | null;
  altitude_m: number | null;
  /** When the phone worked out this position */
  fix_at: string | null;
  /** Phone clock when the stamp was asked for */
  device_at: string;
  /** Server clock minus phone clock, measured the last time the phone was online */
  clock_offset_ms: number | null;
  clock_checked_at: string | null;
  online: boolean;
}

export type PhotoKind = 'EC8A' | 'CLOSING_SELFIE' | 'MORNING_SELFIE' | 'INCIDENT';

/** Describes an original photo. The file itself is stored under its SHA-256 fingerprint. */
export interface PhotoEvidence {
  kind: PhotoKind;
  sha256: string;
  bytes: number;
  mime: string;
  /** CAMERA_APP and CAMERA_PHOTO files can carry EXIF data; a VIDEO_FRAME never does */
  method: 'CAMERA_APP' | 'CAMERA_PHOTO' | 'VIDEO_FRAME';
  camera: string | null;
  file_name: string | null;
  file_modified_at: string | null;
  captured: GeoStamp;
}

export interface ResultEvidence {
  /** When and where the agent pressed submit, online or not */
  submission: GeoStamp | null;
  /** When and where the phone sent it to the server */
  upload: GeoStamp | null;
  photos: PhotoEvidence[];
}

export const hasFix = (s: GeoStamp | null | undefined): s is GeoStamp & { latitude: number; longitude: number } =>
  typeof s?.latitude === 'number' && typeof s.longitude === 'number';

export function distanceMetres(a: GeoStamp, b: GeoStamp): number | null {
  if (!hasFix(a) || !hasFix(b)) return null;
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2 +
    Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  return Math.round(2 * 6371000 * Math.asin(Math.sqrt(h)));
}
