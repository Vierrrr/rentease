import { supabase } from '@/lib/supabase';

const UNIT_IMAGES_BUCKET = 'unit-images';
const TENANT_AVATARS_BUCKET = 'tenant-avatars';

function getFileExtension(uri: string) {
  const cleanUri = uri.split('?')[0];
  const ext = cleanUri.split('.').pop()?.toLowerCase();
  if (!ext) return 'jpg';
  if (ext === 'jpeg' || ext === 'jpg' || ext === 'png' || ext === 'webp') return ext;
  return 'jpg';
}

function getMimeType(ext: string) {
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  return 'image/jpeg';
}

export async function uploadUnitImage(uri: string, userId?: string | null): Promise<string> {
  return uploadPublicImage(UNIT_IMAGES_BUCKET, uri, userId);
}

export async function uploadTenantAvatar(uri: string, userId?: string | null): Promise<string> {
  return uploadPublicImage(TENANT_AVATARS_BUCKET, uri, userId);
}

async function uploadPublicImage(bucket: string, uri: string, userId?: string | null): Promise<string> {
  const ext = getFileExtension(uri);
  const filePath = `${userId ?? 'anonymous'}/${Date.now()}.${ext}`;

  const response = await fetch(uri);
  const blob = await response.blob();
  const arrayBuffer = await blob.arrayBuffer();

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(filePath, arrayBuffer, {
      contentType: getMimeType(ext),
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Image upload failed: ${uploadError.message}`);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return data.publicUrl;
}
