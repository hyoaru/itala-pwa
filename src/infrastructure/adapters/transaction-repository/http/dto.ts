export interface DisplayAccountDTO {
  id: string;
  name: string;
  type: string;
  icon?: string | null;
}

export interface TransactionPostingDTO {
  id?: string;
  account_id: string;
  account?: DisplayAccountDTO | null;
  amount: string | number;
}

export interface CreateRequest {
  description: string;
  occurred_at: string;
  postings: TransactionPostingDTO[];
}

export interface CreateResponse {
  id: string;
  description: string;
  occurred_at: string;
  display_amount: string;
  display_account_id: string;
  display_kind: string;
  display_account_count: number;
}

export interface FindItem {
  id: string;
  transaction_id?: string;
  description: string;
  occurred_at: string;
  display_amount?: string;
  display_account_id?: string;
  display_account?: DisplayAccountDTO | null;
  display_kind?: string;
  display_account_count?: number;
  amount?: string;
  type?: string;
  account_id?: string;
  category_id?: string;
  created_at?: string;
  updated_at?: string;
  postings?: TransactionPostingDTO[];
  reversed_at?: string | null;
  reversed_by_transaction_id?: string | null;
  reversed_by_occurred_at?: string | null;
  reverses_transaction_id?: string | null;
  reverses_occurred_at?: string | null;
}

export interface FindOneResponse {
  id: string;
  description: string;
  occurred_at: string;
  created_at?: string;
  amount?: string;
  type?: string;
  account_id?: string;
  category_id?: string;
  updated_at?: string;
  postings: TransactionPostingDTO[];
  reversed_at?: string | null;
  reversed_by_transaction_id?: string | null;
  reversed_by_occurred_at?: string | null;
  reverses_transaction_id?: string | null;
  reverses_occurred_at?: string | null;
}

export interface FindResponse {
  items: FindItem[];
  next_cursor: string | null;
}

export interface FindRequest {
  type?: string;
  account_id?: string;
  category_id?: string;
  from?: string;
  to?: string;
  cursor?: string;
}

export interface ReversedItem {
  id: string;
  transaction_id: string;
  description: string;
  occurred_at: string;
  display_amount: string;
  display_account_id: string;
  display_account?: DisplayAccountDTO | null;
  display_kind: string;
  display_account_count: number;
  row_type: string;
  reversed_by_transaction_id?: string | null;
  reversed_by_occurred_at?: string | null;
  reverses_transaction_id?: string | null;
  reverses_occurred_at?: string | null;
}

export interface ReversedResponse {
  items: ReversedItem[];
  next_cursor: string | null;
}

export interface ReversedRequest {
  limit?: number;
  cursor?: string;
}

export interface UpdateRequest {
  amount: string;
  account_id: string;
  category_id: string;
  description: string;
  occurred_at: string;
}

export interface ReverseRequest {
  occurred_at: string;
}

export interface ReverseResponse {
  id: string;
}
