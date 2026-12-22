import React from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Platform,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText as Text } from './AppText';

const { width, height } = Dimensions.get('window');

interface ImagePreviewModalProps {
  visible: boolean;
  images: string[];
  currentIndex?: number;
  onClose: () => void;
  onDownload?: (imageUrl: string) => void;
  isDownloading?: boolean;
}

const ImagePreviewModal: React.FC<ImagePreviewModalProps> = ({
  visible,
  images,
  currentIndex = 0,
  onClose,
  onDownload,
  isDownloading,
}) => {
  const [index, setIndex] = React.useState(currentIndex);

  React.useEffect(() => {
    setIndex(currentIndex);
  }, [currentIndex, visible]);

  if (!images || images.length === 0) return null;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <StatusBar barStyle="light-content" />

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <MaterialCommunityIcons name="close" size={28} color="white" />
          </TouchableOpacity>
          {images.length > 1 && (
            <Text style={styles.counter}>
              {index + 1} / {images.length}
            </Text>
          )}
          {onDownload && (
            <TouchableOpacity
              onPress={() => onDownload(images[index])}
              style={styles.headerButton}
              disabled={isDownloading}
            >
              {isDownloading ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <MaterialCommunityIcons name="download" size={24} color="white" />
              )}
            </TouchableOpacity>
          )}
        </View>

        {/* Image Content */}
        <View style={styles.content}>
          <Image
            source={{ uri: images[index] }}
            style={styles.mainImage}
            contentFit="contain"
            transition={300}
          />
        </View>

        {/* Navigation Arrows for Multiple Images (Simpler than full swiping for now, as requested "not to overdo") */}
        {images.length > 1 && (
          <View style={styles.navContainer}>
            <TouchableOpacity
              onPress={() => setIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1))}
              style={styles.navButton}
            >
              <MaterialCommunityIcons name="chevron-left" size={40} color="white" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0))}
              style={styles.navButton}
            >
              <MaterialCommunityIcons name="chevron-right" size={40} color="white" />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 10,
  },
  closeButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  headerButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
    marginLeft: 10,
  },
  counter: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 15,
  },
  content: {
    width: width,
    height: height * 0.7,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainImage: {
    width: width,
    height: '100%',
  },
  navContainer: {
    position: 'absolute',
    top: '50%',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    marginTop: -20,
  },
  navButton: {
    padding: 10,
  },
});

export default ImagePreviewModal;
