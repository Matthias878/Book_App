// path: src/app/library_pages/scanner.tsx
import TextRecognition from '@react-native-ml-kit/text-recognition';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Colors, scannerStyles, Appstyles as styles, ThemedText } from '@/styles/theme';
import { extractIsbnFromText, isBookEan } from '@/utils/isbn-from-text';

/** How long to wait between two pictures. */
const SCAN_PAUSE_MS = 500;

/** Takes a picture and looks for an ISBN in its text. */
async function readIsbn(camera: CameraView | null) {
  const photo = await camera?.takePictureAsync({ quality: 0.5, shutterSound: false });
  if (!photo) return null;

  return extractIsbnFromText((await TextRecognition.recognize(photo.uri)).text);
}

export default function ScannerScreen() {
  // Route: /library_pages/scanner?libraryId=<library the book is added to>
  const { libraryId } = useLocalSearchParams<{ libraryId: string }>();
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const isFocused = useIsFocused(); // pause scanning while the feed is open

  const cameraRef = useRef<CameraView>(null);
  const found = useRef(false);

  /** Goes on to the page that looks up the ISBN and adds the book. */
  function handleFound(isbn: string) {
    // The camera may read it again before the page has changed.
    if (found.current) return;
    found.current = true;

    router.replace({ pathname: '/library_pages/add-by-isbn/[libraryId]', params: { libraryId, isbn } });
  }

  const handleScanned = useEffectEvent(handleFound);

  // Reads what is in front of the camera again and again, until it contains an ISBN.
  const scanning = !!permission?.granted && cameraReady && isFocused;

  useEffect(() => {
    if (!scanning) return;

    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;

    async function scan() {
      // A single failed picture is fine, the next one follows soon.
      const isbn = await readIsbn(cameraRef.current).catch(() => null);
      if (stopped) return;

      if (isbn) handleScanned(isbn);
      else timer = setTimeout(scan, SCAN_PAUSE_MS);
    }

    scan();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [scanning]);

  if (!permission) return null;

  if (!permission.granted) {
    return (
      <SafeAreaView style={[styles.centeredScreen, scannerStyles.permission]}>
        <ThemedText style={styles.centeredText}>
          Camera access is needed to scan the ISBN.
        </ThemedText>
        <Button label="Allow camera" onPress={requestPermission} style={scannerStyles.button} />
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.screen}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        onCameraReady={() => setCameraReady(true)}
        // The barcode on the back is far more reliable than the text.
        barcodeScannerSettings={{ barcodeTypes: ['ean13'] }}
        onBarcodeScanned={({ data }) => {
          if (isFocused && isBookEan(data)) handleFound(data);
        }}
      />

      <SafeAreaView style={scannerStyles.overlay} pointerEvents="box-none">
        <View style={scannerStyles.frame} />

        <View style={[styles.row, scannerStyles.hint]}>
          <ActivityIndicator color={Colors.text} />
          <ThemedText>
            Hold the line with “ISBN” inside the frame
          </ThemedText>
        </View>

        <Button quiet label="Cancel" onPress={() => router.back()} style={scannerStyles.button} />
      </SafeAreaView>
    </View>
  );
}
