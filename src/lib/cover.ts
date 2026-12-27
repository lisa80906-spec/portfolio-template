import type { ImageMetadata } from 'astro';

/**
 * Основной цвет картинки. Им заливаем прозрачные края (например, скруглённые углы
 * скриншота чата), чтобы превью на карточке было полностью непрозрачным.
 */
export async function dominantColor(src: ImageMetadata, fallback = '#ffffff'): Promise<string> {
  const file = (src as ImageMetadata & { fsPath?: string }).fsPath;
  if (!file) return fallback;
  try {
    const sharp = (await import('sharp')).default;
    const { dominant } = await sharp(file).stats();
    const hex = (n: number) => n.toString(16).padStart(2, '0');
    return `#${hex(dominant.r)}${hex(dominant.g)}${hex(dominant.b)}`;
  } catch {
    return fallback;
  }
}
