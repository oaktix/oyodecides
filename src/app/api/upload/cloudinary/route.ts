import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

export async function POST(req: NextRequest) {
  try {
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    const body = await req.json();
    const { image, folder = 'oyo_election_monitor' } = body;

    if (!image) {
      return NextResponse.json({ error: 'No image data provided' }, { status: 400 });
    }

    // Check if Cloudinary credentials are configured
    const hasCloudinaryConfig =
      cloudName &&
      cloudName !== 'your-cloud-name' &&
      apiKey &&
      apiKey !== 'your-api-key' &&
      apiSecret &&
      apiSecret !== 'your-api-secret';

    if (hasCloudinaryConfig) {
      // Generate signature for signed Cloudinary upload
      const timestamp = Math.round(new Date().getTime() / 1000);
      const signaturePayload = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
      const signature = crypto.createHash('sha1').update(signaturePayload).digest('hex');

      const formData = new FormData();
      formData.append('file', image);
      formData.append('api_key', apiKey!);
      formData.append('timestamp', timestamp.toString());
      formData.append('signature', signature);
      formData.append('folder', folder);

      const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        console.error('Cloudinary upload error:', data);
        return NextResponse.json(
          { error: data.error?.message || 'Failed to upload to Cloudinary' },
          { status: response.status }
        );
      }

      return NextResponse.json({
        success: true,
        url: data.secure_url || data.url,
        public_id: data.public_id,
        bytes: data.bytes,
        format: data.format,
        width: data.width,
        height: data.height,
        is_mock: false,
      });
    }

    // Local / Offline / Development Simulated Cloudinary Upload
    const mockId = `cld_ec8a_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    return NextResponse.json({
      success: true,
      url: image, // Use base64 or passed URL directly as preview
      public_id: mockId,
      is_mock: true,
      message: 'Cloudinary environment keys not set; stored with local mock id',
    });
  } catch (error: any) {
    console.error('Cloudinary API upload error:', error);
    return NextResponse.json(
      { error: error?.message || 'Internal server error during image upload' },
      { status: 500 }
    );
  }
}
