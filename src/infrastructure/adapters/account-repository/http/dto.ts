import type { AccountType } from "@/domain/value-objects";

export interface CreateRequest {
  name: string;
  type: AccountType;
  icon?: string;
}

export interface CreateResponse {
  id: string;
  name?: string;
  type?: string;
  icon?: string;
  created_at?: string;
  updated_at?: string;
}

export interface FindItem {
  id: string;
  name: string;
  balance?: string;
  type?: string;
  icon?: string;
  created_at: string;
  updated_at: string;
}

export interface FindOneResponse extends FindItem {}

export interface FindResponse {
  items: FindItem[];
  next_cursor: string | null;
}

export interface FindRequest {
  name?: string;
  cursor?: string;
}

export interface UpdateRequest {
  name?: string;
  icon?: string | null;
}
