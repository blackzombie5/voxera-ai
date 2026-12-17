import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import type {
  User,
  Customer,
  Order,
  Ticket,
  Conversation,
  Message,
  KnowledgeDocument,
  Escalation,
  AuditLog,
  AnalyticsMetrics,
  ModelConfig,
  EmbeddingConfig,
  STTConfig,
  TTSConfig,
  AppSettings,
  LoginRequest,
  LoginResponse,
  PaginatedResponse,
  ApiError,
  TicketMessage,
  RetrievedChunk,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

class ApiService {
  private client: AxiosInstance;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private refreshPromise: Promise<string> | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });

    this.setupInterceptors();
    this.loadTokens();
  }

  private loadTokens(): void {
    this.accessToken = localStorage.getItem('access_token');
    this.refreshToken = localStorage.getItem('refresh_token');
    if (this.accessToken) {
      this.client.defaults.headers.common['Authorization'] = `Bearer ${this.accessToken}`;
    }
  }

  private saveTokens(access: string, refresh: string): void {
    this.accessToken = access;
    this.refreshToken = refresh;
    localStorage.setItem('access_token', access);
    localStorage.setItem('refresh_token', refresh);
    this.client.defaults.headers.common['Authorization'] = `Bearer ${access}`;
  }

  private clearTokens(): void {
    this.accessToken = null;
    this.refreshToken = null;
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    delete this.client.defaults.headers.common['Authorization'];
  }

  private setupInterceptors(): void {
    this.client.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        if (this.accessToken && !config.headers.Authorization) {
          config.headers.Authorization = `Bearer ${this.accessToken}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

        if (error.response?.status === 401 && !originalRequest._retry && this.refreshToken) {
          originalRequest._retry = true;

          try {
            const newAccessToken = await this.refreshAccessToken();
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
            return this.client(originalRequest);
          } catch {
            this.clearTokens();
            window.location.href = '/login';
            return Promise.reject(error);
          }
        }

        return Promise.reject(error);
      }
    );
  }

  private async refreshAccessToken(): Promise<string> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = (async () => {
      const response = await axios.post(`${API_BASE_URL}/api/v1/auth/refresh`, {
        refresh_token: this.refreshToken,
      });
      const { access_token, refresh_token } = response.data;
      this.saveTokens(access_token, refresh_token);
      return access_token;
    })();

    try {
      return await this.refreshPromise;
    } finally {
      this.refreshPromise = null;
    }
  }

  // Auth
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const response = await this.client.post<LoginResponse>('/api/v1/auth/login', credentials);
    this.saveTokens(response.data.access_token, response.data.refresh_token);
    return response.data;
  }

  async logout(): Promise<void> {
    if (this.refreshToken) {
      try {
        await this.client.post('/api/v1/auth/logout', { refresh_token: this.refreshToken });
      } catch {
        // Ignore logout errors
      }
    }
    this.clearTokens();
  }

  async getCurrentUser(): Promise<User> {
    const response = await this.client.get<User>('/api/v1/auth/me');
    return response.data;
  }

  async refreshTokenApi(): Promise<{ access_token: string; refresh_token: string }> {
    const response = await this.client.post('/api/v1/auth/refresh', {
      refresh_token: this.refreshToken,
    });
    this.saveTokens(response.data.access_token, response.data.refresh_token);
    return response.data;
  }

  // Customers
  async lookupCustomer(query: { email?: string; phone?: string; external_ref?: string }): Promise<Customer | { not_found: true }> {
    const response = await this.client.post<Customer | { not_found: true }>('/api/v1/customers/lookup', query);
    return response.data;
  }

  async listCustomers(page = 1, pageSize = 20): Promise<PaginatedResponse<Customer>> {
    const response = await this.client.get<PaginatedResponse<Customer>>('/api/v1/customers/list', {
      params: { page, page_size: pageSize },
    });
    return response.data;
  }

  async getCustomer(externalRef: string): Promise<Customer> {
    const response = await this.client.get<Customer>(`/api/v1/customers/${externalRef}`);
    return response.data;
  }

  // Orders
  async getOrder(orderNumber: string): Promise<Order> {
    const response = await this.client.get<Order>(`/api/v1/orders/${orderNumber}`);
    return response.data;
  }

  async listCustomerOrders(customerExternalRef: string): Promise<Order[]> {
    const response = await this.client.get<Order[]>(`/api/v1/orders/customer/${customerExternalRef}`);
    return response.data;
  }

  // Tickets
  async createTicket(data: {
    customer_external_ref: string;
    subject: string;
    description: string;
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    category?: 'billing' | 'shipping' | 'technical' | 'returns' | 'general' | 'other';
  }): Promise<Ticket> {
    const response = await this.client.post<Ticket>('/api/v1/tickets/create', data);
    return response.data;
  }

  async listOpenTickets(page = 1, pageSize = 20): Promise<PaginatedResponse<Ticket>> {
    const response = await this.client.get<PaginatedResponse<Ticket>>('/api/v1/tickets/open', {
      params: { page, page_size: pageSize },
    });
    return response.data;
  }

  async getTicket(ticketNumber: string): Promise<Ticket> {
    const response = await this.client.get<Ticket>(`/api/v1/tickets/${ticketNumber}`);
    return response.data;
  }

  async updateTicket(ticketNumber: string, data: Partial<Ticket>): Promise<Ticket> {
    const response = await this.client.patch<Ticket>(`/api/v1/tickets/${ticketNumber}`, data);
    return response.data;
  }

  async addTicketMessage(ticketNumber: string, content: string, senderType: 'agent' | 'system' = 'agent'): Promise<TicketMessage> {
    const response = await this.client.post<TicketMessage>(`/api/v1/tickets/${ticketNumber}/messages`, {
      content,
      sender_type: senderType,
    });
    return response.data;
  }

  // Conversations
  async startConversation(data: {
    customer_external_ref?: string;
    channel?: 'web' | 'voice' | 'phone';
    language?: string;
  }): Promise<Conversation> {
    const response = await this.client.post<Conversation>('/api/v1/conversations/start', data);
    return response.data;
  }

  async getConversation(conversationId: string): Promise<Conversation> {
    const response = await this.client.get<Conversation>(`/api/v1/conversations/${conversationId}`);
    return response.data;
  }

  async sendMessage(conversationId: string, content: string, customerExternalRef?: string): Promise<Message> {
    const response = await this.client.post<Message>(`/api/v1/conversations/${conversationId}/turn`, {
      content,
      customer_external_ref: customerExternalRef,
    });
    return response.data;
  }

  async summarizeConversation(conversationId: string): Promise<{ summary: string }> {
    const response = await this.client.post<{ summary: string }>(`/api/v1/conversations/${conversationId}/summarize`);
    return response.data;
  }

  async listConversations(params?: {
    status?: string;
    customer_id?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Conversation>> {
    const response = await this.client.get<PaginatedResponse<Conversation>>('/api/v1/conversations', { params });
    return response.data;
  }

  // Knowledge Base
  async searchKnowledge(query: string, topK = 5): Promise<{ results: RetrievedChunk[]; context_block: string }> {
    const response = await this.client.post<{ results: RetrievedChunk[]; context_block: string }>('/api/v1/knowledge/search', {
      query,
      top_k: topK,
    });
    return response.data;
  }

  async listDocuments(page = 1, pageSize = 20): Promise<PaginatedResponse<KnowledgeDocument>> {
    const response = await this.client.get<PaginatedResponse<KnowledgeDocument>>('/api/v1/knowledge/docs', {
      params: { page, page_size: pageSize },
    });
    return response.data;
  }

  async uploadDocument(file: File, source?: string): Promise<KnowledgeDocument> {
    const formData = new FormData();
    formData.append('file', file);
    if (source) formData.append('source', source);

    const response = await this.client.post<KnowledgeDocument>('/api/v1/knowledge/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  async deleteDocument(documentId: string): Promise<void> {
    await this.client.delete(`/api/v1/knowledge/docs/${documentId}`);
  }

  async reindexDocument(documentId: string): Promise<KnowledgeDocument> {
    const response = await this.client.post<KnowledgeDocument>(`/api/v1/knowledge/docs/${documentId}/reindex`);
    return response.data;
  }

  // Escalations
  async listEscalations(params?: {
    status?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Escalation>> {
    const response = await this.client.get<PaginatedResponse<Escalation>>('/api/v1/escalations', { params });
    return response.data;
  }

  async getEscalation(escalationId: string): Promise<Escalation> {
    const response = await this.client.get<Escalation>(`/api/v1/escalations/${escalationId}`);
    return response.data;
  }

  async assignEscalation(escalationId: string, userId: string): Promise<Escalation> {
    const response = await this.client.patch<Escalation>(`/api/v1/escalations/${escalationId}/assign`, {
      assigned_to: userId,
    });
    return response.data;
  }

  async resolveEscalation(escalationId: string): Promise<Escalation> {
    const response = await this.client.patch<Escalation>(`/api/v1/escalations/${escalationId}/resolve`);
    return response.data;
  }

  // Analytics
  async getAnalyticsMetrics(): Promise<AnalyticsMetrics> {
    const response = await this.client.get<AnalyticsMetrics>('/api/v1/analytics/metrics');
    return response.data;
  }

  // Audit Logs
  async listAuditLogs(params?: {
    user_id?: string;
    action?: string;
    resource_type?: string;
    start_date?: string;
    end_date?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<AuditLog>> {
    const response = await this.client.get<PaginatedResponse<AuditLog>>('/api/v1/audit-logs', { params });
    return response.data;
  }

  // Settings / Config
  async getSettings(): Promise<AppSettings> {
    const response = await this.client.get<AppSettings>('/api/v1/settings');
    return response.data;
  }

  async updateSettings(settings: Partial<AppSettings>): Promise<AppSettings> {
    const response = await this.client.patch<AppSettings>('/api/v1/settings', settings);
    return response.data;
  }

  async getNotificationSettings(): Promise<any> {
    const response = await this.client.get('/api/v1/settings/notifications');
    return response.data;
  }

  async updateNotificationSettings(settings: any): Promise<any> {
    const response = await this.client.patch('/api/v1/settings/notifications', settings);
    return response.data;
  }

  async getSecuritySettings(): Promise<any> {
    const response = await this.client.get('/api/v1/settings/security');
    return response.data;
  }

  async updateSecuritySettings(settings: any): Promise<any> {
    const response = await this.client.patch('/api/v1/settings/security', settings);
    return response.data;
  }

  async getAppearanceSettings(): Promise<any> {
    const response = await this.client.get('/api/v1/settings/appearance');
    return response.data;
  }

  async updateAppearanceSettings(settings: any): Promise<any> {
    const response = await this.client.patch('/api/v1/settings/appearance', settings);
    return response.data;
  }

  async getIntegrationSettings(): Promise<any> {
    const response = await this.client.get('/api/v1/settings/integrations');
    return response.data;
  }

  async updateIntegrationSettings(settings: any): Promise<any> {
    const response = await this.client.patch('/api/v1/settings/integrations', settings);
    return response.data;
  }

  async testWebhook(url: string): Promise<any> {
    const response = await this.client.post('/api/v1/settings/webhook/test', { url });
    return response.data;
  }

  async testOllamaConnection(ollamaUrl: string, model: string): Promise<any> {
    const response = await this.client.post('/api/v1/settings/ollama/test', { ollama_url: ollamaUrl, model });
    return response.data;
  }

  async getModelConfig(): Promise<ModelConfig> {
    const response = await this.client.get<ModelConfig>('/api/v1/settings/model');
    return response.data;
  }

  async updateModelConfig(config: Partial<ModelConfig>): Promise<ModelConfig> {
    const response = await this.client.patch<ModelConfig>('/api/v1/settings/model', config);
    return response.data;
  }

  async getEmbeddingConfig(): Promise<EmbeddingConfig> {
    const response = await this.client.get<EmbeddingConfig>('/api/v1/settings/embedding');
    return response.data;
  }

  async updateEmbeddingConfig(config: Partial<EmbeddingConfig>): Promise<EmbeddingConfig> {
    const response = await this.client.patch<EmbeddingConfig>('/api/v1/settings/embedding', config);
    return response.data;
  }

  async getSTTConfig(): Promise<STTConfig> {
    const response = await this.client.get<STTConfig>('/api/v1/settings/stt');
    return response.data;
  }

  async updateSTTConfig(config: Partial<STTConfig>): Promise<STTConfig> {
    const response = await this.client.patch<STTConfig>('/api/v1/settings/stt', config);
    return response.data;
  }

  async getTTSConfig(): Promise<TTSConfig> {
    const response = await this.client.get<TTSConfig>('/api/v1/settings/tts');
    return response.data;
  }

  async updateTTSConfig(config: Partial<TTSConfig>): Promise<TTSConfig> {
    const response = await this.client.patch<TTSConfig>('/api/v1/settings/tts', config);
    return response.data;
  }

  // Users (Admin only)
  async listUsers(page = 1, pageSize = 20): Promise<PaginatedResponse<User>> {
    const response = await this.client.get<PaginatedResponse<User>>('/api/v1/users', {
      params: { page, page_size: pageSize },
    });
    return response.data;
  }

  async createUser(data: {
    email: string;
    password: string;
    full_name: string;
    role: 'admin' | 'operator' | 'viewer';
  }): Promise<User> {
    const response = await this.client.post<User>('/api/v1/users', data);
    return response.data;
  }

  async updateUser(userId: string, data: Partial<User>): Promise<User> {
    const response = await this.client.patch<User>(`/api/v1/users/${userId}`, data);
    return response.data;
  }

  async deleteUser(userId: string): Promise<void> {
    await this.client.delete(`/api/v1/users/${userId}`);
  }

  // Health
  async healthCheck(): Promise<{ status: string; version: string; environment: string }> {
    const response = await this.client.get('/api/v1/health');
    return response.data;
  }

  isAuthenticated(): boolean {
    return !!this.accessToken;
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  getUserRole(): string | null {
    // This would ideally be decoded from JWT, but for now we'll store it separately
    return localStorage.getItem('user_role');
  }

  setUserRole(role: string): void {
    localStorage.setItem('user_role', role);
  }
}

export const api = new ApiService();
export default api;