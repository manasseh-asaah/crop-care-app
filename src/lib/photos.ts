// Scan photos move from the camera/gallery cache (which the OS may purge) into
// the app's document directory, so history keeps showing them for good.

import * as FileSystem from 'expo-file-system/legacy';

const DIR = `${FileSystem.documentDirectory}scans/`;

export async function persistScanPhoto(uri: string, id: string): Promise<string> {
  try {
    await FileSystem.makeDirectoryAsync(DIR, { intermediates: true }).catch(() => {});
    const dest = `${DIR}${id}.jpg`;
    await FileSystem.copyAsync({ from: uri, to: dest });
    return dest;
  } catch {
    return uri; // keep the original path; the thumbnail falls back to emoji if it dies
  }
}

export async function deleteScanPhoto(imageUri: string): Promise<void> {
  if (!imageUri.startsWith(DIR)) return;
  await FileSystem.deleteAsync(imageUri, { idempotent: true }).catch(() => {});
}
