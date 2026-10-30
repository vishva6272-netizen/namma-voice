// Support VITE_API_URL environment variable or default to '/api/v1' for local Vite proxy
const envApiUrl = import.meta.env.VITE_API_URL ? String(import.meta.env.VITE_API_URL).trim().replace(/\/+$/, '') : '';
export const API_BASE = envApiUrl
  ? (envApiUrl.endsWith('/api/v1') ? envApiUrl : `${envApiUrl}/api/v1`)
  : '/api/v1';

export const getAssetUrl = (path?: string | null): string => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:') || path.startsWith('blob:')) {
    return path;
  }
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (envApiUrl) {
    const origin = envApiUrl.replace(/\/api\/v1$/, '');
    return `${origin}${cleanPath}`;
  }
  return cleanPath;
};

export const getAuthToken = (): string | null => {
  return localStorage.getItem('namma_voice_token');
};

export const setAuthToken = (token: string): void => {
  localStorage.setItem('namma_voice_token', token);
};

export const clearAuthToken = (): void => {
  localStorage.removeItem('namma_voice_token');
  localStorage.removeItem('namma_voice_user');
};

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${cleanEndpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorDetail = 'An unexpected error occurred.';
    try {
      const errJson = await response.json();
      errorDetail = errJson.detail || errJson.message || JSON.stringify(errJson);
    } catch {
      errorDetail = response.statusText || String(response.status);
    }
    throw new Error(errorDetail);
  }

  // Handle empty bodies (e.g. 204 or void response)
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return (await response.json()) as T;
  }
  return (await response.text()) as unknown as T;
}

// 1. Auth API
export const authApi = {
  login: (data: any) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  register: (data: any) => apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  getMe: () => apiRequest('/auth/me'),
  updateProfile: (data: any) => apiRequest('/auth/profile', { method: 'PATCH', body: JSON.stringify(data) }),
  changePassword: (data: any) => apiRequest('/auth/change-password', { method: 'POST', body: JSON.stringify(data) }),
  resetPassword: (data: any) => apiRequest('/auth/reset-password', { method: 'POST', body: JSON.stringify(data) }),
};

// 2. Categories API
export const categoriesApi = {
  list: () => apiRequest('/categories'),
};

// 3. Issues API
export const issuesApi = {
  list: (params?: {
    category_id?: number;
    status?: string;
    locality?: string;
    search?: string;
    damage_type?: string;
    severity?: string;
    verification_status?: string;
    unresolved_only?: boolean;
    resolved_only?: boolean;
    has_coordinates?: boolean;
    min_lat?: number;
    max_lat?: number;
    min_lng?: number;
    max_lng?: number;
    start_date?: string;
    end_date?: string;
  }) => {
    const q = new URLSearchParams();
    if (params?.category_id) q.set('category_id', String(params.category_id));
    if (params?.status) q.set('status', params.status);
    if (params?.locality) q.set('locality', params.locality);
    if (params?.search) q.set('search', params.search);
    if (params?.damage_type) q.set('damage_type', params.damage_type);
    if (params?.severity) q.set('severity', params.severity);
    if (params?.verification_status) q.set('verification_status', params.verification_status);
    if (params?.unresolved_only) q.set('unresolved_only', 'true');
    if (params?.resolved_only) q.set('resolved_only', 'true');
    if (params?.has_coordinates !== undefined) q.set('has_coordinates', String(params.has_coordinates));
    if (params?.min_lat !== undefined) q.set('min_lat', String(params.min_lat));
    if (params?.max_lat !== undefined) q.set('max_lat', String(params.max_lat));
    if (params?.min_lng !== undefined) q.set('min_lng', String(params.min_lng));
    if (params?.max_lng !== undefined) q.set('max_lng', String(params.max_lng));
    if (params?.start_date) q.set('start_date', params.start_date);
    if (params?.end_date) q.set('end_date', params.end_date);
    const qs = q.toString();
    return apiRequest(`/issues${qs ? `?${qs}` : ''}`);
  },
  getNearby: (params: {
    latitude: number;
    longitude: number;
    radius_km?: number;
    damage_type?: string;
    status?: string;
    unresolved_only?: boolean;
  }) => {
    const q = new URLSearchParams({
      latitude: String(params.latitude),
      longitude: String(params.longitude),
      radius_km: String(params.radius_km || 10),
    });
    if (params.damage_type) q.set('damage_type', params.damage_type);
    if (params.status) q.set('status', params.status);
    if (params.unresolved_only) q.set('unresolved_only', 'true');
    return apiRequest(`/issues/nearby?${q.toString()}`);
  },
  getHotspots: (params?: { locality?: string; damage_type?: string }) => {
    const q = new URLSearchParams();
    if (params?.locality) q.set('locality', params.locality);
    if (params?.damage_type) q.set('damage_type', params.damage_type);
    const qs = q.toString();
    return apiRequest(`/issues/hotspots${qs ? `?${qs}` : ''}`);
  },
  get: (id: number) => apiRequest(`/issues/${id}`),
  create: (data: any) => apiRequest('/issues', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: any) => apiRequest(`/issues/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  verify: (id: number, data: { verification_status: string; notes?: string }) =>
    apiRequest(`/issues/${id}/verify`, { method: 'POST', body: JSON.stringify(data) }),
  assign: (id: number, data: { assigned_department: string; assigned_team?: string; notes?: string }) =>
    apiRequest(`/issues/${id}/assign`, { method: 'POST', body: JSON.stringify(data) }),
  updateProgress: (id: number, data: { repair_progress: number; notes?: string }) =>
    apiRequest(`/issues/${id}/progress`, { method: 'POST', body: JSON.stringify(data) }),
  resolve: (id: number, data: { resolution_notes: string; after_image_url?: string }) =>
    apiRequest(`/issues/${id}/resolve`, { method: 'POST', body: JSON.stringify(data) }),
  updateStatus: (id: number, data: { new_status: string; comment?: string; duplicate_of_id?: number }) =>
    apiRequest(`/issues/${id}/status`, { method: 'POST', body: JSON.stringify(data) }),
  toggleFollow: (id: number) => apiRequest(`/issues/${id}/follow`, { method: 'POST' }),
  getComments: (id: number) => apiRequest(`/issues/${id}/comments`),
  addComment: (id: number, content: string) =>
    apiRequest(`/issues/${id}/comments`, { method: 'POST', body: JSON.stringify({ content }) }),
  flag: (id: number, reason: string) =>
    apiRequest(`/issues/${id}/flags`, { method: 'POST', body: JSON.stringify({ target_type: 'ISSUE', target_id: id, reason }) }),
  submitFeedback: (id: number, data: { rating: number; comments?: string }) =>
    apiRequest(`/issues/${id}/feedback`, { method: 'POST', body: JSON.stringify(data) }),
  getDuplicates: (id: number) => apiRequest(`/issues/${id}/duplicates`),
  getRecommendations: (id: number) => apiRequest(`/issues/${id}/recommendations`),
};

// 4. Organisations API
export const orgsApi = {
  list: (params?: { org_type?: string; verification_status?: string; area?: string; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.org_type) q.set('org_type', params.org_type);
    if (params?.verification_status) q.set('verification_status', params.verification_status);
    if (params?.area) q.set('area', params.area);
    if (params?.search) q.set('search', params.search);
    const qs = q.toString();
    return apiRequest(`/organisations${qs ? `?${qs}` : ''}`);
  },
  get: (id: number) => apiRequest(`/organisations/${id}`),
  create: (data: any) => apiRequest('/organisations', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: any) => apiRequest(`/organisations/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  requestVerification: (id: number, note: string) =>
    apiRequest(`/organisations/${id}/verify-request`, { method: 'POST', body: JSON.stringify({ documentation_note: note }) }),
};

// 5. Collaborations API
export const collabApi = {
  list: (params?: { issue_id?: number; org_id?: number; status?: string }) => {
    const q = new URLSearchParams();
    if (params?.issue_id) q.set('issue_id', String(params.issue_id));
    if (params?.org_id) q.set('org_id', String(params.org_id));
    if (params?.status) q.set('status', params.status);
    const qs = q.toString();
    return apiRequest(`/collaborations${qs ? `?${qs}` : ''}`);
  },
  get: (id: number) => apiRequest(`/collaborations/${id}`),
  create: (data: any) => apiRequest('/collaborations', { method: 'POST', body: JSON.stringify(data) }),
  invite: (data: { issue_id: number; recipient_org_id: number; message?: string }) =>
    apiRequest('/collaborations/invitations', { method: 'POST', body: JSON.stringify(data) }),
  listInvitations: () => apiRequest('/collaborations/invitations'),
  respondInvitation: (id: number, decision: 'ACCEPTED' | 'DECLINED', note?: string) =>
    apiRequest(`/collaborations/invitations/${id}/respond`, {
      method: 'POST',
      body: JSON.stringify({ status: decision, response_note: note }),
    }),
  createTask: (collabId: number, data: any) =>
    apiRequest(`/collaborations/${collabId}/tasks`, { method: 'POST', body: JSON.stringify(data) }),
  updateTask: (taskId: number, data: any) =>
    apiRequest(`/collaborations/tasks/${taskId}`, { method: 'PATCH', body: JSON.stringify(data) }),
  addContribution: (collabId: number, data: any) =>
    apiRequest(`/collaborations/${collabId}/contributions`, { method: 'POST', body: JSON.stringify(data) }),
  updateContribution: (contribId: number, data: any) =>
    apiRequest(`/collaborations/contributions/${contribId}`, { method: 'PATCH', body: JSON.stringify(data) }),
};

// 6. Volunteers API
export const volunteersApi = {
  listOpportunities: () => apiRequest('/volunteers/opportunities'),
  createOpportunity: (data: any) =>
    apiRequest('/volunteers/opportunities', { method: 'POST', body: JSON.stringify(data) }),
  applyOpportunity: (oppId: number, message?: string) =>
    apiRequest(`/volunteers/opportunities/${oppId}/apply`, { method: 'POST', body: JSON.stringify({ message }) }),
  getMyApplications: () => apiRequest('/volunteers/my-applications'),
  getOpportunityApplications: (oppId: number) =>
    apiRequest(`/volunteers/opportunities/${oppId}/applications`),
  decideApplication: (appId: number, status: 'ACCEPTED' | 'DECLINED') =>
    apiRequest(`/volunteers/applications/${appId}/decide`, { method: 'POST', body: JSON.stringify({ status }) }),
};

// 7. Notifications API
export const notificationsApi = {
  list: () => apiRequest('/notifications'),
  markRead: (id: number) => apiRequest(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllRead: () => apiRequest('/notifications/mark-all-read', { method: 'POST' }),
};

// 8. Dashboards API
export const dashboardsApi = {
  citizen: () => apiRequest('/dashboards/citizen'),
  partner: () => apiRequest('/dashboards/partner'),
  moderator: () => apiRequest('/dashboards/moderator'),
  admin: () => apiRequest('/dashboards/admin'),
  publicStats: () => apiRequest('/dashboards/public-stats'),
};

// 9. Admin API
export const adminApi = {
  listUsers: (role?: string) => apiRequest(`/admin/users${role ? `?role=${role}` : ''}`),
  updateUserRole: (userId: number, role: string) =>
    apiRequest(`/admin/users/${userId}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
  listVerifications: () => apiRequest('/admin/verifications'),
  decideVerification: (id: number, status: 'VERIFIED' | 'REJECTED', admin_feedback?: string) =>
    apiRequest(`/admin/verifications/${id}/decide`, {
      method: 'POST',
      body: JSON.stringify({ status, admin_feedback }),
    }),
  listFlags: () => apiRequest('/admin/flags'),
  reviewFlag: (id: number, decision: 'REVIEWED' | 'DISMISSED', action_taken?: string) =>
    apiRequest(`/admin/flags/${id}/review`, {
      method: 'POST',
      body: JSON.stringify({ decision, action_taken }),
    }),
  auditLogs: () => apiRequest('/admin/audit-logs'),
};

// 10. Uploads API
export const uploadsApi = {
  uploadImage: async (file: File): Promise<{ file_url: string; file_name: string; file_size: number }> => {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest('/uploads/image', {
      method: 'POST',
      body: formData,
    });
  },
};

// 11. Detection API (Computer Vision Road Damage Model)
export const detectionApi = {
  status: () => apiRequest('/detection/status'),
  categories: () => apiRequest('/detection/categories'),
  detect: async (file: File): Promise<any> => {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest('/detection/detect', {
      method: 'POST',
      body: formData,
    });
  },
};


