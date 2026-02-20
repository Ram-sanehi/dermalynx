import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ScrollView,
  Image,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/Colors';
import { useUserStore } from '../store/userStore';
import { BlurView } from 'expo-blur';

const { width, height } = Dimensions.get('window');

export default function HomeScreen() {
  const router = useRouter();
  const { user, createUser, isLoading } = useUserStore();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [onboardingLoading, setOnboardingLoading] = useState(false);

  useEffect(() => {
    if (!user && !isLoading) {
      setShowOnboarding(true);
    }
  }, [user, isLoading]);

  const handleOnboarding = async () => {
    if (!name.trim() || !email.trim()) {
      alert('Please enter your name and email');
      return;
    }
    setOnboardingLoading(true);
    try {
      await createUser(email.trim(), name.trim());
      setShowOnboarding(false);
    } catch (error) {
      alert('Error creating user. Please try again.');
    } finally {
      setOnboardingLoading(false);
    }
  };

  const features = [
    {
      icon: 'scan-outline',
      title: 'Skin Scanner',
      description: 'AI-powered real-time skin disease detection',
      route: '/scan',
      color: Colors.primary,
    },
    {
      icon: 'chatbubble-ellipses-outline',
      title: 'AI Dermatologist',
      description: 'Chat with virtual dermatologist assistant',
      route: '/assistant',
      color: Colors.secondary,
    },
    {
      icon: 'time-outline',
      title: 'Scan History',
      description: 'View your previous scans and reports',
      route: '/history',
      color: Colors.accent,
    },
    {
      icon: 'person-outline',
      title: 'Profile',
      description: 'Manage your account and settings',
      route: '/profile',
      color: '#9C27B0',
    },
  ];

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <LinearGradient
          colors={[Colors.primary, Colors.secondary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.greeting}>Hello, {user?.name || 'User'}</Text>
              <Text style={styles.subtitle}>Welcome to Dermalynx AI</Text>
            </View>
            <TouchableOpacity
              style={styles.profileButton}
              onPress={() => router.push('/profile')}
            >
              <Ionicons name="person-circle-outline" size={40} color="white" />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* Main Scanner Button */}
        <View style={styles.scannerSection}>
          <TouchableOpacity
            style={styles.mainScanButton}
            onPress={() => router.push('/scan')}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={[Colors.accent, Colors.secondary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.scanButtonGradient}
            >
              <Ionicons name="scan" size={60} color="white" />
              <Text style={styles.scanButtonText}>Start Skin Scan</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Features Grid */}
        <View style={styles.featuresSection}>
          <Text style={styles.sectionTitle}>Features</Text>
          <View style={styles.featuresGrid}>
            {features.map((feature, index) => (
              <TouchableOpacity
                key={index}
                style={styles.featureCard}
                onPress={() => router.push(feature.route as any)}
                activeOpacity={0.7}
              >
                <View style={[styles.featureIcon, { backgroundColor: feature.color + '20' }]}>
                  <Ionicons name={feature.icon as any} size={32} color={feature.color} />
                </View>
                <Text style={styles.featureTitle}>{feature.title}</Text>
                <Text style={styles.featureDescription}>{feature.description}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Info Section */}
        <View style={styles.infoSection}>
          <Text style={styles.sectionTitle}>About Dermalynx AI</Text>
          <View style={styles.infoCard}>
            <Text style={styles.infoText}>
              Dermalynx AI is an advanced multi-modal dermatology platform that uses cutting-edge AI
              to detect skin conditions, provide detailed medical reports, and offer virtual
              dermatologist consultations.
            </Text>
            <View style={styles.infoPoints}>
              <View style={styles.infoPoint}>
                <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
                <Text style={styles.infoPointText}>AI-Powered Disease Detection</Text>
              </View>
              <View style={styles.infoPoint}>
                <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
                <Text style={styles.infoPointText}>Explainable AI with Heatmaps</Text>
              </View>
              <View style={styles.infoPoint}>
                <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
                <Text style={styles.infoPointText}>Comprehensive Medical Reports</Text>
              </View>
              <View style={styles.infoPoint}>
                <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
                <Text style={styles.infoPointText}>24/7 Virtual AI Dermatologist</Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Onboarding Modal */}
      <Modal visible={showOnboarding} animationType="fade" transparent>
        <BlurView intensity={80} style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Welcome to Dermalynx AI</Text>
            <Text style={styles.modalSubtitle}>Please enter your details to get started</Text>

            <TextInput
              style={styles.input}
              placeholder="Full Name"
              placeholderTextColor={Colors.textSecondary}
              value={name}
              onChangeText={setName}
            />

            <TextInput
              style={styles.input}
              placeholder="Email Address"
              placeholderTextColor={Colors.textSecondary}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <TouchableOpacity
              style={styles.submitButton}
              onPress={handleOnboarding}
              disabled={onboardingLoading}
            >
              <LinearGradient
                colors={[Colors.primary, Colors.secondary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.submitButtonGradient}
              >
                {onboardingLoading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.submitButtonText}>Get Started</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </BlurView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    padding: 24,
    paddingTop: 60,
    paddingBottom: 32,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
  },
  profileButton: {
    padding: 4,
  },
  scannerSection: {
    padding: 24,
    alignItems: 'center',
  },
  mainScanButton: {
    width: width - 48,
    height: 180,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  scanButtonGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanButtonText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 12,
  },
  featuresSection: {
    padding: 24,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 16,
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  featureCard: {
    width: (width - 64) / 2,
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  featureIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
  infoSection: {
    padding: 24,
  },
  infoCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  infoText: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: 16,
  },
  infoPoints: {
    gap: 12,
  },
  infoPoint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoPointText: {
    fontSize: 14,
    color: Colors.text,
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  modalContent: {
    width: width - 48,
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 24,
    textAlign: 'center',
  },
  input: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    fontSize: 16,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  submitButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 8,
  },
  submitButtonGradient: {
    padding: 16,
    alignItems: 'center',
  },
  submitButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
});
