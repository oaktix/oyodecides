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

export const cloudinaryUrl = (action: string) =>
  `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/${action}`;

/** Adds the API key and signature Cloudinary needs to accept these parameters. */
export function signParams(params: Record<string, string>): Record<string, string> {
  const text = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&');
  const signature = crypto.createHash('sha1').update(text + process.env.CLOUDINARY_API_SECRET).digest('hex');
  return { ...params, api_key: process.env.CLOUDINARY_API_KEY!, signature };
}

/** Uploads an image (data URI or URL) and returns its permanent address. */
export async function uploadToCloudinary(image: string, folder: string): Promise<CloudinaryUpload> {
  const form = new FormData();
  form.append('file', image);
  const timestamp = Math.round(Date.now() / 1000).toString();
  for (const [name, value] of Object.entries(signParams({ folder, timestamp }))) form.append(name, value);

  const res = await fetch(cloudinaryUrl('image/upload'), { method: 'POST', body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error?.message || 'Failed to upload to Cloudinary');
  return { url: data.secure_url || data.url, public_id: data.public_id };
}
