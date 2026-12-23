import { ConvexProvider, ConvexReactClient } from 'convex/react';
import { useFonts } from 'expo-font';
import { Image } from 'expo-image';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { bodyFont, ink, paper, receiptFonts } from '../components/receipt';

const url = process.env.EXPO_PUBLIC_CONVEX_URL;
const client = url ? new ConvexReactClient(url) : null;

export default function Layout() {
  const [loaded, error] = useFonts(receiptFonts);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready || (!loaded && !error)) return null;
  return (
    <View style={{ flex: 1, backgroundColor: paper }}>
      <Image
        source={require('../../assets/images/receipt/paper.png')}
        style={[StyleSheet.absoluteFill, { opacity: 0.5 }]}
        accessible={false}
        contentFit="fill"
      />
      <SafeAreaView style={{ flex: 1 }}>
        <StatusBar style="dark" />
        {client ? (
          <ConvexProvider client={client}>
            <Slot />
          </ConvexProvider>
        ) : (
          <Text style={{ fontFamily: bodyFont, color: ink, fontSize: 22, padding: 24 }}>
            Run npm run backend to connect Convex, then restart Expo.
          </Text>
        )}
      </SafeAreaView>
    </View>
  );
}
