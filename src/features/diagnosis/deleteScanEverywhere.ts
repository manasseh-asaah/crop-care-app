// Removing a scan means three things, and forgetting one of them leaves either
// an orphaned photo on the phone or a row that syncs back down on the next
// pull. Both screens that delete go through here.

import { deleteScan } from '@/lib/db';
import { deleteScanPhoto } from '@/lib/photos';
import { getServices } from '@/services/registry';

export async function deleteScanEverywhere(id: string, imageUri: string): Promise<void> {
  await deleteScan(id);
  // The photo and the cloud copy are best-effort: losing either is untidy, but
  // it must not stop the row disappearing from the farmer's history.
  deleteScanPhoto(imageUri).catch(() => {});
  getServices().sync.removeScan(id).catch(() => {});
}
