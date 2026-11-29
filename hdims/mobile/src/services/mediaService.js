import * as ImagePicker from 'expo-image-picker';
import { Alert, Platform } from 'react-native';

export const mediaService = {
  // 1. Request Camera Permission with sensible prompt & handling
  requestCameraPermission: async () => {
    try {
      if (Platform.OS === 'web') return true;

      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Camera Permission Required',
          'HDIMS requires camera access to capture physical hospital registers and facility verification documents.',
          [{ text: 'Understood' }]
        );
        return false;
      }
      return true;
    } catch (e) {
      console.warn('Error requesting camera permission:', e);
      return false;
    }
  },

  // 2. Request Media Library Permission
  requestLibraryPermission: async () => {
    try {
      if (Platform.OS === 'web') return true;

      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Photo Library Permission Required',
          'HDIMS requires access to your photo library to attach scanned registers and medical certificates.',
          [{ text: 'Understood' }]
        );
        return false;
      }
      return true;
    } catch (e) {
      console.warn('Error requesting media library permission:', e);
      return false;
    }
  },

  // 3. Capture Photo from Camera
  captureDocumentPhoto: async () => {
    const hasPerm = await mediaService.requestCameraPermission();
    if (!hasPerm) return null;

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        return {
          localUri: asset.uri,
          fileName: asset.fileName || `register_doc_${Date.now()}.jpg`,
          fileSize: asset.fileSize || 0,
          width: asset.width,
          height: asset.height,
          capturedAt: new Date().toISOString(),
        };
      }
      return null;
    } catch (e) {
      console.error('Camera capture failed:', e);
      Alert.alert('Camera Error', 'Could not access device camera. Please check system permissions.');
      return null;
    }
  },

  // 4. Pick Photo from Device Gallery
  pickDocumentFromGallery: async () => {
    const hasPerm = await mediaService.requestLibraryPermission();
    if (!hasPerm) return null;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        return {
          localUri: asset.uri,
          fileName: asset.fileName || `attached_doc_${Date.now()}.jpg`,
          fileSize: asset.fileSize || 0,
          width: asset.width,
          height: asset.height,
          capturedAt: new Date().toISOString(),
        };
      }
      return null;
    } catch (e) {
      console.error('Gallery pick failed:', e);
      Alert.alert('Storage Error', 'Could not open device photo library.');
      return null;
    }
  },
};
