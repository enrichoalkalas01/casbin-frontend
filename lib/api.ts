// ============================================================
// API CLIENT - Axios instance dengan JWT interceptor
// ============================================================

import axios from 'axios'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

export const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor: inject JWT token dari localStorage
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('casbin_token')
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`
    }
  }
  return config
})

// Response interceptor: handle 401 (token expired/invalid)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('casbin_token')
        localStorage.removeItem('casbin_user')
        // Redirect ke login jika bukan di halaman auth
        const currentPath = window.location.pathname
        if (!currentPath.startsWith('/login') && !currentPath.startsWith('/register')) {
          window.location.href = '/login'
        }
      }
    }
    return Promise.reject(error)
  }
)

// ---- Auth API ----
export const authApi = {
  login: (username: string, password: string) =>
    api.post('/api/auth/login', { username, password }),

  register: (username: string, password: string, email?: string, userType?: string) =>
    api.post('/api/auth/register', { username, password, email, userType }),

  me: () => api.get('/api/auth/me'),
}

// ---- Users API ----
export const usersApi = {
  getAll: () => api.get('/api/users'),
  getById: (id: string) => api.get(`/api/users/${id}`),
  create: (data: object) => api.post('/api/users', data),
  update: (id: string, data: object) => api.put(`/api/users/${id}`, data),
  updatePassword: (id: string, newPassword: string) => api.put(`/api/users/${id}/password`, { newPassword }),
  updateRoles: (id: string, roles: string[]) => api.put(`/api/users/${id}/roles`, { roles }),
  delete: (id: string) => api.delete(`/api/users/${id}`),
}

// ---- RBAC Policies API ----
export const policiesApi = {
  getAll: () => api.get('/api/policies'),
  getForRole: (role: string) => api.get(`/api/policies/role/${role}`),
  add: (role: string, resource: string, action: string) =>
    api.post('/api/policies', { role, resource, action }),
  addBatch: (policies: object[]) =>
    api.post('/api/policies/batch', { policies }),
  remove: (role: string, resource: string, action: string) =>
    api.delete('/api/policies', { data: { role, resource, action } }),
  removeBatch: (policies: object[]) =>
    api.delete('/api/policies/batch', { data: { policies } }),
  removeAllForRole: (role: string) => api.delete(`/api/policies/role/${role}`),
  reload: () => api.post('/api/policies/reload'),
}

// ---- Roles API ----
export const rolesApi = {
  getAll: () => api.get('/api/roles'),
  getAssignments: () => api.get('/api/roles/assignments'),
  getForUser: (username: string) => api.get(`/api/roles/user/${username}`),
  getMembersOfRole: (role: string) => api.get(`/api/roles/members/${role}`),
  getPermissionsForUser: (username: string) => api.get(`/api/roles/permissions/${username}`),
  assign: (username: string, role: string) => api.post('/api/roles/assign', { username, role }),
  remove: (username: string, role: string) => api.delete('/api/roles/assign', { data: { username, role } }),
  addHierarchy: (parentRole: string, childRole: string) => api.post('/api/roles/hierarchy', { parentRole, childRole }),
  removeHierarchy: (parentRole: string, childRole: string) => api.delete('/api/roles/hierarchy', { data: { parentRole, childRole } }),
  check: (username: string, resource: string, action: string, userAttributes?: object) =>
    api.post('/api/roles/check', { username, resource, action, userAttributes }),
  deleteRole: (role: string) => api.delete(`/api/roles/${role}`),
}

// ---- ABAC API ----
export const abacApi = {
  getAll: () => api.get('/api/abac/policies'),
  add: (data: object) => api.post('/api/abac/policies', data),
  update: (id: string, data: object) => api.put(`/api/abac/policies/${id}`, data),
  delete: (id: string) => api.delete(`/api/abac/policies/${id}`),
  check: (userAttributes: object, resource: string, action: string) =>
    api.post('/api/abac/check', { userAttributes, resource, action }),
}

// ---- Menus API ----
export const menusApi = {
  getAll: () => api.get('/api/menus/all'),
  getAccessible: () => api.get('/api/menus/accessible'),
  create: (data: object) => api.post('/api/menus', data),
  update: (id: string, data: object) => api.put(`/api/menus/${id}`, data),
  updateRoles: (id: string, allowedRoles: string[], allowedUserTypes: string[]) =>
    api.put(`/api/menus/${id}/roles`, { allowedRoles, allowedUserTypes }),
  delete: (id: string) => api.delete(`/api/menus/${id}`),
}

// ---- Config API ----
export const configApi = {
  getAll: () => api.get('/api/config'),
  getMode: () => api.get('/api/config/mode'),
  setMode: (mode: 'rbac' | 'abac' | 'hybrid') => api.put('/api/config/mode', { mode }),
  set: (key: string, value: unknown) => api.put(`/api/config/${key}`, { value }),
}

// ---- Organizations API ----
export const orgApi = {
  list:      ()                             => api.get('/api/organizations'),
  listAll:   ()                             => api.get('/api/organizations/all'),
  get:       (id: string)                   => api.get(`/api/organizations/${id}`),
  create:    (data: object)                 => api.post('/api/organizations', data),
  update:    (id: string, data: object)     => api.put(`/api/organizations/${id}`, data),
  delete:    (id: string)                   => api.delete(`/api/organizations/${id}`),
  toggleStatus: (id: string)               => api.put(`/api/organizations/${id}/status`, {}),
  join:      (id: string)                   => api.post(`/api/organizations/${id}/join`, {}),
  leave:     (id: string)                   => api.post(`/api/organizations/${id}/leave`, {}),
  // Members
  getMembers:    (id: string)               => api.get(`/api/organizations/${id}/members`),
  addMember:     (id: string, data: object) => api.post(`/api/organizations/${id}/members`, data),
  updateMember:  (id: string, userId: string, role: string) =>
    api.put(`/api/organizations/${id}/members/${userId}`, { role }),
  removeMember:  (id: string, userId: string) =>
    api.delete(`/api/organizations/${id}/members/${userId}`),
  // Posts
  getPosts:    (id: string)                 => api.get(`/api/organizations/${id}/posts`),
  createPost:  (id: string, data: object)   => api.post(`/api/organizations/${id}/posts`, data),
  updatePost:  (id: string, postId: string, data: object) =>
    api.put(`/api/organizations/${id}/posts/${postId}`, data),
  deletePost:  (id: string, postId: string) =>
    api.delete(`/api/organizations/${id}/posts/${postId}`),
}

// ---- Posts API (demo) ----
export const postsApi = {
  getAll: () => api.get('/api/posts'),
  getById: (id: number) => api.get(`/api/posts/${id}`),
  create: (title: string, content: string) => api.post('/api/posts', { title, content }),
  update: (id: number, data: object) => api.put(`/api/posts/${id}`, data),
  delete: (id: number) => api.delete(`/api/posts/${id}`),
}
