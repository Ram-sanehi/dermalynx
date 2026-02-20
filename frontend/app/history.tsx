import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, RiskColors } from '../constants/Colors';
import { apiService } from '../utils/api';
import { useUserStore } from '../store/userStore';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

export default function HistoryScreen() {
  const router = useRouter();
  const { user } = useUserStore();
  const [scans, setScans] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadScans();
  }, [user]);

  const loadScans = async () => {
    if (!user) return;

    try {
      setIsLoading(true);
      const userScans = await apiService.getUserScans(user.id);
      setScans(userScans);
    } catch (error) {
      console.error('Error loading scans:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const renderScanItem = ({ item }: { item: any }) => {
    const riskColor = RiskColors[item.risk_level as keyof typeof RiskColors] || Colors.textSecondary;
    const scanDate = new Date(item.scan_date);

    return (
      <TouchableOpacity
        style={styles.scanCard}
        onPress={() =>
          router.push({
            pathname: '/report/[scanId]',
            params: { scanId: item.id },
          })
        }
      >
        <Image source={{ uri: item.image_base64 }} style={styles.thumbnail} />
        <View style={styles.scanInfo}>
          <Text style={styles.diseaseName}>{item.disease_detected}</Text>
          <Text style={styles.scanDate}>
            {scanDate.toLocaleDateString()} {scanDate.toLocaleTimeString()}
          </Text>
          <View style={styles.scanMeta}>
            <View style={[styles.riskBadge, { backgroundColor: riskColor }]}>
              <Text style={styles.riskText}>{item.risk_level}</Text>
            </View>
            <Text style={styles.confidence}>
              {(item.confidence_score * 100).toFixed(0)}% confidence
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={24} color={Colors.textSecondary} />
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (scans.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="document-outline" size={80} color={Colors.textSecondary} />
        <Text style={styles.emptyTitle}>No Scan History</Text>
        <Text style={styles.emptyText}>Your past skin scans will appear here</Text>
        <TouchableOpacity style={styles.scanButton} onPress={() => router.push('/scan')}>
          <LinearGradient colors={[Colors.primary, Colors.secondary]} style={styles.scanButtonGradient}>
            <Text style={styles.scanButtonText}>Start First Scan</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={scans}
        renderItem={renderScanItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <Text style={styles.header}>Your scan history ({scans.length})</Text>
        }
      />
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: 32,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text,
    marginTop: 20,
  },
  emptyText: {
    fontSize: 16,
    color: Colors.textSecondary,
    marginTop: 8,
    textAlign: 'center',
  },
  scanButton: {
    marginTop: 24,
    borderRadius: 12,
    overflow: 'hidden',
  },
  scanButtonGradient: {
    paddingHorizontal: 32,
    paddingVertical: 16,
  },
  scanButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  listContent: {
    padding: 16,
  },
  header: {
    fontSize: 16,
    color: Colors.textSecondary,
    marginBottom: 16,
  },
  scanCard: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  thumbnail: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: Colors.border,
  },
  scanInfo: {
    flex: 1,
    marginLeft: 12,
  },
  diseaseName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 4,
  },
  scanDate: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  scanMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  riskBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  riskText: {
    color: 'white',
    fontSize: 11,
    fontWeight: '600',
  },
  confidence: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
});
