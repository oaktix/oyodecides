import { NextRequest, NextResponse } from 'next/server';
import { isCloudinaryConfigured, uploadToCloudinary } from '@/lib/server/cloudinary';

export async function POST(req: NextRequest) {
  try {
    const { image, folder = 'oyo_election_monitor' } = await req.json();
    if (typeof image !== 'string' || !image) {
      return NextResponse.json({ error: 'No image data provided' }, { status: 400 });
    }
    if (!isCloudinaryConfigured()) {
      // Local development: keep the image as it is
      return NextResponse.json({ success: true, url: image, public_id: `local_${Date.now()}`, is_mock: true });
    }
    return NextResponse.json({ success: true, ...(await uploadToCloudinary(image, folder)), is_mock: false });
  } catch (error) {
    console.error('[api/upload/cloudinary] error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'The photo could not be uploaded.' },
      { status: 500 },
    );
  }
}
