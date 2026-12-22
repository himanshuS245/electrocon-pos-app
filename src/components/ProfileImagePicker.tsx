import React from 'react';
import { View, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { theme } from '@theme';
import { useSelector } from 'react-redux';
import { userTheme } from '@store';

interface ProfileImagePickerProps {
  imageUri: string | null;
  onImageSelected: (asset: ImagePicker.ImagePickerAsset) => void;
  isEditMode: boolean;
  initials: string;
}

const ProfileImagePicker: React.FC<ProfileImagePickerProps> = ({
  imageUri,
  onImageSelected,
  isEditMode,
  initials,
}) => {
  const selectedTheme = useSelector(userTheme);
  const handlePickImage = async () => {
    if (!isEditMode) return;

    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      alert('Permission to access camera roll is required!');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      onImageSelected(result.assets[0]);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        activeOpacity={isEditMode ? 0.7 : 1}
        onPress={handlePickImage}
        style={[styles.avatarContainer, isEditMode && { borderColor: selectedTheme.primary }]}
      >
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.avatarImage} />
        ) : isEditMode ? (
          <View style={[styles.initialsContainer, { backgroundColor: selectedTheme.primary }]}>
            <MaterialCommunityIcons name="camera" size={40} color="#FFF" />
          </View>
        ) : (
          <View style={[styles.initialsContainer, { backgroundColor: selectedTheme.primary }]}>
            <Text style={styles.initialsText}>{initials}</Text>
          </View>
        )}
        {isEditMode && imageUri && (
          <View style={[styles.cameraIconBadge, { backgroundColor: selectedTheme.primary }]}>
            <MaterialCommunityIcons name="camera" size={16} color="#FFF" />
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginVertical: theme.spacing.xs,
  },
  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 90,
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: theme.colors.outline,
  },
  editable: {
    borderColor: theme.colors.primary,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  initialsContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
  },
  initialsText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFF',
  },
  cameraIconBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: theme.colors.primary,
    padding: 4,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FFF',
  },
});

export default ProfileImagePicker;
