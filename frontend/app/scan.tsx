import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Dimensions,
} from 'react-native';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/Colors';
import { apiService } from '../utils/api';
import { useUserStore } from '../store/userStore';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

export default function ScanScreen() {
  const router = useRouter();
  const { user } = useUserStore();
  const [permission, requestPermission] = useCameraPermissions();
  const [isScanning, setIsScanning] = useState(false);
  const [validationMessage, setValidationMessage] = useState('');
  const cameraRef = useRef<any>(null);

  if (!permission) {
    return <View style={styles.container}><ActivityIndicator /></View>;
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Ionicons name="camera-outline" size={80} color={Colors.primary} />
        <Text style={styles.permissionText}>Camera permission is required</Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleCapture = async () => {
    if (!user) {
      Alert.alert('Error', 'Please login first');
      return;
    }

    if (cameraRef.current) {
      try {
        setIsScanning(true);
        setValidationMessage('Capturing image...');

        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.8,
          base64: true,
        });

        setValidationMessage('Analyzing image...');
        const base64Image = `data:image/jpeg;base64,${photo.base64}`;

        const result = await apiService.createScan(user.id, base64Image);

        if (!result.success) {
          Alert.alert(
            'Image Validation Failed',
            `${result.validation.is_blurry ? 'Image is too blurry. ' : ''}${result.validation.is_too_dark ? 'Image is too dark. ' : ''}${result.validation.is_too_bright ? 'Image is too bright. ' : ''}${!result.validation.has_skin ? 'No skin detected. ' : ''}Please try again.`
          );
          setIsScanning(false);
          return;
        }

        router.push({
          pathname: '/results',
          params: { scanData: JSON.stringify(result) },
        });
      } catch (error: any) {
        Alert.alert('Error', error.message || 'Failed to scan image');
        setIsScanning(false);
      }
    }
  };

  const handlePickImage = async () => {
    if (!user) {
      Alert.alert('Error', 'Please login first');
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        setIsScanning(true);
        setValidationMessage('Analyzing image...');

        const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
        const scanResult = await apiService.createScan(user.id, base64Image);

        if (!scanResult.success) {
          Alert.alert(
            'Image Validation Failed',
            'Please upload a clear image of skin. Avoid blurry or poor lighting images.'
          );
          setIsScanning(false);
          return;
        }

        router.push({
          pathname: '/results',
          params: { scanData: JSON.stringify(scanResult) },
        });
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to scan image');
      setIsScanning(false);
    }
  };

  if (isScanning) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient
          colors={[Colors.primary, Colors.secondary]}
          style={styles.loadingGradient}
        >
          <ActivityIndicator size="large" color="white" />
          <Text style={styles.loadingText}>{validationMessage}</Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView style={styles.camera} ref={cameraRef}>
        <View style={styles.overlay}>
          <View style={styles.topBar}>
            <Text style={styles.instructionText}>Position skin area within frame</Text>
          </View>

          <View style={styles.scanFrame} />

          <View style={styles.bottomBar}>
            <TouchableOpacity style={styles.galleryButton} onPress={handlePickImage}>
              <Ionicons name="images-outline" size={30} color="white" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.captureButton} onPress={handleCapture}>
              <View style={styles.captureButtonInner} />
            </TouchableOpacity>

            <View style={styles.placeholder} />
          </View>
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: 24,
  },
  permissionText: {
    fontSize: 18,
    color: Colors.text,
    marginTop: 20,
    marginBottom: 24,
    textAlign: 'center',
  },
  permissionButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  permissionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  topBar: {
    padding: 20,
    alignItems: 'center',
  },
  instructionText: {
    fontSize: 16,
    color: 'white',
    fontWeight: '600',
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  scanFrame: {
    flex: 1,
    margin: 40,
    borderWidth: 3,
    borderColor: Colors.accent,
    borderRadius: 20,
    borderStyle: 'dashed',
  },
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  galleryButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonInner: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.accent,
  },
  placeholder: {
    width: 60,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    color: 'white',
    marginTop: 20,
    fontWeight: '600',
  },
});
