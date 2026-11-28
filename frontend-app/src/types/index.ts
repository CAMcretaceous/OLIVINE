export interface DatabaseConnectionInfo {
  connected: boolean;
  database_type: string;
  configured_type: string;
  configured_host: string | null;
  configured_port: number | null;
  configured_database: string;
  active_version: string;
  table_count: number;
  tables: string[];
}

export interface Customer {
  customer_id: number;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  created_at: string;
  orders?: Order[];
  total_order_value?: number;
  total_paid?: number;
  outstanding_balance?: number;
}

export interface Product {
  product_id: number;
  name: string;
  description?: string;
  unit_price: number;
  stock_quantity: number;
  created_at: string;
}

export interface OrderItem {
  item_id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface Order {
  order_id: number;
  customer_id: number;
  customer_name?: string;
  total_amount: number;
  paid_amount: number;
  balance_amount: number;
  status: string;
  order_date: string;
  created_at: string;
  items: OrderItem[];
  payments: Payment[];
  deliveries: Delivery[];
}

export interface Payment {
  payment_id: number;
  order_id: number;
  customer_name?: string;
  amount: number;
  payment_method: string;
  payment_date: string;
  payment_status: string;
}

export interface Delivery {
  delivery_id: number;
  order_id: number;
  customer_name?: string;
  scheduled_date: string;
  delivery_status: string;
  delivery_address?: string;
}

export interface ActivityLog {
  log_id: number;
  operation_type: string;
  description: string;
  status: string;
  details?: string;
  created_at: string;
}

export interface DashboardSummary {
  total_customers: number;
  total_orders: number;
  total_products: number;
  total_revenue: number;
  pending_payments: number;
  pending_deliveries: number;
  recent_orders: Order[];
  recent_activities: ActivityLog[];
}

export interface AgentPlan {
  plan_id: string;
  user_prompt: string;
  intent: string;
  summary: string;
  confidence: number;
  customer: Customer | null;
  items: Array<{
    status: string;
    product_id: number;
    product_name: string;
    requested_name: string;
    quantity: number;
    unit_price: number;
    subtotal: number;
    available_stock: number;
    sufficient_stock: boolean;
    candidates?: any[];
  }>;
  calculations: {
    total_amount: number;
    payment_amount: number;
    balance_amount: number;
    currency: string;
    currency_symbol: string;
  };
  delivery?: {
    scheduled_date: string;
    raw_text: string;
    delivery_address?: string;
  } | null;
  payment?: {
    amount: number;
    fraction_text?: string;
    method: string;
  } | null;
  missing_information: string[];
  ambiguities: string[];
  risks: string[];
  steps: Array<{
    step_id: string;
    action: string;
    description: string;
    target_table: string;
    parameters: any;
  }>;
  requires_approval: boolean;
  can_execute: boolean;
  clarification_prompt?: string | null;
}

export interface AgentMessageResponse {
  conversation_id: string;
  assistant_reply: string;
  plan: AgentPlan;
}

export interface AgentExecuteResponse {
  success: boolean;
  plan_id: string;
  message: string;
  executed_records: {
    order_id?: number;
    customer_id?: number;
    customer_name?: string;
    items_count?: number;
    total_amount?: number;
    paid_amount?: number;
    balance_amount?: number;
    payment_id?: number;
    delivery_id?: number;
  };
  verification: {
    verified: boolean;
    status: string;
    order_verified?: boolean;
    items_count_verified?: boolean;
    balance_verified?: boolean;
  };
}
