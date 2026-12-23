import { useConvexConnectionState, useMutation } from 'convex/react';
import { ConvexError } from 'convex/values';
import { Image } from 'expo-image';
import { isDevice } from 'expo-device';
import * as Picker from 'expo-image-picker';
import { useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { api } from '../../convex/_generated/api';
import type { Id } from '../../convex/_generated/dataModel';
import {
  maxDishNameLength,
  maxNotesLength,
  maxPhotoBytes,
  maxRecipeLength,
} from '../../shared/entry';
import { uploadPhoto } from '../account';
import { RecentSessions } from './recent-sessions';
import {
  ReceiptField,
  ReceiptHeader,
  ReceiptFooter,
  Rule,
  chili,
  ink,
  bodyFont,
  paper,
} from './receipt';

export function CookingForm({ accountKey }: { accountKey: string }) {
  const [name, setName] = useState('');
  const [recipe, setRecipe] = useState('');
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState<{ asset: Picker.ImagePickerAsset; id?: Id<'_storage'> }>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const { isWebSocketConnected } = useConvexConnectionState();
  const uploadUrl = useMutation(api.cookbook.uploadUrl);
  const save = useMutation(api.cookbook.save);

  async function pick(camera: boolean) {
    setMessage('');
    try {
      if (camera && Platform.OS !== 'web') {
        const permission = await Picker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          setMessage('Allow camera access in Settings or choose a photo from your library.');
          return;
        }
      }
      const options: Picker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
      const result = camera
        ? await Picker.launchCameraAsync(options)
        : await Picker.launchImageLibraryAsync(options);
      if (result.canceled) return;
      const asset = result.assets[0];
      if ((asset.fileSize ?? 0) > maxPhotoBytes) {
        setMessage('Choose a photo smaller than 15 MB.');
        return;
      }
      setPhoto({ asset });
    } catch {
      setMessage('Could not open the camera or library. Check permissions and try again.');
    }
  }

  async function submit() {
    if (busy) return;
    Keyboard.dismiss();
    if (!name.trim()) return setMessage('Give your dish a name.');
    if (!recipe.trim()) return setMessage('Add a recipe or paste a link.');
    setBusy(true);
    setMessage('');
    try {
      let photoId = photo?.id;
      if (photo && !photoId) {
        photoId = await uploadPhoto(await uploadUrl({ accountKey }), photo.asset);
        setPhoto({ asset: photo.asset, id: photoId });
      }
      await save({ accountKey, name, recipe, notes: notes.trim() || undefined, photo: photoId });
      setPhoto(undefined);
      setRecipe('');
      setNotes('');
      setName('');
      setMessage('Saved to your cookbook.');
    } catch (error) {
      setMessage(
        error instanceof ConvexError
          ? String(error.data)
          : 'Could not save. Check your connection and try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={s.content}
      >
        <ReceiptHeader />
        {photo && (
          <>
            <Image source={photo.asset.uri} style={s.preview} accessibilityLabel="Dish photo" />
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={() => {
                setPhoto(undefined);
                setMessage('');
              }}
              style={s.removePhoto}
            >
              <Text style={s.link}>Remove photo</Text>
            </Pressable>
          </>
        )}
        <View style={s.photoActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={photo ? 'Retake photo' : 'Take a photo'}
            disabled={busy}
            style={({ pressed }) => [s.photoButton, pressed && s.muted]}
            onPress={() => pick(true)}
          >
            <Image
              source={require('../../assets/images/receipt/compact-camera.svg')}
              style={s.cameraIcon}
            />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Choose from library"
            disabled={busy}
            style={({ pressed }) => [s.photoButton, pressed && s.muted]}
            onPress={() => pick(false)}
          >
            <Image
              source={require('../../assets/images/receipt/photos.svg')}
              style={s.libraryIcon}
            />
          </Pressable>
        </View>
        <Rule />
        <View style={s.fields}>
          <ReceiptField
            label="Dish"
            editable={!busy}
            maxLength={maxDishNameLength}
            value={name}
            onChangeText={setName}
          />
          <ReceiptField
            label="Recipe"
            editable={!busy}
            multiline
            maxLength={maxRecipeLength}
            value={recipe}
            onChangeText={setRecipe}
          />
          <ReceiptField
            label="Notes"
            editable={!busy}
            multiline
            maxLength={maxNotesLength}
            value={notes}
            onChangeText={setNotes}
          />
        </View>
        <Rule />
        <Pressable
          accessibilityRole="button"
          disabled={busy || !isWebSocketConnected}
          onPress={submit}
          style={({ pressed }) => [s.button, (pressed || busy || !isWebSocketConnected) && s.muted]}
        >
          <Text style={s.buttonText}>
            {busy ? 'Saving…' : isWebSocketConnected ? 'Save dish' : 'Connecting…'}
          </Text>
        </Pressable>
        {!isWebSocketConnected &&
          isDevice &&
          Platform.OS !== 'web' &&
          process.env.EXPO_PUBLIC_CONVEX_URL?.startsWith('http://127.0.0.1:') && (
            <Text style={s.message}>
              This phone needs a connection to the local Convex server. See phone setup in the
              Sambal README.
            </Text>
          )}
        {!!message && (
          <Text accessibilityLiveRegion="polite" style={s.message}>
            {message}
          </Text>
        )}
        <ReceiptFooter />
        <RecentSessions accountKey={accountKey} onError={setMessage} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
    paddingHorizontal: 26,
    paddingTop: 30,
    paddingBottom: 42,
  },
  photoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 32,
    paddingVertical: 16,
  },
  photoButton: { width: 88, height: 68, alignItems: 'center', justifyContent: 'center' },
  cameraIcon: { width: 51, height: 39 },
  libraryIcon: { width: 66, height: 48 },
  preview: { width: '100%', aspectRatio: 1.55, marginTop: 18 },
  removePhoto: { alignSelf: 'center', padding: 12 },
  link: { fontFamily: bodyFont, color: chili, fontSize: 20, textDecorationLine: 'underline' },
  fields: { paddingVertical: 11 },
  button: { backgroundColor: ink, alignItems: 'center', paddingVertical: 17, marginTop: 25 },
  muted: { opacity: 0.6 },
  buttonText: {
    fontFamily: bodyFont,
    color: paper,
    fontSize: 22,
    letterSpacing: 0.6,
  },
  message: {
    fontFamily: bodyFont,
    color: chili,
    fontSize: 20,
    marginTop: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
});
