import React, {useState, useEffect, useCallback} from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import {Camera, CameraApi} from 'react-native-camera-kit';

type Props = {
  visible: boolean;
  onScan: (code: string) => void;
  onClose: () => void;
};

const CameraScannerModal = ({visible, onScan, onClose}: Props) => {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  const [scanned, setScanned] = useState(false);
  const cameraRef = React.useRef<CameraApi>(null);

  useEffect(() => {
    if (visible) {
      setScanned(false);
      requestPermission();
    }
  }, [visible]);

  const requestPermission = async () => {
    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CAMERA,
        {
          title: 'Camera Permission',
          message: 'Camera access is needed to scan barcodes.',
          buttonPositive: 'OK',
          buttonNegative: 'Cancel',
        },
      );
      setHasPermission(granted === PermissionsAndroid.RESULTS.GRANTED);
    } else {
      const status = await cameraRef.current?.requestDeviceCameraAuthorization();
      setHasPermission(status === true);
    }
  };

  const handleReadCode = useCallback(
    (event: any) => {
      if (scanned) {return;}
      const code = event?.nativeEvent?.codeStringValue;
      if (code && typeof code === 'string' && code.length > 0) {
        setScanned(true);
        onScan(code);
      }
    },
    [scanned, onScan],
  );

  if (hasPermission === null && visible) {
    return (
      <Modal visible={visible} transparent animationType="slide">
        <View style={styles.overlay}>
          <View style={styles.centeredContent}>
            <ActivityIndicator size="large" color="#FFFFFF" />
            <Text style={styles.permissionText}>Requesting camera permission...</Text>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        {!hasPermission ? (
          <View style={styles.centeredContent}>
            <Text style={styles.permissionIcon}>📷</Text>
            <Text style={styles.permissionTitle}>Camera Permission Required</Text>
            <Text style={styles.permissionText}>
              Please grant camera access in your device settings to scan barcodes.
            </Text>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <Camera
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              scanBarcode={true}
              onReadCode={handleReadCode}
              torchMode={torchOn ? 'on' : 'off'}
              barcodeFrameSize={{width: 280, height: 280}}
              allowedBarcodeTypes={['qr', 'ean-13', 'ean-8', 'code-128', 'code-39', 'upc-e', 'upc-a']}
            />

            <View style={styles.topBar}>
              <TouchableOpacity style={styles.topBtn} onPress={onClose} activeOpacity={0.7}>
                <Text style={styles.topBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.topBtn, torchOn && styles.torchBtnActive]}
                onPress={() => setTorchOn(!torchOn)}
                activeOpacity={0.7}>
                <Text style={[styles.topBtnText, torchOn && styles.torchBtnTextActive]}>
                  {torchOn ? 'Flash On' : 'Flash Off'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.frameContainer}>
              <View style={styles.frameCorner} />
              <View style={[styles.frameCorner, styles.frameCornerTopRight]} />
              <View style={[styles.frameCorner, styles.frameCornerBottomLeft]} />
              <View style={[styles.frameCorner, styles.frameCornerBottomRight]} />
            </View>

            <View style={styles.bottomBar}>
              <Text style={styles.instructionText}>
                Point camera at a barcode or QR code
              </Text>
              <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.7}>
                <Text style={styles.cancelBtnText}>Close Scanner</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    </Modal>
  );
};

const FRAME_SIZE = 260;
const CORNER_SIZE = 24;
const CORNER_WIDTH = 3;

const styles = StyleSheet.create({
  overlay: {flex: 1, backgroundColor: '#000000'},
  centeredContent: {
    flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32,
  },
  permissionIcon: {fontSize: 48, marginBottom: 16},
  permissionTitle: {fontSize: 20, fontWeight: '700', color: '#FFFFFF', marginBottom: 8, textAlign: 'center'},
  permissionText: {fontSize: 15, color: '#CCCCCC', textAlign: 'center', lineHeight: 22},
  topBar: {
    position: 'absolute', top: 0, left: 0, right: 0,
    flexDirection: 'row', justifyContent: 'space-between', paddingTop: 52, paddingHorizontal: 20,
  },
  topBtn: {
    backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
  },
  topBtnText: {fontSize: 14, fontWeight: '600', color: '#FFFFFF'},
  torchBtnActive: {backgroundColor: '#FFC107'},
  torchBtnTextActive: {color: '#000000'},
  frameContainer: {
    position: 'absolute',
    top: '50%', left: '50%',
    width: FRAME_SIZE, height: FRAME_SIZE,
    marginTop: -FRAME_SIZE / 2, marginLeft: -FRAME_SIZE / 2,
  },
  frameCorner: {
    position: 'absolute', top: 0, left: 0,
    width: CORNER_SIZE, height: CORNER_SIZE,
    borderTopWidth: CORNER_WIDTH, borderLeftWidth: CORNER_WIDTH,
    borderColor: '#FFFFFF',
  },
  frameCornerTopRight: {
    left: undefined, right: 0,
    borderLeftWidth: 0, borderRightWidth: CORNER_WIDTH,
  },
  frameCornerBottomLeft: {
    top: undefined, bottom: 0,
    borderTopWidth: 0, borderBottomWidth: CORNER_WIDTH,
  },
  frameCornerBottomRight: {
    top: undefined, left: undefined, bottom: 0, right: 0,
    borderTopWidth: 0, borderLeftWidth: 0,
    borderBottomWidth: CORNER_WIDTH, borderRightWidth: CORNER_WIDTH,
  },
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingBottom: 48, paddingHorizontal: 20, alignItems: 'center',
  },
  instructionText: {fontSize: 14, color: '#CCCCCC', marginBottom: 16, textAlign: 'center'},
  cancelBtn: {
    backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 32, paddingVertical: 12, borderRadius: 24,
  },
  cancelBtnText: {fontSize: 15, fontWeight: '600', color: '#FFFFFF'},
  closeBtn: {
    marginTop: 20, backgroundColor: '#1A73E8', paddingHorizontal: 32, paddingVertical: 12, borderRadius: 24,
  },
  closeBtnText: {fontSize: 15, fontWeight: '600', color: '#FFFFFF'},
});

export default CameraScannerModal;
