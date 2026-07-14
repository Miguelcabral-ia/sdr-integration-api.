/** Credenciais de autenticação de um conector ERP (formato livre por provider). */
export type ErpCredentials = Record<string, string>;

export interface ErpProduct {
  id: string;
  sku: string;
  name: string;
  price: number;
  stock?: number;
  raw?: unknown;
}

export interface ErpCustomer {
  id: string;
  name: string;
  document?: string;
  email?: string;
  raw?: unknown;
}

export interface ErpOrderItem {
  productId: string;
  quantity: number;
  unitPrice?: number;
}

export interface ErpOrder {
  id: string;
  customerId: string;
  items: ErpOrderItem[];
  total?: number;
  status?: string;
  raw?: unknown;
}

export interface ErpListParams {
  page?: number;
  limit?: number;
  search?: string;
}

export interface CreateErpCustomerInput {
  name: string;
  document?: string;
  email?: string;
}

export interface CreateErpOrderInput {
  customerId: string;
  items: ErpOrderItem[];
}
