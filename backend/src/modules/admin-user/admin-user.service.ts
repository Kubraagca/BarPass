import { Prisma, UserRole, UserStatus } from '@prisma/client';

import { prisma } from '../../config/prisma';
import { ApiError } from '../../utils/ApiError';
import { ensureCompanyScope, ensureManagedCompany } from '../../utils/companyScope';
import { splitFullName } from '../../utils/fullName';
import { notifyUserApproved } from '../notifications/notification.service';
import { hashPassword } from '../../utils/password';
import { adminUserSelect, sanitizeUser } from '../../utils/userResponse';
import { createCompanySecretKey } from '../encryption/encryption.service';
import type {
  CreateAdminUserInput,
  ListCompanyApplicationsQuery,
  ListUsersQuery,
  RejectCompanyApplicationInput,
  UpdateAdminUserInput
} from './admin-user.validation';

type AdminActor = NonNullable<Express.Request['auth']>;

function ensureSuperAdmin(actor: AdminActor) {
  if (actor.role !== UserRole.SUPER_ADMIN) {
    throw new ApiError(403, 'Only super admins can manage company applications.', 'FORBIDDEN');
  }
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180);
}

async function generateUniqueCompanySlug(companyName: string) {
  const base = slugify(companyName) || 'company';
  let slug = base;
  let counter = 2;

  while (true) {
    const exists = await prisma.company.findUnique({
      where: { slug },
      select: { id: true }
    });

    if (!exists) {
      return slug;
    }

    slug = `${base}-${counter}`;
    counter += 1;
  }
}

async function getUserOrThrow(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: adminUserSelect
  });

  if (!user) {
    throw new ApiError(404, 'User not found.', 'USER_NOT_FOUND');
  }

  return user;
}

async function ensureDepartmentBelongsToCompany(departmentId: string | null, companyId: string) {
  if (!departmentId) {
    return;
  }

  const department = await prisma.department.findFirst({
    where: {
      id: departmentId,
      companyId
    },
    select: { id: true }
  });

  if (!department) {
    throw new ApiError(404, 'Department not found for this company.', 'DEPARTMENT_NOT_FOUND');
  }
}

function buildUserWhere(actor: AdminActor, query?: ListUsersQuery): Prisma.UserWhereInput {
  const where: Prisma.UserWhereInput = {};

  if (actor.role === UserRole.COMPANY_ADMIN) {
    where.companyId = actor.companyId ?? undefined;
  } else if (query?.companyId) {
    where.companyId = query.companyId;
  }

  if (query?.status) {
    where.status = query.status;
  }

  if (query?.role) {
    where.role = query.role;
  }

  if (query?.search) {
    where.OR = [
      { firstName: { contains: query.search } },
      { lastName: { contains: query.search } },
      { email: { contains: query.search } }
    ];
  }

  return where;
}

export async function getPendingUsers(actor: AdminActor) {
  const where = buildUserWhere(actor, { page: 1, limit: 10, status: UserStatus.PENDING });

  const users = await prisma.user.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    select: adminUserSelect
  });

  return {
    users: users.map(sanitizeUser)
  };
}

export async function listCompanyApplications(actor: AdminActor, query: ListCompanyApplicationsQuery) {
  ensureSuperAdmin(actor);
  const skip = (query.page - 1) * query.limit;

  const where: Prisma.CompanyApplicationWhereInput = {
    status: query.status
  };

  const [applications, total] = await prisma.$transaction([
    prisma.companyApplication.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: query.limit
    }),
    prisma.companyApplication.count({ where })
  ]);

  return {
    applications,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit))
    }
  };
}

export async function approveCompanyApplication(actor: AdminActor, applicationId: string) {
  ensureSuperAdmin(actor);

  const application = await prisma.companyApplication.findUnique({
    where: { id: applicationId }
  });

  if (!application) {
    throw new ApiError(404, 'Company application not found.', 'COMPANY_APPLICATION_NOT_FOUND');
  }

  if (application.status !== 'PENDING') {
    throw new ApiError(400, 'Only pending company applications can be approved.', 'APPLICATION_NOT_PENDING');
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: application.applicantEmail },
    select: { id: true }
  });

  if (existingUser) {
    throw new ApiError(409, 'Applicant email is already in use.', 'EMAIL_ALREADY_IN_USE');
  }

  const companySlug = await generateUniqueCompanySlug(application.companyName);
  const { firstName, lastName } = splitFullName(application.applicantFullName);

  const result = await prisma.$transaction(async (tx) => {
    const company = await tx.company.create({
      data: {
        name: application.companyName,
        slug: companySlug,
        isActive: true
      }
    });

    const department = await tx.department.create({
      data: {
        companyId: company.id,
        name: 'Genel',
        slug: 'genel'
      }
    });

    const user = await tx.user.create({
      data: {
        firstName,
        lastName,
        email: application.applicantEmail,
        passwordHash: application.passwordHash,
        companyId: company.id,
        departmentId: department.id,
        role: UserRole.COMPANY_ADMIN,
        status: UserStatus.ACTIVE,
        mustChangePassword: false,
        approvedAt: new Date(),
        approvedByUserId: actor.userId
      },
      select: { id: true }
    });

    const updatedApplication = await tx.companyApplication.update({
      where: { id: applicationId },
      data: {
        status: 'APPROVED',
        reviewedAt: new Date(),
        reviewedByUserId: actor.userId,
        createdCompanyId: company.id,
        createdAdminUserId: user.id,
        rejectionReason: null
      }
    });

    return { company, user, updatedApplication };
  });

  await createCompanySecretKey(result.company.id);

  return {
    message: 'Company application approved successfully.',
    companyId: result.company.id,
    adminUserId: result.user.id
  };
}

export async function rejectCompanyApplication(
  actor: AdminActor,
  applicationId: string,
  input: RejectCompanyApplicationInput
) {
  ensureSuperAdmin(actor);

  const application = await prisma.companyApplication.findUnique({
    where: { id: applicationId },
    select: { id: true, status: true }
  });

  if (!application) {
    throw new ApiError(404, 'Company application not found.', 'COMPANY_APPLICATION_NOT_FOUND');
  }

  if (application.status !== 'PENDING') {
    throw new ApiError(400, 'Only pending company applications can be rejected.', 'APPLICATION_NOT_PENDING');
  }

  await prisma.companyApplication.update({
    where: { id: applicationId },
    data: {
      status: 'REJECTED',
      reviewedAt: new Date(),
      reviewedByUserId: actor.userId,
      rejectionReason: input.reason
    }
  });

  return {
    message: 'Company application rejected successfully.'
  };
}

export async function approveUser(actor: AdminActor, userId: string) {
  const user = await getUserOrThrow(userId);
  ensureCompanyScope(actor, user);

  if (user.status !== UserStatus.PENDING) {
    throw new ApiError(400, 'Only pending users can be approved.', 'USER_NOT_PENDING');
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      status: UserStatus.ACTIVE,
      approvedAt: new Date(),
      approvedByUserId: actor.userId
    },
    select: {
      id: true,
      companyId: true
    }
  });

  const notificationResult = await notifyUserApproved(updatedUser.id, updatedUser.companyId);

  return {
    message: 'User approved successfully.',
    notification: notificationResult
  };
}

export async function rejectUser(actor: AdminActor, userId: string) {
  const user = await getUserOrThrow(userId);
  ensureCompanyScope(actor, user);

  if (user.status !== UserStatus.PENDING) {
    throw new ApiError(400, 'Only pending users can be rejected.', 'USER_NOT_PENDING');
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      status: UserStatus.REJECTED,
      approvedAt: null,
      approvedByUserId: actor.userId
    }
  });

  return {
    message: 'User rejected successfully.'
  };
}

export async function createAdminUser(actor: AdminActor, input: CreateAdminUserInput) {
  ensureManagedCompany(actor, input.companyId);

  if (actor.role === UserRole.COMPANY_ADMIN && input.role !== UserRole.EMPLOYEE) {
    throw new ApiError(403, 'Company admins can only create employees.', 'ROLE_FORBIDDEN');
  }

  await ensureDepartmentBelongsToCompany(input.departmentId, input.companyId);

  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true }
  });

  if (existingUser) {
    throw new ApiError(409, 'Email address is already in use.', 'EMAIL_ALREADY_IN_USE');
  }

  const { firstName, lastName } = splitFullName(input.fullName);
  const passwordHash = await hashPassword(input.password);

  const user = await prisma.user.create({
    data: {
      firstName,
      lastName,
      email: input.email,
      passwordHash,
      companyId: input.companyId,
      departmentId: input.departmentId,
      role: input.role,
      status: UserStatus.ACTIVE,
      mustChangePassword: true,
      approvedAt: new Date(),
      approvedByUserId: actor.userId
    },
    select: adminUserSelect
  });

  return {
    message: 'User created successfully.',
    user: sanitizeUser(user)
  };
}

export async function listUsers(actor: AdminActor, query: ListUsersQuery) {
  const where = buildUserWhere(actor, query);
  const skip = (query.page - 1) * query.limit;

  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: query.limit,
      select: adminUserSelect
    }),
    prisma.user.count({ where })
  ]);

  return {
    users: users.map(sanitizeUser),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit))
    }
  };
}

export async function getUserDetail(actor: AdminActor, userId: string) {
  const user = await getUserOrThrow(userId);
  ensureCompanyScope(actor, user);

  return {
    user: sanitizeUser(user)
  };
}

export async function updateUser(actor: AdminActor, userId: string, input: UpdateAdminUserInput) {
  const existingUser = await getUserOrThrow(userId);
  ensureCompanyScope(actor, existingUser);

  if (actor.role === UserRole.COMPANY_ADMIN && input.role === UserRole.COMPANY_ADMIN) {
    throw new ApiError(403, 'Company admins cannot assign company admin role.', 'ROLE_FORBIDDEN');
  }

  if (actor.role === UserRole.COMPANY_ADMIN && input.status === UserStatus.PENDING) {
    throw new ApiError(403, 'Company admins cannot move a user back to pending.', 'STATUS_FORBIDDEN');
  }

  await ensureDepartmentBelongsToCompany(input.departmentId ?? existingUser.departmentId, existingUser.companyId ?? '');

  const data: Prisma.UserUncheckedUpdateInput = {};

  if (input.fullName) {
    const { firstName, lastName } = splitFullName(input.fullName);
    data.firstName = firstName;
    data.lastName = lastName;
  }

  if (Object.prototype.hasOwnProperty.call(input, 'departmentId')) {
    data.departmentId = input.departmentId;
  }

  if (input.role) {
    data.role = input.role;
  }

  if (input.status) {
    data.status = input.status;
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data,
    select: adminUserSelect
  });

  return {
    message: 'User updated successfully.',
    user: sanitizeUser(user)
  };
}

export async function disableUser(actor: AdminActor, userId: string) {
  const existingUser = await getUserOrThrow(userId);
  ensureCompanyScope(actor, existingUser);

  const user = await prisma.user.update({
    where: { id: userId },
    data: { status: UserStatus.DISABLED },
    select: adminUserSelect
  });

  return {
    message: 'User disabled successfully.',
    user: sanitizeUser(user)
  };
}
