import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, RiskColors } from '../constants/Colors';

const { width } = Dimensions.get('window');

export default function ResultsScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const [scanData, setScanData] = useState<any>(null);

  useEffect(() => {
    if (params.scanData) {
      const data = JSON.parse(params.scanData as string);
      setScanData(data);
    }
  }, [params]);

  if (!scanData) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const { scan, report } = scanData;
  const riskColor = RiskColors[scan.risk_level as keyof typeof RiskColors] || Colors.textSecondary;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      {/* Header Card */}
      <LinearGradient
        colors={[Colors.primary, Colors.secondary]}
        style={styles.headerCard}
      >
        <Ionicons name="checkmark-circle" size={60} color="white" />
        <Text style={styles.headerTitle}>Analysis Complete</Text>
        <Text style={styles.headerSubtitle}>AI-powered dermatology diagnosis</Text>
      </LinearGradient>

      {/* Results Card */}
      <View style={styles.resultCard}>
        <View style={styles.resultHeader}>
          <Text style={styles.diseaseTitle}>{scan.disease_detected}</Text>
          <View style={[styles.riskBadge, { backgroundColor: riskColor }]}>
            <Text style={styles.riskText}>{scan.risk_level} Risk</Text>
          </View>
        </View>

        <View style={styles.confidenceSection}>
          <Text style={styles.confidenceLabel}>Confidence Score</Text>
          <View style={styles.confidenceBar}>
            <View
              style={[
                styles.confidenceFill,
                {
                  width: `${scan.confidence_score * 100}%`,
                  backgroundColor: riskColor,
                },
              ]}
            />
          </View>
          <Text style={styles.confidenceValue}>{(scan.confidence_score * 100).toFixed(1)}%</Text>
        </View>
      </View>

      {/* Images Section */}
      <View style={styles.imagesSection}>
        <Text style={styles.sectionTitle}>Explainable AI Visualization</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imageScroll}>
          <View style={styles.imageContainer}>
            <Text style={styles.imageLabel}>Original Scan</Text>
            <Image source={{ uri: scan.image_base64 }} style={styles.scanImage} />
          </View>
          <View style={styles.imageContainer}>
            <Text style={styles.imageLabel}>AI Heatmap (Grad-CAM)</Text>
            <Image source={{ uri: scan.heatmap_base64 }} style={styles.scanImage} />
          </View>
        </ScrollView>
        <Text style={styles.heatmapExplanation}>
          The heatmap shows which areas of the skin the AI focused on to make its prediction. Brighter
          areas indicate higher importance in the diagnosis.
        </Text>
      </View>

      {/* Report Summary */}
      <View style={styles.reportSection}>
        <Text style={styles.sectionTitle}>Medical Report Summary</Text>
        <View style={styles.reportCard}>
          <Text style={styles.reportText}>{report.summary}</Text>
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() =>
              router.push({
                pathname: '/report/[scanId]',
                params: { scanId: scan.id },
              })
            }
          >
            <LinearGradient
              colors={[Colors.primary, Colors.secondary]}
              style={styles.buttonGradient}
            >
              <Ionicons name="document-text-outline" size={24} color="white" />
              <Text style={styles.buttonText}>View Full Report</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => router.push('/assistant')}
          >
            <Ionicons name="chatbubble-ellipses-outline" size={24} color={Colors.primary} />
            <Text style={styles.secondaryButtonText}>Consult AI Dermatologist</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Disclaimer */}
      <View style={styles.disclaimer}>
        <Ionicons name="information-circle-outline" size={20} color={Colors.warning} />
        <Text style={styles.disclaimerText}>
          This is an AI-generated analysis for informational purposes only. Always consult a qualified
          dermatologist for professional medical advice.
        </Text>
      </View>
    </ScrollView>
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
  headerCard: {
    padding: 32,
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 12,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  resultCard: {
    backgroundColor: Colors.card,
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  diseaseTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text,
    flex: 1,
  },
  riskBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  riskText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 12,
  },
  confidenceSection: {
    marginTop: 8,
  },
  confidenceLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  confidenceBar: {
    height: 8,
    backgroundColor: Colors.border,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  confidenceFill: {
    height: '100%',
  },
  confidenceValue: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  imagesSection: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 12,
  },
  imageScroll: {
    marginBottom: 12,
  },
  imageContainer: {
    marginRight: 16,
  },
  imageLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  scanImage: {
    width: width - 80,
    height: width - 80,
    borderRadius: 12,
    backgroundColor: Colors.border,
  },
  heatmapExplanation: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
    fontStyle: 'italic',
  },
  reportSection: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  reportCard: {
    backgroundColor: Colors.card,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  reportText: {
    fontSize: 15,
    color: Colors.text,
    lineHeight: 22,
  },
  actionButtons: {
    gap: 12,
  },
  primaryButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    gap: 8,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    backgroundColor: Colors.card,
    borderWidth: 2,
    borderColor: Colors.primary,
    gap: 8,
  },
  secondaryButtonText: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  disclaimer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    padding: 16,
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.warning,
    gap: 12,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
});
