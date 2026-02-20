import axios from 'axios';
import Constants from 'expo-constants';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

const api = axios.create({
  baseURL: `${BACKEND_URL}/api`,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface User {
  id: string;
  email: string;
  name: string;
  created_at: string;
}

export interface ScanResult {
  success: boolean;
  scan: {
    id: string;
    user_id: string;
    image_base64: string;
    disease_detected: string;
    confidence_score: number;
    risk_level: string;
    heatmap_base64: string;
    scan_date: string;
    metadata: any;
  };
  report: {
    id: string;
    scan_id: string;
    disease_name: string;
    confidence: number;
    summary: string;
    symptoms: string[];
    causes: string[];
    precautions: string[];
    lifestyle_recommendations: string[];
    when_to_consult: string;
    risk_level: string;
    created_at: string;
  };
}

export const apiService = {
  // User endpoints
  createUser: async (email: string, name: string): Promise<User> => {
    const response = await api.post('/users', { email, name });
    return response.data;
  },

  getUser: async (userId: string): Promise<User> => {
    const response = await api.get(`/users/${userId}`);
    return response.data;
  },

  // Scan endpoints
  createScan: async (userId: string, imageBase64: string): Promise<ScanResult> => {
    const response = await api.post('/scans', {
      user_id: userId,
      image_base64: imageBase64,
    });
    return response.data;
  },

  getUserScans: async (userId: string) => {
    const response = await api.get(`/scans/user/${userId}`);
    return response.data;
  },

  getScan: async (scanId: string) => {
    const response = await api.get(`/scans/${scanId}`);
    return response.data;
  },

  // Report endpoints
  getReport: async (scanId: string) => {
    const response = await api.get(`/reports/${scanId}`);
    return response.data;
  },

  getReportPdfUrl: (scanId: string) => {
    return `${BACKEND_URL}/api/reports/${scanId}/pdf`;
  },

  // Chat endpoints
  sendMessage: async (userId: string, message: string, conversationId?: string) => {
    const response = await api.post('/chat', {
      user_id: userId,
      message,
      conversation_id: conversationId,
    });
    return response.data;
  },

  getUserConversations: async (userId: string) => {
    const response = await api.get(`/conversations/user/${userId}`);
    return response.data;
  },

  getConversation: async (conversationId: string) => {
    const response = await api.get(`/conversations/${conversationId}`);
    return response.data;
  },
};

export default api;
