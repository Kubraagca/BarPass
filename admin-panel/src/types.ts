export type UserRole = 'SUPER_ADMIN' | 'COMPANY_ADMIN' | 'EMPLOYEE';
export type UserStatus = 'PENDING' | 'ACTIVE' | 'REJECTED' | 'DISABLED';
export type AuditAction =
  | 'CREATE'
  | 'VIEW'
  | 'COPY'
  | 'AUTOFILL'
  | 'UPDATE'
  | 'DELETE'
  | 'GRANT_PERMISSION'
  | 'REVOKE_PERMISSION'
  | 'RESET_VAULT';

export type AdminUser = {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  mustChangePassword: boolean;
  companyId: string | null;
  departmentId: string | null;
  companyName: string | null;
  departmentName: string | null;
  createdAt: string;
  updatedAt: string;
  approvedAt: string | null;
  lastLoginAt: string | null;
};

export type CompanySecret = {
  id: string;
  companyId: string;
  title: string;
  username: string;
  password: string;
  url: string | null;
  domain: string | null;
  notes: string | null;
  useInExtension: boolean;
  version: number;
  keyVersion: number;
  createdAt?: string;
  updatedAt?: string;
};

export type PrivateVaultMetadata = {
  hasVault: boolean;
  vault: {
    id?: string;
    userId?: string;
    salt?: string | null;
    kdfAlgorithm?: string | null;
    kdfParams?: Record<string, unknown> | null;
    version?: number;
    createdAt?: string;
    updatedAt?: string;
  } | null;
};

export type PrivateSecretRecord = {
  id: string;
  userId: string;
  title: string;
  domain: string | null;
  url: string | null;
  encryptedUsername: string;
  encryptedPassword: string;
  encryptedNotes: string | null;
  useInExtension: boolean;
  version: number;
  createdAt?: string;
  updatedAt?: string;
};

export type AccessLog = {
  id: string;
  action: AuditAction;
  platform: string;
  secretType: string;
  ipAddress: string | null;
  userAgent: string | null;
  metadata: unknown;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    email: string;
  };
  secret: {
    id: string;
    title: string;
  } | null;
};

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type AuthUser = {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  mustChangePassword: boolean;
  companyId: string | null;
  departmentId: string | null;
};

export type LookupDepartment = {
  id: string;
  name: string;
  slug: string;
};

export type LookupCompany = {
  id: string;
  name: string;
  slug: string;
  departments: LookupDepartment[];
};

export type CompanyApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type CompanyApplication = {
  id: string;
  companyName: string;
  companyDomain: string | null;
  applicantFullName: string;
  applicantEmail: string;
  applicantPhone: string | null;
  notes: string | null;
  status: CompanyApplicationStatus;
  reviewedByUserId: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  createdCompanyId: string | null;
  createdAdminUserId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CompanySummary = {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  createdAt: string;
  _count: {
    users: number;
    secrets: number;
  };
  pendingUsers?: number;
};

export type SecretUserPermission = {
  userId: string;
  canView: boolean;
  grantedAt: string;
  revokedAt: string | null;
  user: {
    id: string;
    fullName: string;
    email: string;
    role: string;
    status: string;
    companyId?: string | null;
    departmentId?: string | null;
  };
};

export type SecretDepartmentPermission = {
  departmentId: string;
  canView: boolean;
  grantedAt: string;
  revokedAt: string | null;
  department: {
    id: string;
    name: string;
    companyId: string;
  };
};
