import crypto from 'crypto';

export interface CloudinaryUpload {
  url: string;
  public_id: string;
}

export function isCloudinaryConfigured(): boolean {
  const { NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
  return Boolean(
    cloud && cloud !== 'your-cloud-name' && key && key !== 'your-api-key' && secret && secret !== 'your-api-secret',
  );
}

/** Uploads an image (data URI or URL) and returns its permanent address. */
export async function uploadToCloudinary(image: string, folder: string): Promise<CloudinaryUpload> {
  const timestamp = Math.round(Date.now() / 1000).toString();
  const signature = crypto
    .createHash('sha1')
    .update(`folder=${folder}&timestamp=${timestamp}${process.env.CLOUDINARY_API_SECRET}`)
    .digest('hex');

  const form = new FormData();
  form.append('file', image);
  form.append('api_key', process.env.CLOUDINARY_API_KEY!);
  form.append('timestamp', timestamp);
  form.append('signature', signature);
  form.append('folder', folder);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
    { method: 'POST', body: form },
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error?.message || 'Failed to upload to Cloudinary');
  return { url: data.secure_url || data.url, public_id: data.public_id };
}
