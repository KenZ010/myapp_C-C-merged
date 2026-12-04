const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "https://backend-production-dcaab.up.railway.app/api";

// ─── Cookie helpers ───────────────────────────────────────────────────────────
function setCookie(name: string, value: string) {
  const isProduction = window.location.protocol === 'https:';
  document.cookie = `${name}=${value}; path=/; SameSite=Lax${isProduction ? '; Secure' : ''}`;
}

function deleteCookie(name: string) {
  document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

// ─── Token helpers ────────────────────────────────────────────────────────────
const getToken = () => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) return token;
  }
  if (typeof document === 'undefined') return '';
  const cookies = document.cookie.split(';');
  const tokenCookie = cookies.find(c => c.trim().startsWith('token='));
  if (!tokenCookie) return '';
  return tokenCookie.trim().slice('token='.length);
};

function persistSession(token: string) {
  localStorage.setItem('token', token);
  setCookie('token', token);
  setCookie('active_token', token);
}

export function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  deleteCookie('token');
  deleteCookie('active_token');
}

const authHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${getToken()}`,
});

// Parses a JSON response and throws a readable Error when the request failed,
// so callers' catch blocks actually fire (and can show the server's message).
async function parseJson(res: Response, fallback: string) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || `${fallback} (HTTP ${res.status})`);
  return data;
}

// Like parseJson, but never throws on HTTP errors: returns { ok, message }
// so UI code can show the server's message (used by the OTP endpoints).
async function parseOk(res: Response, fallback: string) {
  const data = await res.json().catch(() => ({}));
  return {
    ok: res.ok,
    message: (data?.message as string | undefined) || (res.ok ? undefined : fallback),
  };
}

export const api = {
  // ── AUTH ────────────────────────────────────────────────────────────────────
  login: async (name: string, password: string) => {
    const res = await fetch(`${API_URL}/employees/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, password }),
    });
    const data = await res.json();
    if (data.token) persistSession(data.token);
    return data;
  },
  // NOTE: repo-a sent { name, password }, repo-b sends { email, password }.
  // Using repo-b's version. Change to match what your backend expects.
  loginCustomer: async (email: string, password: string) => {
    const res = await fetch(`${API_URL}/customers/login-customer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (data.token) persistSession(data.token);
    return data;
  },
  loginAdmin: async (name: string, password: string) => {
    const res = await fetch(`${API_URL}/employees/login-admin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, password }),
    });
    const data = await res.json();
    if (data.token) persistSession(data.token);
    return data;
  },

  // ── EMPLOYEES ───────────────────────────────────────────────────────────────
  getEmployees: async () => {
    const res = await fetch(`${API_URL}/employees`, { headers: authHeaders() });
    return res.json();
  },
  getEmployee: async (id: string) => {
    const res = await fetch(`${API_URL}/employees/${id}`, { headers: authHeaders() });
    return res.json();
  },
  createEmployee: async (data: Record<string, unknown>) => {
    const res = await fetch(`${API_URL}/employees`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    return res.json();
  },
  updateEmployee: async (id: string, data: Record<string, unknown>) => {
    const res = await fetch(`${API_URL}/employees/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    return res.json();
  },
  deleteEmployee: async (id: string) => {
    const res = await fetch(`${API_URL}/employees/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    return res.json();
  },

  // ── SUPPLIERS ───────────────────────────────────────────────────────────────
  getSuppliers: async () => {
    const res = await fetch(`${API_URL}/suppliers`, { headers: authHeaders() });
    return res.json();
  },
  getSupplier: async (id: string) => {
    const res = await fetch(`${API_URL}/suppliers/${id}`, { headers: authHeaders() });
    return res.json();
  },
  createSupplier: async (data: Record<string, unknown>) => {
    const res = await fetch(`${API_URL}/suppliers`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    return res.json();
  },
  updateSupplier: async (id: string, data: Record<string, unknown>) => {
    const res = await fetch(`${API_URL}/suppliers/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    return res.json();
  },
  deleteSupplier: async (id: string) => {
    const res = await fetch(`${API_URL}/suppliers/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    return res.json();
  },

  // ── CUSTOMERS ───────────────────────────────────────────────────────────────
  getCustomers: async () => {
    const res = await fetch(`${API_URL}/customers`, { headers: authHeaders() });
    return res.json();
  },
  getCustomer: async (id: string) => {
    const res = await fetch(`${API_URL}/customers/${id}`, { headers: authHeaders() });
    return res.json();
  },
  createCustomer: async (data: Record<string, unknown>) => {
    // data must include `otp` (the code emailed via requestCustomerOtp)
    const res = await fetch(`${API_URL}/customers`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    return res.json();
  },
  updateCustomer: async (id: string, data: Record<string, unknown>) => {
    const res = await fetch(`${API_URL}/customers/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    return res.json();
  },
  deleteCustomer: async (id: string) => {
    const res = await fetch(`${API_URL}/customers/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    return res.json();
  },

  // ADMIN: step 1 of account creation. Emails a 6-digit code to the customer.
  requestCustomerOtp: async (email: string) => {
    const res = await fetch(`${API_URL}/customers/request-otp`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ email }),
    });
    return parseOk(res, 'Failed to send verification code');
  },

  // CUSTOMER: password change, step 1. Emails a code to the email on their account.
  requestPasswordOtp: async () => {
    const res = await fetch(`${API_URL}/customers/password/request-otp`, {
      method: 'POST',
      headers: authHeaders(),
    });
    return parseOk(res, 'Failed to send verification code');
  },

  // CUSTOMER: password change, step 2. Verifies the code and sets the new password.
  changePassword: async (otp: string, newPassword: string) => {
    const res = await fetch(`${API_URL}/customers/password/change`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ otp, newPassword }),
    });
    return parseOk(res, 'Failed to change password');
  },

  // ── PRODUCTS ────────────────────────────────────────────────────────────────
  getProducts: async () => {
    const res = await fetch(`${API_URL}/products`);
    return res.json();
  },
  getProduct: async (id: string) => {
    const res = await fetch(`${API_URL}/products/${id}`);
    return res.json();
  },
  createProduct: async (data: Record<string, unknown>) => {
    const res = await fetch(`${API_URL}/products`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    return res.json();
  },
  // repo-b version (throws on error)
  updateProduct: async (id: string, data: Record<string, unknown>) => {
    const res = await fetch(`${API_URL}/products/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to update product');
    return json;
  },
  deleteProduct: async (id: string) => {
    const res = await fetch(`${API_URL}/products/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error('Delete failed');
  },
  uploadProductImage: async (productId: string, file: File) => {
    const form = new FormData();
    form.append('image', file);
    const res = await fetch(`${API_URL}/upload/product/${productId}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${getToken()}` }, // no Content-Type: browser sets the boundary
      body: form,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Image upload failed');
    return data;
  },

  // ── CART ────────────────────────────────────────────────────────────────────
  getCart: async (customerId: string) => {
    const res = await fetch(`${API_URL}/cart/${customerId}`, { headers: authHeaders() });
    return res.json();
  },
  addCartItem: async (customerId: string, productId: string, quantity: number) => {
    const res = await fetch(`${API_URL}/cart/${customerId}/items`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ productId, quantity }),
    });
    return res.json();
  },
  updateCartItem: async (customerId: string, itemId: string, quantity: number) => {
    const res = await fetch(`${API_URL}/cart/${customerId}/items/${itemId}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ quantity }),
    });
    return res.json();
  },
  removeCartItem: async (customerId: string, itemId: string) => {
    const res = await fetch(`${API_URL}/cart/${customerId}/items/${itemId}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    return res.json();
  },
  clearCart: async (customerId: string) => {
    const res = await fetch(`${API_URL}/cart/${customerId}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    return res.json();
  },

  // ── ORDERS ──────────────────────────────────────────────────────────────────
  placeOrder: async (payload: {
    customerId:    string;
    paymentMethod: 'cod' | 'gcash';
    gcashRef?:     string;
    receiptImage?: string;   // GCash receipt URL (from uploadReceipt)
    cashGiven?:    number | string;
    note?:         string;
    items: {
      productId: string;
      quantity:  number;
      price:     number;
    }[];
  }) => {
    const res = await fetch(`${API_URL}/orders`, {
      method:  'POST',
      headers: authHeaders(),
      body:    JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to place order');
    return data;
  },

  placeWalkInOrder: async (payload: {
    items: { productId: string; quantity: number }[];
    paymentMethod: 'cash' | 'gcash';
    cashGiven?: number;
    gcashRef?: string;
    receiptImage?: string;          // ← ADDED (Cloudinary URL from uploadReceipt)
    customerId?: string;
    walkInName: string;
    walkInStoreName?: string;       // ← ADDED
    walkInPhone?: string;
    walkInAddress: string;
  }) => {
    const res = await fetch(`${API_URL}/orders/walk-in`, {
      method:  'POST',
      headers: authHeaders(),
      body:    JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Failed to place walk-in order');
    return data as { saleId: string; totalAmount: number; change: number | null };
  },

  // ← ADDED: GET /api/payments/gcash-ref  ->  { valid: boolean, exists: boolean }
  checkGcashRef: async (ref: string) => {
    const res = await fetch(
      `${API_URL}/payments/gcash-ref?ref=${encodeURIComponent(ref)}`,
      { headers: authHeaders() },
    );
    return parseJson(res, 'Failed to check the reference number');
  },

  // ← ADDED: POST /api/upload/receipt (field name must be "image")  ->  { receiptImage: string }
  uploadReceipt: async (file: File) => {
    const form = new FormData();
    form.append('image', file);
    const res = await fetch(`${API_URL}/upload/receipt`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getToken()}` }, // no Content-Type: browser sets the boundary
      body: form,
    });
    return parseJson(res, 'Failed to upload receipt');
  },

  getActiveOrders: async () => {
    const res = await fetch(`${API_URL}/orders/active`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to fetch active orders');
    return res.json();
  },
  getCompletedOrders: async () => {
    const res = await fetch(`${API_URL}/orders/completed`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to fetch completed orders');
    return res.json();
  },
  getCustomerOrders: async (customerId: string) => {
    const res = await fetch(`${API_URL}/orders/customer/${customerId}`, {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch customer orders');
    return res.json();
  },
  // Active drivers the cashier can pick from before dispatching an order
  getDrivers: async () => {
    const res = await fetch(`${API_URL}/orders/drivers`, { headers: authHeaders() });
    return parseJson(res, 'Failed to fetch drivers');
  },
  // driverId is required by the backend when status is OUT_FOR_DELIVERY
  updateOrderStatus: async (
    orderId: string,
    status: string,
    driverId?: string,
    remittedAmount?: number,
  ) => {
    const res = await fetch(`${API_URL}/orders/${orderId}/status`, {
      method:  'PATCH',
      headers: authHeaders(),
      body:    JSON.stringify({ status, driverId, remittedAmount }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to update order status');
    return data;
  },

  // ── RETURNS ─────────────────────────────────────────────────────────────────
  // CUSTOMER: submit a return request
  submitReturnRequest: async (payload: {
    saleId:     string;
    reason:     'WRONG_ITEM_SENT' | 'DAMAGED' | 'EXPIRED' | 'OTHER';
    items:      { orderLineId: string; returnQty: number }[];
    proofImage?: string;
  }) => {
    const res = await fetch(`${API_URL}/returns`, {
      method:  'POST',
      headers: authHeaders(),
      body:    JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to submit return request');
    return data;
  },
  // EMPLOYEE: approve or reject a return request
  reviewReturnRequest: async (
    returnRequestId: string,
    action:          'APPROVE' | 'REJECT',
    reviewNote?:     string,
  ) => {
    const res = await fetch(`${API_URL}/returns/${returnRequestId}`, {
      method:  'PATCH',
      headers: authHeaders(),
      body:    JSON.stringify({ action, reviewNote }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to review return request');
    return data;
  },
  getReturnRequests: async (params?: {
    status?:      string;
    customerId?:  string;
    saleId?:      string;
    from?:        string;
    to?:          string;
    page?:        number;
    limit?:       number;
  }) => {
    const query = new URLSearchParams();
    if (params?.status)     query.set('status',     params.status);
    if (params?.customerId) query.set('customerId', params.customerId);
    if (params?.saleId)     query.set('saleId',     params.saleId);
    if (params?.from)       query.set('from',       params.from);
    if (params?.to)         query.set('to',         params.to);
    if (params?.page)       query.set('page',       String(params.page));
    if (params?.limit)      query.set('limit',      String(params.limit));
    const res = await fetch(`${API_URL}/returns?${query.toString()}`, {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch return requests');
    return res.json();
  },
  getReturnRequestById: async (returnRequestId: string) => {
    const res = await fetch(`${API_URL}/returns/${returnRequestId}`, {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch return request');
    return res.json();
  },

  // ── REPLACEMENTS (approved return → delivered to the customer, no payment) ──
  // CASHIER: approved + out-for-delivery returns. Customers get only their own.
  getActiveReturns: async () => {
    const res = await fetch(`${API_URL}/returns/active`, { headers: authHeaders() });
    return parseJson(res, 'Failed to fetch replacements');
  },
  // CASHIER: send the replacement with a driver (inventory is deducted here)
  dispatchReplacement: async (returnRequestId: string, driverId: string) => {
    const res = await fetch(`${API_URL}/returns/${returnRequestId}/dispatch`, {
      method:  'PATCH',
      headers: authHeaders(),
      body:    JSON.stringify({ driverId }),
    });
    return parseJson(res, 'Failed to send the replacement');
  },
  // CASHIER / DRIVER: replacement delivered and bad items collected → COMPLETED
  completeReturn: async (returnRequestId: string, closeNote?: string) => {
    const res = await fetch(`${API_URL}/returns/${returnRequestId}/complete`, {
      method:  'PATCH',
      headers: authHeaders(),
      body:    JSON.stringify({ closeNote }),
    });
    return parseJson(res, 'Failed to complete the return');
  },
  // CASHIER: cancel an approved return before it is dispatched
  cancelReturnRequest: async (returnRequestId: string, closeNote?: string) => {
    const res = await fetch(`${API_URL}/returns/${returnRequestId}/cancel`, {
      method:  'PATCH',
      headers: authHeaders(),
      body:    JSON.stringify({ closeNote }),
    });
    return parseJson(res, 'Failed to cancel the return');
  },
  // CUSTOMER: confirm the replacement arrived
  confirmReplacementReceived: async (returnRequestId: string) => {
    const res = await fetch(`${API_URL}/returns/${returnRequestId}/received`, {
      method:  'PATCH',
      headers: authHeaders(),
    });
    return parseJson(res, 'Failed to confirm receipt');
  },

  // ── LOSS REPORTS ────────────────────────────────────────────────────────────
  fileLossReport: async (data: {
    productId:  string;
    quantity:   number;
    lossReason: 'EXPIRED' | 'DAMAGED' | 'THEFT' | 'COUNT_ERROR' | 'OTHER';
    reason?:    string;
  }) => {
    const res = await fetch(`${API_URL}/loss-reports`, {
      method:  'POST',
      headers: authHeaders(),
      body:    JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.message || 'Failed to file loss report');
    return result;
  },
  getLossReports: async (params?: {
    lossReason?: string;
    productId?:  string;
    from?:       string;
    to?:         string;
    page?:       number;
    limit?:      number;
  }) => {
    const query = new URLSearchParams();
    if (params?.lossReason) query.set('lossReason', params.lossReason);
    if (params?.productId)  query.set('productId',  params.productId);
    if (params?.from)       query.set('from',       params.from);
    if (params?.to)         query.set('to',         params.to);
    if (params?.page)       query.set('page',       String(params.page));
    if (params?.limit)      query.set('limit',      String(params.limit));
    const res = await fetch(`${API_URL}/loss-reports?${query.toString()}`, {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch loss reports');
    return res.json();
  },
  getLossReportSummary: async (params?: { from?: string; to?: string }) => {
    const query = new URLSearchParams();
    if (params?.from) query.set('from', params.from);
    if (params?.to)   query.set('to',   params.to);
    const res = await fetch(`${API_URL}/loss-reports/summary?${query.toString()}`, {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch loss report summary');
    return res.json();
  },

  // ── ORDER REQUESTS (inventory manager → admin approval) ─────────────────────
  getOrderRequests: async () => {
    const res = await fetch(`${API_URL}/order-requests`, { headers: authHeaders() });
    return parseJson(res, 'Failed to fetch order requests');
  },
  createOrderRequest: async (data: {
    supplierId: string;
    notes?: string;
    items: { productId: string; quantity: number; costPrice: number; unit?: string }[];
  }) => {
    const res = await fetch(`${API_URL}/order-requests`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    return parseJson(res, 'Failed to create order request');
  },
  updateOrderRequest: async (
    id: string,
    data: { status: 'APPROVED' | 'REJECTED'; adminRemarks?: string },
  ) => {
    const res = await fetch(`${API_URL}/order-requests/${id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    return parseJson(res, 'Failed to update order request');
  },

  // ── DELIVERIES ──────────────────────────────────────────────────────────────
  getDeliveries: async () => {
    const res = await fetch(`${API_URL}/deliveries`, { headers: authHeaders() });
    return res.json();
  },
  getDelivery: async (id: string) => {
    const res = await fetch(`${API_URL}/deliveries/${id}`, { headers: authHeaders() });
    return res.json();
  },
  createDelivery: async (data: Record<string, unknown>) => {
    const res = await fetch(`${API_URL}/deliveries`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    return res.json();
  },
  // repo-b version (throws on error)
  updateDelivery: async (id: string, data: Record<string, unknown>) => {
    const res = await fetch(`${API_URL}/deliveries/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to update delivery');
    return json;
  },
  receiveDelivery: async (
    id: string,
    employeeId: string,
    items: { deliveryItemId: string; receivedQty: number; expiryDate: string }[]
  ) => {
    const res = await fetch(`${API_URL}/deliveries/${id}/receive`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ employeeId, items }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to receive delivery');
    return data;
  },
  getExpiringItems: async (days: number = 30) => {
    const res = await fetch(`${API_URL}/deliveries/expiring-soon?days=${days}`, {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch expiring items');
    return res.json();
  },
  getExpiredItems: async () => {
    const res = await fetch(`${API_URL}/deliveries/expired`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to fetch expired items');
    return res.json();
  },
  getProductExpiryStatus: async () => {
    const res = await fetch(`${API_URL}/deliveries/expiry-status`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to fetch expiry status');
    return res.json();
  },

  // ── STOCK BATCHES ───────────────────────────────────────────────────────────
  getAllStockBatches: async () => {
    const res = await fetch(`${API_URL}/stock-batches`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to fetch stock batches');
    return res.json();
  },
  getStockBatches: async (productId: string) => {
    const res = await fetch(`${API_URL}/stock-batches/${productId}`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to fetch stock batches');
    return res.json();
  },
  getExpiringBatches: async (days: number = 30) => {
    const res = await fetch(`${API_URL}/stock-batches/expiring?days=${days}`, {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch expiring batches');
    return res.json();
  },
  getExpiredBatches: async () => {
    const res = await fetch(`${API_URL}/stock-batches/expired`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to fetch expired batches');
    return res.json();
  },
  writeOffExpiredBatches: async (employeeId: string) => {
    const res = await fetch(`${API_URL}/stock-batches/write-off`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ employeeId }),
    });
    if (!res.ok) throw new Error('Failed to write off expired batches');
    return res.json();
  },
  // STOCK MANAGER: deduct ONE expired batch from the product's inventory
  writeOffBatch: async (batchId: string) => {
    const res = await fetch(`${API_URL}/stock-batches/${batchId}/write-off`, {
      method: 'POST',
      headers: authHeaders(),
    });
    return parseJson(res, 'Failed to deduct the expired batch');
  },
  updateBatchExpiry: async (batchId: string, expiryDate: string | null) => {
    const res = await fetch(`${API_URL}/stock-batches/${batchId}/expiry`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ expiryDate }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to update expiration date');
    return json;
  },

  // ── PROMOS ──────────────────────────────────────────────────────────────────
  getActivePromos: async () => {
    const res = await fetch(`${API_URL}/promos/active`);
    return res.json();
  },
  getPromos: async () => {
    const res = await fetch(`${API_URL}/promos`, { headers: authHeaders() });
    return res.json();
  },
  createPromo: async (data: Record<string, unknown>) => {
    const res = await fetch(`${API_URL}/promos`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    return parseJson(res, 'Failed to create promo');
  },
  updatePromo: async (id: string, data: Record<string, unknown>) => {
    const res = await fetch(`${API_URL}/promos/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    return parseJson(res, 'Failed to update promo');
  },
  deletePromo: async (id: string) => {
    const res = await fetch(`${API_URL}/promos/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    return parseJson(res, 'Failed to delete promo');
  },
  // Deactivating needs no body. Activating requires a new date range and discount %.
  togglePromo: async (id: string, dates?: { dateEffective: string; lastDate: string; discountPercent: number }) => {
    const res = await fetch(`${API_URL}/promos/${id}/toggle`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(dates ?? {}),
    });
    return parseJson(res, 'Failed to toggle promo');
  },

  // ── INVENTORY LOGS ──────────────────────────────────────────────────────────
  getInventoryLogs: async (params?: {
    page?:       number;
    limit?:      number;
    type?:       string;
    product?:    string;
    lossReason?: string;
  }) => {
    const query = new URLSearchParams();
    if (params?.page)       query.set('page',       String(params.page));
    if (params?.limit)      query.set('limit',      String(params.limit));
    if (params?.type)       query.set('type',       params.type);
    if (params?.product)    query.set('product',    params.product);
    if (params?.lossReason) query.set('lossReason', params.lossReason);
    const res = await fetch(`${API_URL}/inventory-logs?${query.toString()}`, {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch inventory logs');
    return res.json();
  },
  adjustStock: async (data: { productId: string; quantity: number; reason: string; employeeId: string }) => {
    const res = await fetch(`${API_URL}/products/${data.productId}/adjust-stock`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ quantity: data.quantity, reason: data.reason, employeeId: data.employeeId }),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.message || 'Failed to adjust stock');
    return result;
  },

  // ── REORDER SUGGESTIONS ─────────────────────────────────────────────────────
  getReorderSuggestions: async (params?: { supplierId?: string; windowDays?: number; bufferDays?: number }) => {
    const query = new URLSearchParams();
    if (params?.supplierId) query.set('supplierId', params.supplierId);
    if (params?.windowDays) query.set('windowDays', String(params.windowDays));
    if (params?.bufferDays) query.set('bufferDays', String(params.bufferDays));
    const res = await fetch(`${API_URL}/reorder/suggestions?${query.toString()}`, {
      headers: authHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to fetch reorder suggestions');
    return data;
  },
};