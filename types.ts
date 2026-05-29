export interface User {
  id: string;
  email: string;
  created_at?: string;
}

export interface Client {
  id: string;
  user_id: string;
  name: string;
  phone: string;
  address: string;
  created_at?: string;
}

export interface Article {
  id: string;
  user_id: string;
  item_name: string;
  price: number;
  stock_count: number;
  created_at?: string;
}

export interface BillItem {
  id?: string;
  bill_id?: string;
  article_id: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  article?: Article; // To populate related article info if needed
}

export interface Bill {
  id: string;
  user_id: string;
  client_id: string;
  total_amount: number;
  status: 'Draft' | 'Finalized';
  created_at?: string;
  client?: Client; // joined client
  bill_items?: BillItem[]; // joined items
}
