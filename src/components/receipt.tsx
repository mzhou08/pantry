import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  useWindowDimensions,
  View,
} from 'react-native';

export const paper = '#F7F0DD';
export const ink = '#2B2720';
export const chili = '#A42F1D';
export const bodyFont = 'Jersey10_400Regular';
const wordmark = 'Jersey25_400Regular';

export const receiptFonts = {
  [bodyFont]: require('../../assets/fonts/Jersey10_400Regular.ttf'),
  [wordmark]: require('../../assets/fonts/Jersey25_400Regular.ttf'),
};

export function ReceiptHeader() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 10000);
    return () => clearInterval(timer);
  }, []);

  return (
    <View>
      <View style={s.logo}>
        <Image source={require('../../assets/images/receipt/birds-eye.png')} style={s.pepper} />
        <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={s.brand}>
          sambal
        </Text>
      </View>
      <View style={s.stamp}>
        <Text style={s.small}>
          {now
            .toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
            .toUpperCase()}
        </Text>
        <Text style={s.small}>
          {now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
      <Rule />
    </View>
  );
}

export function Rule() {
  return (
    <View style={s.rule} accessible={false}>
      {Array.from({ length: 32 }, (_, i) => (
        <View key={i} style={s.equals} />
      ))}
    </View>
  );
}

type ReceiptFieldProps = Pick<
  TextInputProps,
  | 'editable'
  | 'maxLength'
  | 'multiline'
  | 'keyboardType'
  | 'autoCapitalize'
  | 'autoCorrect'
  | 'autoComplete'
  | 'placeholder'
  | 'onSubmitEditing'
  | 'textContentType'
> & {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
};

export function ReceiptField({ label, ...props }: ReceiptFieldProps) {
  const [focused, setFocused] = useState(false);
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const { value } = props;
  const collapsed = selection.start === selection.end;
  const showCursor = focused && collapsed && props.editable !== false;
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  return (
    <View style={[s.field, props.multiline && s.topAligned]}>
      <Text
        accessible={false}
        onPress={() => input.current?.focus()}
        style={[s.label, focused && s.active]}
      >
        {label}
      </Text>
      <View style={s.editor}>
        <View pointerEvents="none" style={[s.writingLine, focused && s.activeLine]} />
        <TextInput
          {...props}
          placeholder={focused ? undefined : props.placeholder}
          ref={input}
          accessibilityLabel={label}
          style={[s.typing, s.input, props.multiline && s.multiline, focused && s.active]}
          underlineColorAndroid="transparent"
          // Suppress the system caret before focus. iOS shares its tint with selection handles.
          caretHidden
          cursorColor="transparent"
          selectionColor={Platform.OS === 'ios' && collapsed ? 'transparent' : selectionTint}
          onChange={({ currentTarget }) => {
            // A paste on web may not trigger React's selection event.
            if (Platform.OS === 'web') {
              const field = currentTarget as unknown as HTMLInputElement | HTMLTextAreaElement;
              setSelection({ start: field.selectionStart ?? 0, end: field.selectionEnd ?? 0 });
            }
          }}
          onSelectionChange={({ nativeEvent }) => setSelection(nativeEvent.selection)}
          onScroll={({ nativeEvent, currentTarget }) => {
            if (Platform.OS === 'web') {
              const node = currentTarget as unknown as HTMLElement;
              setOffset({ x: node.scrollLeft, y: node.scrollTop });
            } else {
              setOffset(nativeEvent.contentOffset);
            }
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        {showCursor && (
          <View pointerEvents="none" aria-hidden style={StyleSheet.absoluteFill}>
            {/* Mirror the font and wrapping without inserting characters in the input. */}
            <Text
              style={[
                s.typing,
                s.mirror,
                !props.multiline && s.singleLine,
                { transform: [{ translateX: -offset.x }, { translateY: -offset.y }] },
              ]}
            >
              {value.slice(0, selection.start)}
              <Text style={selection.start < value.length ? s.overText : s.block}>||||</Text>
              {value.slice(selection.start)}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

export function ReceiptFooter() {
  // Keep each Code 128 module on whole physical pixels.
  const modules = 277;
  const { scale, width } = useWindowDimensions();
  const pixelsPerModule = Math.max(1, Math.round((210 * scale) / modules));
  const barcodeWidth = Math.min(width - 30, (modules * pixelsPerModule) / scale);

  return (
    <View style={s.footer}>
      <Image
        source={require('../../assets/images/receipt/bars.png')}
        style={{ width: barcodeWidth, height: 36 }}
        contentFit="fill"
      />
      <Text style={s.thanks}>THANK YOU!</Text>
    </View>
  );
}

// Android uses this color as the highlight behind the red input text.
const selectionTint = Platform.OS === 'android' ? `${chili}40` : chili;

const s = StyleSheet.create({
  logo: { alignItems: 'center', gap: 6 },
  pepper: { width: 50, height: 36 },
  brand: {
    color: ink,
    fontFamily: wordmark,
    fontSize: 40,
  },
  stamp: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    marginTop: 22,
    marginBottom: 12,
  },
  small: { fontFamily: bodyFont, fontSize: 18, color: ink, letterSpacing: 0.5 },
  rule: { flexDirection: 'row', gap: 4 },
  equals: { flex: 1, height: 5, borderTopWidth: 1, borderBottomWidth: 1, borderColor: ink },
  field: { flexDirection: 'row', alignItems: 'center', minHeight: 54, gap: 12 },
  topAligned: { alignItems: 'flex-start' },
  multiline: {
    textAlignVertical: 'top',
    maxHeight: 160,
    // Keep the line under the last row instead of reserving a blank second row.
    ...(Platform.OS === 'web' && { fieldSizing: 'content' }),
  },
  label: {
    fontFamily: bodyFont,
    color: ink,
    fontSize: 21,
    width: '34%',
    minWidth: 102,
    paddingVertical: 14,
  },
  active: { color: chili },
  editor: { flex: 1, minWidth: 0, overflow: 'hidden' },
  writingLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 12,
    height: 1,
    backgroundColor: ink,
  },
  activeLine: { backgroundColor: chili },
  typing: {
    fontFamily: bodyFont,
    fontSize: 22,
    lineHeight: 24,
    paddingVertical: 12,
    paddingLeft: 0,
    paddingRight: 9,
  },
  mirror: { color: 'transparent', flexShrink: 0 },
  singleLine: { width: 4096 },
  // Overlap the side bearings of Jersey 10's bars to form one baseline-aligned block.
  block: { color: chili, letterSpacing: -1.4 },
  overText: { color: '#A42F1D80', letterSpacing: -1.4 },
  input: {
    color: ink,
    minHeight: 48,
    outlineStyle: 'solid',
    outlineWidth: 0,
    outlineColor: 'transparent',
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
  footer: { alignItems: 'center', marginTop: 38, gap: 10 },
  thanks: { color: ink, fontFamily: bodyFont, fontSize: 18, letterSpacing: 2 },
});
