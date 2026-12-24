// path: src/app/library_pages/scanner.tsx
import TextRecognition from '@react-native-ml-kit/text-recognition';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, ThemedText } from '@/styles/theme';
import { extractIsbnFromText, isBookEan } from '@/utils/isbn-from-text';

// How long to wait between two OCR attempts.
const SCAN_INTERVAL_MS = 500;

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

export default function AddEntryScreen() {
  // Assumption: `category` is the library id that /library_pages/add-by-isbn/[id] expects.
  const { category } = useLocalSearchParams<{ category?: string }>();
  const libraryId = Array.isArray(category) ? category[0] : category ?? '';

  const [permission, requestPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const isFocused = useIsFocused(); // pause scanning while the feed is open

  const cameraRef = useRef<CameraView>(null);
  const handled = useRef(false); // make sure we navigate only once

  // Hand the ISBN to the existing lookup screen, which fetches title/author and adds the book.
  const handleFound = useCallback(
    (isbn: string) => {
      if (handled.current) return;
      handled.current = true;

      router.replace({
        pathname: '/library_pages/add-by-isbn/[id]',
        params: { id: libraryId, isbn },
      });
    },
    [libraryId],
  );

  // Poll the camera: take a picture -> OCR -> look for "ISBN <number>".
  useEffect(() => {
    if (!permission?.granted || !cameraReady || !isFocused) return;

    let cancelled = false;

    async function loop() {
      while (!cancelled && !handled.current) {
        try {
          const photo = await cameraRef.current?.takePictureAsync({
            quality: 0.5,
            shutterSound: false,
            skipProcessing: false, // keeps the orientation correct for OCR
          });

          if (photo?.uri && !cancelled) {
            const result = await TextRecognition.recognize(photo.uri);
            const isbn = extractIsbnFromText(result.text);
            if (isbn && !cancelled) {
              handleFound(isbn);
              return;
            }
          }
        } catch {
          // A single failed frame is fine, just try again.
        }
        await sleep(SCAN_INTERVAL_MS);
      }
    }

    loop();
    return () => {
      cancelled = true;
    };
  }, [permission?.granted, cameraReady, isFocused, handleFound]);

  // --- Permission states ---------------------------------------------------
  if (!permission) {
    return <View style={local.fill} />;
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={[local.fill, local.center]}>
        <ThemedText style={local.centerText}>
          Camera access is needed to scan the ISBN.
        </ThemedText>
        <Pressable style={local.button} onPress={requestPermission}>
          <ThemedText>Allow camera</ThemedText>
        </Pressable>
      </SafeAreaView>
    );
  }

  // --- Scanner -------------------------------------------------------------
  return (
    <View style={local.fill}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
        onCameraReady={() => setCameraReady(true)}
        // Bonus: the barcode on the back cover is far more reliable than OCR.
        barcodeScannerSettings={{ barcodeTypes: ['ean13'] }}
        onBarcodeScanned={({ data }) => {
          if (isFocused && isBookEan(data)) handleFound(data);
        }}
      />

      <SafeAreaView style={local.overlay} pointerEvents="box-none">
        <View style={local.frame} />

        <View style={local.hintBox}>
          <ActivityIndicator color={Colors.dark.text} />
          <ThemedText style={local.hint}>
            Hold the line with “ISBN” inside the frame
          </ThemedText>
        </View>

        <Pressable style={local.button} onPress={() => router.back()}>
          <ThemedText>Cancel</ThemedText>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const local = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#000' },
  center: { justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16 },
  centerText: { textAlign: 'center' },
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 24,
  },
  frame: {
    marginTop: 80,
    width: '85%',
    height: 110,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderRadius: 12,
  },
  hintBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  hint: { color: '#FFFFFF' },
  button: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
});
