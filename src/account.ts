import { randomUUID } from 'expo-crypto';
import { File } from 'expo-file-system';
import type { ImagePickerAsset } from 'expo-image-picker';
import * as SecureStore from 'expo-secure-store';
import { fetch } from 'expo/fetch';
import { Platform } from 'react-native';
import type { Id } from '../convex/_generated/dataModel';

// Keep the original storage slot so existing installs retain their account.
const key = 'sambal.journal.v1';

export async function openAccount() {
  if (Platform.OS === 'web') {
    const value = localStorage.getItem(key) ?? randomUUID();
    localStorage.setItem(key, value);
    return value;
  }
  const stored = await SecureStore.getItemAsync(key);
  if (stored) return stored;
  const value = randomUUID();
  await SecureStore.setItemAsync(key, value);
  return value;
}

export async function uploadPhoto(url: string, asset: ImagePickerAsset): Promise<Id<'_storage'>> {
  const body = asset.file ?? new File(asset.uri);
  const response = await fetch(url, {
    method: 'POST',
    body,
    headers: { 'Content-Type': asset.mimeType || body.type || 'image/jpeg' },
  });
  if (!response.ok) throw new Error('Upload failed');
  const { storageId } = await response.json();
  if (!storageId) throw new Error('Missing photo');
  return storageId;
}
