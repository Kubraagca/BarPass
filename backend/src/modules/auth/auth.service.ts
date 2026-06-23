import { Prisma, UserRole } from '@prisma/client';

import { prisma } from '../../config/prisma';
import { ApiError } from '../../utils/ApiError';
import { ensureUserCanLogin } from '../../utils/authGuards';
import { splitFullName } from '../../utils/fullName';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../utils/jwt';
import { hashPassword, verifyPassword } from '../../utils/password';
import { hashToken } from '../../utils/tokenHash';
import type {
  ChangePasswordInput,
  CompanyApplicationInput,
  FirstLoginChangePasswordInput,
  LoginInput,
  LogoutInput,
  RefreshInput,
  RegisterInput
} from './auth.validation';

const authUserSelect = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  role: true,
  status: true,
  mustChangePassword: true,
  companyId: true,
  departmentId: true
} satisfies Prisma.UserSelect;

type AuthUser = Prisma.UserGetPayload<{ select: typeof authUserSelect }>;

function toPublicUser(user: AuthUser) {
  return {
    id: user.id,
    fullName: `${user.firstName} ${user.lastName}`.trim(),
    email: user.email,
    role: user.role,
    status: user.status,
    mustChangePassword: user.mustChangePassword,
    companyId: user.companyId,
    departmentId: user.departmentId
  };
}

function createAccessToken(user: AuthUser): string {
  return signAccessToken({
    sub: user.id,
    companyId: user.companyId,
    departmentId: user.departmentId,
    role: user.role,
    status: user.status
  });
}

async function revokeActiveRefreshTokens(userId: string): Promise<void> {
  await prisma.refreshToken.updateMany({
    where: {
      userId,
      revokedAt: null
    },
    data: {
      revokedAt: new Date()
    }
  });
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180);
}

async function ensureNoPendingCompanyApplication(applicantEmail: string) {
  const existing = await prisma.companyApplication.findFirst({
    where: {
      applicantEmail,
      status: 'PENDING'
    },
    select: { id: true }
  });

  if (existing) {
    throw new ApiError(
      409,
      'There is already a pending company application for this email address.',
      'COMPANY_APPLICATION_ALREADY_PENDING'
    );
  }
}

export async function register(input: RegisterInput) {
  const existingUser = await prisma.user.findUnique({
    where: {
      email: input.email
    },
    select: { id: true }
  });

  if (existingUser) {
    throw new ApiError(409, 'Email address is already in use.', 'EMAIL_ALREADY_IN_USE');
  }

  const company = await prisma.company.findFirst({
    where: {
      id: input.companyId,
      isActive: true
    },
    select: { id: true }
  });

  if (!company) {
    throw new ApiError(404, 'Company not found.', 'COMPANY_NOT_FOUND');
  }

  const department = await prisma.department.findFirst({
    where: {
      id: input.departmentId,
      companyId: input.companyId
    },
    select: { id: true }
  });

  if (!department) {
    throw new ApiError(404, 'Department not found for this company.', 'DEPARTMENT_NOT_FOUND');
  }

  const passwordHash = await hashPassword(input.password);
  const { firstName, lastName } = splitFullName(input.fullName);

  const user = await prisma.user.create({
    data: {
      firstName,
      lastName,
      email: input.email,
      passwordHash,
      companyId: input.companyId,
      departmentId: input.departmentId,
      role: UserRole.EMPLOYEE,
      status: 'PENDING',
      mustChangePassword: false
    },
    select: authUserSelect
  });

  return {
    message: 'Registration submitted. Waiting for admin approval.',
    user: {
      id: user.id,
      fullName: `${user.firstName} ${user.lastName}`.trim(),
      email: user.email,
      status: user.status
    }
  };
}

export async function createCompanyApplication(input: CompanyApplicationInput) {
  const existingUser = await prisma.user.findUnique({
    where: {
      email: input.applicantEmail
    },
    select: { id: true }
  });

  if (existingUser) {
    throw new ApiError(409, 'Email address is already in use.', 'EMAIL_ALREADY_IN_USE');
  }

  await ensureNoPendingCompanyApplication(input.applicantEmail);

  const passwordHash = await hashPassword(input.password);

  const application = await prisma.companyApplication.create({
    data: {
      companyName: input.companyName,
      companyDomain: input.companyDomain || null,
      applicantFullName: input.applicantFullName,
      applicantEmail: input.applicantEmail,
      applicantPhone: input.applicantPhone || null,
      passwordHash,
      notes: input.notes || null,
      status: 'PENDING'
    },
    select: {
      id: true,
      companyName: true,
      applicantEmail: true,
      status: true
    }
  });

  return {
    message: 'Company application submitted successfully. Waiting for platform approval.',
    application
  };
}

export async function getRegistrationOptions() {
  const companies = await prisma.company.findMany({
    where: {
      isActive: true
    },
    orderBy: {
      name: 'asc'
    },
    select: {
      id: true,
      name: true,
      slug: true,
      departments: {
        orderBy: {
          name: 'asc'
        },
        select: {
          id: true,
          name: true,
          slug: true
        }
      }
    }
  });

  return {
    companies
  };
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      ...authUserSelect,
      passwordHash: true
    }
  });

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const isPasswordValid = await verifyPassword(input.password, user.passwordHash);

  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  ensureUserCanLogin(user.status);

  const accessToken = createAccessToken(user);
  const refreshTokenPayload = signRefreshToken(user.id);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() }
    }),
    prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(refreshTokenPayload.token),
        expiresAt: refreshTokenPayload.expiresAt
      }
    })
  ]);

  return {
    accessToken,
    refreshToken: refreshTokenPayload.token,
    user: toPublicUser(user)
  };
}

export async function refresh(input: RefreshInput) {
  let payload;

  try {
    payload = verifyRefreshToken(input.refreshToken);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token.', 'INVALID_REFRESH_TOKEN');
  }

  const tokenHash = hashToken(input.refreshToken);

  const refreshToken = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: authUserSelect
      }
    }
  });

  if (!refreshToken || refreshToken.userId !== payload.sub) {
    throw new ApiError(401, 'Refresh token not recognized.', 'INVALID_REFRESH_TOKEN');
  }

  if (refreshToken.revokedAt) {
    throw new ApiError(401, 'Refresh token has been revoked.', 'REFRESH_TOKEN_REVOKED');
  }

  if (refreshToken.expiresAt.getTime() <= Date.now()) {
    throw new ApiError(401, 'Refresh token has expired.', 'REFRESH_TOKEN_EXPIRED');
  }

  ensureUserCanLogin(refreshToken.user.status);

  return {
    accessToken: createAccessToken(refreshToken.user)
  };
}

export async function logout(userId: string, input: LogoutInput) {
  const tokenHash = hashToken(input.refreshToken);

  const refreshToken = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      userId: true,
      revokedAt: true
    }
  });

  if (!refreshToken || refreshToken.userId !== userId) {
    throw new ApiError(404, 'Refresh token not found.', 'REFRESH_TOKEN_NOT_FOUND');
  }

  if (!refreshToken.revokedAt) {
    await prisma.refreshToken.update({
      where: { id: refreshToken.id },
      data: { revokedAt: new Date() }
    });
  }

  return {
    message: 'Logged out successfully.'
  };
}

export async function changePassword(userId: string, input: ChangePasswordInput) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      ...authUserSelect,
      passwordHash: true
    }
  });

  if (!user) {
    throw new ApiError(404, 'User not found.', 'USER_NOT_FOUND');
  }

  const isPasswordValid = await verifyPassword(input.currentPassword, user.passwordHash);

  if (!isPasswordValid) {
    throw new ApiError(401, 'Current password is incorrect.', 'INVALID_CURRENT_PASSWORD');
  }

  const passwordHash = await hashPassword(input.newPassword);

  await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash,
      mustChangePassword: false
    }
  });

  await revokeActiveRefreshTokens(userId);

  return {
    message: 'Password changed successfully.'
  };
}

export async function firstLoginChangePassword(
  userId: string,
  input: FirstLoginChangePasswordInput
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: authUserSelect
  });

  if (!user) {
    throw new ApiError(404, 'User not found.', 'USER_NOT_FOUND');
  }

  if (!user.mustChangePassword) {
    throw new ApiError(
      403,
      'This endpoint is only available for first-login password changes.',
      'FIRST_LOGIN_CHANGE_NOT_REQUIRED'
    );
  }

  const passwordHash = await hashPassword(input.newPassword);

  await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash,
      mustChangePassword: false
    }
  });

  await revokeActiveRefreshTokens(userId);

  return {
    message: 'Password changed successfully.'
  };
}
