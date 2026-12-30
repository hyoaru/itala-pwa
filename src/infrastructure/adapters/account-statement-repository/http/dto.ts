export interface StatementAccountDTO {
  id: string;
  name: string;
  type: string;
  icon?: string | null;
}

export interface StatementEntryDTO {
  id: string;
  transaction_id: string;
  account_id: string;
  account?: StatementAccountDTO | null;
  amount: string | number;
  description: string;
  transaction_occurred_at: string;
}

export interface StatementEntriesResponseDTO {
  items: StatementEntryDTO[];
  next_cursor: string | null;
}

export interface StatementEntriesRequestDTO {
  limit?: number;
  cursor?: string;
}
