// path: src/app/library_pages/scanner.tsx
import TextRecognition from '@react-native-ml-kit/text-recognition';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Appstyles, Colors, scannerStyles as styles, ThemedText } from '@/styles/theme';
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
    return <View style={styles.screen} />;
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={[styles.screen, styles.permission]}>
        <ThemedText style={Appstyles.centeredText}>
          Camera access is needed to scan the ISBN.
        </ThemedText>
        <Pressable style={styles.button} onPress={requestPermission}>
          <ThemedText>Allow camera</ThemedText>
        </Pressable>
      </SafeAreaView>
    );
  }

  // --- Scanner -------------------------------------------------------------
  return (
    <View style={styles.screen}>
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

      <SafeAreaView style={styles.overlay} pointerEvents="box-none">
        <View style={styles.frame} />

        <View style={styles.hintBox}>
          <ActivityIndicator color={Colors.text} />
          <ThemedText style={styles.hint}>
            Hold the line with “ISBN” inside the frame
          </ThemedText>
        </View>

        <Pressable style={styles.button} onPress={() => router.back()}>
          <ThemedText>Cancel</ThemedText>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}
