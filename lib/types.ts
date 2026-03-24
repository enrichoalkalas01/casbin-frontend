// ============================================================
// TYPE DEFINITIONS
// ============================================================

export interface User {
  _id: string
  username: string
  email: string | null
  userType: 'guest' | 'user' | 'editor' | 'admin' | 'superadmin'
  isActive: boolean
  attributes: {
    department?: string | null
    level?: number
    location?: string | null
    [key: string]: unknown
  }
  directRoles: string[]
  allRoles: string[]
  createdAt: string
  updatedAt: string
}

export interface AuthState {
  user: User | null
  token: string | null
  isLoading: boolean
  isAuthenticated: boolean
}

export interface LoginResponse {
  success: boolean
  message: string
  data: {
    token: string
    user: User
  }
}

export interface Policy {
  role: string
  resource: string
  action: string
}

export interface RoleAssignment {
  entity: string
  role: string
}

export interface AbacPolicy {
  _id: string
  attribute: string
  operator: 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'not_in' | 'contains'
  value: string | number | string[]
  resource: string
  action: string
  effect: 'allow' | 'deny'
  description: string
  priority: number
  createdAt: string
}

export interface MenuItem {
  _id: string
  key: string
  title: string
  url: string
  icon: string
  section: 'main' | 'admin' | 'secondary' | 'documents'
  order: number
  allowedRoles: string[]
  allowedUserTypes: string[]
  isActive: boolean
  description: string
}

export interface SystemConfig {
  casbin_mode: 'rbac' | 'abac' | 'hybrid'
  app_name?: string
  [key: string]: unknown
}

export type CasbinMode = 'rbac' | 'abac' | 'hybrid'

// ---- Organization ----

export interface Organization {
  _id: string
  name: string
  slug: string
  description: string
  avatar: string
  owner: { _id: string; username: string; email: string } | string
  settings: {
    isPublic: boolean
    allowMemberPost: boolean
    requireApproval: boolean
  }
  isActive: boolean
  memberCount: number
  myRole: 'owner' | 'admin' | 'moderator' | 'member' | null
  isMember: boolean
  createdAt: string
  updatedAt: string
}

export type OrgRole = 'owner' | 'admin' | 'moderator' | 'member'

export interface OrgMember {
  _id: string
  organization: string
  user: {
    _id: string
    username: string
    email: string
    userType: string
    attributes: Record<string, unknown>
  }
  role: OrgRole
  invitedBy: { _id: string; username: string } | null
  createdAt: string
}

export interface OrgPost {
  _id: string
  organization: string
  author: {
    _id: string
    username: string
    email: string
    userType: string
  }
  title: string
  content: string
  status: 'draft' | 'published' | 'archived'
  tags: string[]
  createdAt: string
  updatedAt: string
}
