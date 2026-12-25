import { shrinkPhoto } from '@/lib/results/results-api';
import type { PhotoEvidence } from './types';

// Takes a photo from a live camera stream, keeping the camera's own file where the browser allows.

const PHOTO_WAIT_MS = 5000;
const MAX_PHOTO_BYTES = 20 * 1024 * 1024;

interface ImageCaptureLike {
  takePhoto(): Promise<Blob>;
}

export interface Shot {
  file: Blob;
  method: PhotoEvidence['method'];
  camera: string | null;
  /** A smaller copy to show and to send with the result */
  preview: string;
}

const toDataUrl = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

/** A still from the camera itself, which can include EXIF. Android Chrome only, at present. */
async function takeCameraPhoto(track: MediaStreamTrack): Promise<Blob | null> {
  const Capture = (window as unknown as { ImageCapture?: new (t: MediaStreamTrack) => ImageCaptureLike }).ImageCapture;
  if (!Capture) return null;
  const photo = new Capture(track).takePhoto().catch(() => null);
  const blob = await Promise.race([photo, new Promise<null>((resolve) => setTimeout(resolve, PHOTO_WAIT_MS, null))]);
  return blob && blob.size > 0 && blob.size <= MAX_PHOTO_BYTES ? blob : null;
}

async function takeVideoFrame(video: HTMLVideoElement): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d')!.drawImage(video, 0, 0);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No frame'))), 'image/jpeg', 0.92),
  );
}

export async function captureOriginal(video: HTMLVideoElement, stream: MediaStream | null): Promise<Shot> {
  const track = stream?.getVideoTracks()[0];
  const camera = track?.label || null;
  // Taken first, so there is a picture from this moment even if the camera photo fails
  const frame = await takeVideoFrame(video);
  const photo = track ? await takeCameraPhoto(track) : null;
  if (photo) {
    try {
      return { file: photo, method: 'CAMERA_PHOTO', camera, preview: await shrinkPhoto(await toDataUrl(photo)) };
    } catch {
      // The browser cannot show this file, so the agent could not check it. Use the frame.
    }
  }
  return { file: frame, method: 'VIDEO_FRAME', camera, preview: await shrinkPhoto(await toDataUrl(frame)) };
}
