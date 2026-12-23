import { useQuery } from 'convex/react';
import { Image } from 'expo-image';
import { memo } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { api } from '../../convex/_generated/api';
import { recipeLink } from '../../shared/entry';
import { bodyFont, chili, ink } from './receipt';

type RecentSessionsProps = {
  accountKey: string;
  onError: (message: string) => void;
};

export const RecentSessions = memo(function RecentSessions({
  accountKey,
  onError,
}: RecentSessionsProps) {
  const recent = useQuery(api.cookbook.recent, { accountKey });
  if (!recent?.length) return null;

  return (
    <>
      <Text style={s.section}>RECENTLY COOKED</Text>
      {recent.map((entry) => {
        const url = recipeLink(entry.recipe);
        return (
          <View key={entry.id} style={s.entry}>
            <Pressable
              accessibilityRole={url ? 'link' : undefined}
              disabled={!url}
              style={s.row}
              onPress={() =>
                url && Linking.openURL(url).catch(() => onError('Could not open this recipe.'))
              }
            >
              {entry.photoUrl && (
                <View style={s.photoFrame}>
                  <Image source={entry.photoUrl} style={s.thumb} />
                </View>
              )}
              <View style={s.details}>
                <Text style={s.name}>{entry.name}</Text>
                <Text style={s.date}>{new Date(entry.cookedAt).toLocaleDateString()}</Text>
              </View>
              {url && <Text style={s.link}>Recipe ↗</Text>}
            </Pressable>
            {!url && (
              <Text selectable style={s.entryText}>
                <Text style={s.caption}>Recipe &gt; </Text>
                {entry.recipe}
              </Text>
            )}
            {!!entry.notes && (
              <Text selectable style={s.entryText}>
                <Text style={s.caption}>Notes &gt; </Text>
                {entry.notes}
              </Text>
            )}
          </View>
        );
      })}
    </>
  );
});

const s = StyleSheet.create({
  link: { fontFamily: bodyFont, color: chili, fontSize: 20, textDecorationLine: 'underline' },
  section: {
    fontFamily: bodyFont,
    color: ink,
    fontSize: 22,
    letterSpacing: 1,
    marginTop: 44,
    marginBottom: 12,
  },
  entry: { paddingVertical: 12, gap: 10, borderTopWidth: 1, borderColor: '#B8AD95' },
  entryText: { fontFamily: bodyFont, color: ink, fontSize: 20, lineHeight: 24 },
  caption: { color: chili },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  photoFrame: { borderWidth: 4, borderColor: chili },
  thumb: { width: 60, height: 60 },
  details: { flex: 1, gap: 5 },
  name: { fontFamily: bodyFont, fontSize: 22, color: ink },
  date: { fontFamily: bodyFont, fontSize: 18, color: '#645943' },
});
