import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Alert,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, RiskColors } from '../../constants/Colors';
import { apiService } from '../../utils/api';

export default function ReportDetailScreen() {
  const params = useLocalSearchParams();
  const [report, setReport] = useState<any>(null);
  const [scan, setScan] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadReport();
  }, [params.scanId]);

  const loadReport = async () => {
    if (!params.scanId) return;

    try {
      setIsLoading(true);
      const [reportData, scanData] = await Promise.all([
        apiService.getReport(params.scanId as string),
        apiService.getScan(params.scanId as string),
      ]);
      setReport(reportData);
      setScan(scanData);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to load report');
    } finally {
      setIsLoading(false);
    }
  };

  const downloadPDF = () => {
    const pdfUrl = apiService.getReportPdfUrl(params.scanId as string);
    Linking.openURL(pdfUrl);
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!report || !scan) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={60} color={Colors.danger} />
        <Text style={styles.errorText}>Report not found</Text>
      </View>
    );
  }

  const riskColor = RiskColors[report.risk_level as keyof typeof RiskColors] || Colors.textSecondary;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      {/* Header */}
      <LinearGradient colors={[Colors.primary, Colors.secondary]} style={styles.header}>
        <Ionicons name="document-text" size={50} color="white" />
        <Text style={styles.headerTitle}>Medical Report</Text>
        <Text style={styles.headerSubtitle}>AI-Generated Dermatology Analysis</Text>
      </LinearGradient>

      {/* Report Info */}
      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Disease:</Text>
          <Text style={styles.infoValue}>{report.disease_name}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Confidence:</Text>
          <Text style={styles.infoValue}>{(report.confidence * 100).toFixed(1)}%</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Risk Level:</Text>
          <View style={[styles.riskBadge, { backgroundColor: riskColor }]}>
            <Text style={styles.riskText}>{report.risk_level}</Text>
          </View>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Report Date:</Text>
          <Text style={styles.infoValue}>
            {new Date(report.created_at).toLocaleDateString()}
          </Text>
        </View>
      </View>

      {/* Summary */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Summary</Text>
        <Text style={styles.sectionText}>{report.summary}</Text>
      </View>

      {/* Symptoms */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Common Symptoms</Text>
        {report.symptoms.map((symptom: string, index: number) => (
          <View key={index} style={styles.listItem}>
            <Ionicons name="medical-outline" size={16} color={Colors.primary} />
            <Text style={styles.listText}>{symptom}</Text>
          </View>
        ))}
      </View>

      {/* Causes */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Possible Causes</Text>
        {report.causes.map((cause: string, index: number) => (
          <View key={index} style={styles.listItem}>
            <Ionicons name="information-circle-outline" size={16} color={Colors.secondary} />
            <Text style={styles.listText}>{cause}</Text>
          </View>
        ))}
      </View>

      {/* Precautions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Precautionary Measures</Text>
        {report.precautions.map((precaution: string, index: number) => (
          <View key={index} style={styles.listItem}>
            <Ionicons name="shield-checkmark-outline" size={16} color={Colors.success} />
            <Text style={styles.listText}>{precaution}</Text>
          </View>
        ))}
      </View>

      {/* Lifestyle Recommendations */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Lifestyle Recommendations</Text>
        {report.lifestyle_recommendations.map((rec: string, index: number) => (
          <View key={index} style={styles.listItem}>
            <Ionicons name="fitness-outline" size={16} color={Colors.accent} />
            <Text style={styles.listText}>{rec}</Text>
          </View>
        ))}
      </View>

      {/* When to Consult */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>When to Consult a Dermatologist</Text>
        <Text style={styles.sectionText}>{report.when_to_consult}</Text>
      </View>

      {/* Download PDF Button */}
      <TouchableOpacity style={styles.downloadButton} onPress={downloadPDF}>
        <LinearGradient colors={[Colors.primary, Colors.secondary]} style={styles.downloadGradient}>
          <Ionicons name="download-outline" size={24} color="white" />
          <Text style={styles.downloadText}>Download PDF Report</Text>
        </LinearGradient>
      </TouchableOpacity>

      {/* Disclaimer */}
      <View style={styles.disclaimer}>
        <Ionicons name="warning-outline" size={20} color={Colors.warning} />
        <Text style={styles.disclaimerText}>
          This is an AI-generated report for informational purposes only. It is not a substitute for
          professional medical advice, diagnosis, or treatment. Always consult a qualified healthcare
          provider.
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: 32,
  },
  errorText: {
    fontSize: 18,
    color: Colors.text,
    marginTop: 16,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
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
  infoCard: {
    backgroundColor: Colors.card,
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  infoLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  riskBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  riskText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 12,
  },
  section: {
    marginHorizontal: 16,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 12,
  },
  sectionText: {
    fontSize: 15,
    color: Colors.text,
    lineHeight: 22,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
    gap: 8,
  },
  listText: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
    lineHeight: 20,
  },
  downloadButton: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  downloadGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    gap: 8,
  },
  downloadText: {
    color: 'white',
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
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
});
