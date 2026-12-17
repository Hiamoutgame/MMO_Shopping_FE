import { adminCatalogApi } from '../../common/apis/adminApi';

async function uploadFile(file: File) {
  const image = new Image();
  image.src = URL.createObjectURL(file);
  try {
    await image.decode();
  } catch {
    throw new Error(`Không đọc được ảnh ${file.name}. Hãy chọn tệp khác.`);
  } finally {
    URL.revokeObjectURL(image.src);
  }
  const { url } = await adminCatalogApi.uploadImage(file);
  return url;
}

// Keep successful uploads when retrying a partially failed batch.
const uploaded = new WeakMap<File, string>();

export async function uploadImages(images: (File | string)[]) {
  const urls: string[] = [];
  for (const image of images) {
    if (typeof image === 'string') {
      urls.push(image);
    } else {
      const url = uploaded.get(image) ?? await uploadFile(image);
      uploaded.set(image, url);
      urls.push(url);
    }
  }
  return [...new Set(urls)];
}
