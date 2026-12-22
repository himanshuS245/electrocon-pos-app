import React, { useState, useEffect } from 'react';
import { Modal, View, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText as Text } from '../AppText';
import { theme } from '@theme';
import { styles } from './styles';

interface CameraScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onScan: (data: string) => void;
}

const CameraScannerModal: React.FC<CameraScannerModalProps> = ({
  visible,
  onClose,
  onScan,
}) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  useEffect(() => {
    if (visible && !permission?.granted) {
      requestPermission();
    }
  }, [visible, permission]);

  const handleBarCodeScanned = ({ type, data }: { type: string; data: string }) => {
    if (scanned) return;
    setScanned(true);
    onScan(data);

    // Reset scanner after a short delay to allow consecutive scans if modal stays open
    // But usually we close it after a successful scan in the parent
    setTimeout(() => setScanned(false), 1500);
  };

  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <Modal visible={visible} animationType="slide">
        <SafeAreaView style={[styles.scannerContainer, { justifyContent: 'center', alignItems: 'center' }]}>
          <Text style={{ color: '#fff', textAlign: 'center', marginBottom: 20 }}>
            We need your permission to show the camera
          </Text>
          <TouchableOpacity
            onPress={requestPermission}
            style={{ backgroundColor: theme.colors.primary, padding: 12, borderRadius: 8 }}
          >
            <Text style={{ color: '#fff' }}>Grant Permission</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onClose} style={{ marginTop: 20 }}>
            <Text style={{ color: '#fff' }}>Cancel</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} animationType="fade" transparent={false}>
      <View style={styles.scannerContainer}>
        <CameraView
          style={StyleSheet.absoluteFillObject}
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          barcodeScannerSettings={{
            barcodeTypes: ["qr", "ean13", "ean8", "code128", "code39", "upc_a", "upc_e"],
          }}
        />

        <SafeAreaView style={styles.scannerHeader}>
          <TouchableOpacity onPress={onClose} style={styles.closeScanner}>
            <MaterialCommunityIcons name="close" size={28} color="#fff" />
          </TouchableOpacity>
          <Text style={{ color: '#fff', fontSize: 18, fontWeight: 'bold' }}>Scan Barcode</Text>
          <View style={{ width: 40 }} />
        </SafeAreaView>

        <View style={styles.scannerOverlay}>
          <View style={styles.scannerFrame} />
          <Text style={{ color: '#fff', marginTop: 20, backgroundColor: 'rgba(0,0,0,0.5)', padding: 8, borderRadius: 4 }}>
            Align barcode within the frame
          </Text>
        </View>
      </View>
    </Modal>
  );
};

export default CameraScannerModal;
