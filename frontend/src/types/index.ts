export interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'operator' | 'viewer';
  is_active: boolean;
  created_at: string;
}

export interface Customer {
  id: string;
  external_ref: string;
  email: string;
  full_name: string;
  phone?: string;
  created_at: string;
  metadata?: Record<string, unknown>;
}

export interface Order {
  id: string;
  order_number: string;
  customer_id: string;
  customer_external_ref: string;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'returned';
  total_amount: number;
  currency: string;
  items: OrderItem[];
  shipping_address?: Address;
  billing_address?: Address;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  product_name: string;
  sku: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface Address {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

export interface Ticket {
  id: string;
  ticket_number: string;
  customer_id: string;
  customer_external_ref: string;
  subject: string;
  description: string;
  status: 'open' | 'in_progress' | 'waiting_customer' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  category: 'billing' | 'shipping' | 'technical' | 'returns' | 'general' | 'other';
  assigned_to?: string;
  created_at: string;
  updated_at: string;
  resolved_at?: string;
  messages: TicketMessage[];
}

export interface TicketMessage {
  id: string;
  ticket_id: string;
  sender_type: 'customer' | 'agent' | 'system';
  sender_id?: string;
  content: string;
  created_at: string;
}

export interface Conversation {
  id: string;
  customer_id?: string;
  customer_external_ref?: string;
  channel: 'web' | 'voice' | 'phone';
  status: 'active' | 'waiting' | 'escalated' | 'closed';
  language: string;
  started_at: string;
  ended_at?: string;
  messages: Message[];
  metadata?: Record<string, unknown>;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  tool_calls?: ToolCall[];
  tool_results?: ToolResult[];
  tokens_used?: number;
  latency_ms?: number;
  created_at: string;
}

export interface ToolCall {
  name: string;
  arguments: Record<string, unknown>;
  id: string;
}

export interface ToolResult {
  tool_call_id: string;
  name: string;
  result: unknown;
}

export interface KnowledgeDocument {
  id: string;
  title: string;
  content: string;
  source: string;
  content_hash: string;
  chunk_count: number;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeChunk {
  id: string;
  document_id: string;
  content: string;
  embedding?: number[];
  chunk_index: number;
  metadata?: Record<string, unknown>;
}

export interface RetrievedChunk {
  chunk: KnowledgeChunk;
  score: number;
}

export interface Escalation {
  id: string;
  conversation_id: string;
  customer_id?: string;
  reason: string;
  status: 'pending' | 'assigned' | 'in_progress' | 'resolved';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assigned_to?: string;
  created_at: string;
  updated_at: string;
  resolved_at?: string;
}

export interface AuditLog {
  id: string;
  user_id?: string;
  action: string;
  resource_type: string;
  resource_id?: string;
  details?: Record<string, unknown>;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

export interface AnalyticsMetrics {
  total_conversations: number;
  active_conversations: number;
  total_tickets: number;
  open_tickets: number;
  avg_response_time_ms: number;
  avg_resolution_time_ms: number;
  customer_satisfaction: number;
  escalation_rate: number;
  conversations_by_channel: Record<string, number>;
  tickets_by_category: Record<string, number>;
  tickets_by_priority: Record<string, number>;
  daily_conversations: { date: string; count: number }[];
  daily_tickets: { date: string; count: number }[];
}

export interface ModelConfig {
  provider: 'ollama' | 'openai' | 'anthropic';
  model_name: string;
  base_url?: string;
  api_key?: string;
  temperature: number;
  max_tokens: number;
  system_prompt?: string;
}

export interface EmbeddingConfig {
  provider: 'fastembed' | 'openai' | 'none';
  model_name: string;
  dimensions: number;
}

export interface STTConfig {
  provider: 'faster-whisper' | 'openai';
  model_name: string;
  language?: string;
}

export interface TTSConfig {
  provider: 'piper' | 'pyttsx3' | 'openai';
  voice: string;
  speed?: number;
}

export interface AppSettings {
  app_name: string;
  app_version: string;
  environment: 'development' | 'staging' | 'production';
  api_base_url: string;
  websocket_url?: string;
  model: ModelConfig;
  embedding: EmbeddingConfig;
  stt: STTConfig;
  tts: TTSConfig;
  rag: {
    chunk_size: number;
    chunk_overlap: number;
    top_k: number;
    similarity_threshold: number;
  };
  retention: {
    conversation_days: number;
    ticket_days: number;
    audit_log_days: number;
  };
  rate_limits: {
    requests_per_minute: number;
    requests_per_hour: number;
  };
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ApiError {
  detail: string;
  status_code: number;
}