export interface TransactionPostingDTO {
  account_id: string;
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
  amount: string;
  type: string;
  account_id: string;
  category_id: string;
  description: string;
  occurred_at: string;
  created_at: string;
  updated_at: string;
  postings?: TransactionPostingDTO[];
  reversed_at?: string | null;
  reversed_by_transaction_id?: string | null;
  reversed_by_occurred_at?: string | null;
  reverses_transaction_id?: string | null;
  reverses_occurred_at?: string | null;
}

export interface FindOneResponse extends FindItem {}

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
