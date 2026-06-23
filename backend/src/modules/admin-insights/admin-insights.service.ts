import { Prisma, UserRole, UserStatus } from '@prisma/client';

import { prisma } from '../../config/prisma';
import { ApiError } from '../../utils/ApiError';
import type { AccessLogsQuery, DashboardStatsQuery } from './admin-insights.validation';

type Actor = NonNullable<Express.Request['auth']>;

function resolveScopedCompanyId(actor: Actor, requestedCompanyId?: string) {
  if (actor.role === UserRole.COMPANY_ADMIN) {
    return actor.companyId ?? undefined;
  }

  return requestedCompanyId;
}

export async function getDashboardStats(actor: Actor, query: DashboardStatsQuery = {}) {
  const scopedCompanyId = resolveScopedCompanyId(actor, query.companyId);
  const userWhere: Prisma.UserWhereInput = scopedCompanyId ? { companyId: scopedCompanyId } : {};
  const companySecretWhere: Prisma.CompanySecretWhereInput = {
    deletedAt: null,
    companyId: scopedCompanyId
  };
  const logWhere: Prisma.SecretAccessLogWhereInput = {
    companyId: scopedCompanyId
  };

  const [totalUsers, pendingUsers, totalCompanySecrets, recentLogs] = await prisma.$transaction([
    prisma.user.count({ where: userWhere }),
    prisma.user.count({
      where: {
        ...userWhere,
        status: UserStatus.PENDING
      }
    }),
    prisma.companySecret.count({ where: companySecretWhere }),
    prisma.secretAccessLog.findMany({
      where: logWhere,
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        action: true,
        platform: true,
        secretType: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        companySecret: {
          select: {
            id: true,
            title: true
          }
        }
      }
    })
  ]);

  return {
    companyId: scopedCompanyId ?? null,
    totalUsers,
    pendingUsers,
    totalCompanySecrets,
    recentLogs: recentLogs.map((log) => ({
      id: log.id,
      action: log.action,
      platform: log.platform,
      secretType: log.secretType,
      createdAt: log.createdAt,
      user: {
        id: log.user.id,
        fullName: `${log.user.firstName} ${log.user.lastName}`.trim(),
        email: log.user.email
      },
      secret: log.companySecret
        ? {
            id: log.companySecret.id,
            title: log.companySecret.title
          }
        : null
    }))
  };
}

export async function getAccessLogs(actor: Actor, query: AccessLogsQuery) {
  const where: Prisma.SecretAccessLogWhereInput = {};
  const scopedCompanyId = resolveScopedCompanyId(actor, query.companyId);
  where.companyId = scopedCompanyId;

  if (query.action) {
    where.action = query.action;
  }

  if (query.platform) {
    where.platform = query.platform;
  }

  if (query.secretType) {
    where.secretType = query.secretType;
  }

  if (query.search) {
    where.OR = [
      { user: { email: { contains: query.search } } },
      { user: { firstName: { contains: query.search } } },
      { user: { lastName: { contains: query.search } } },
      { companySecret: { title: { contains: query.search } } }
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [logs, total] = await prisma.$transaction([
    prisma.secretAccessLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: query.limit,
      select: {
        id: true,
        action: true,
        platform: true,
        secretType: true,
        ipAddress: true,
        userAgent: true,
        metadata: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        companySecret: {
          select: {
            id: true,
            title: true
          }
        }
      }
    }),
    prisma.secretAccessLog.count({ where })
  ]);

  return {
    logs: logs.map((log) => ({
      id: log.id,
      action: log.action,
      platform: log.platform,
      secretType: log.secretType,
      ipAddress: log.ipAddress,
      userAgent: log.userAgent,
      metadata: log.metadata,
      createdAt: log.createdAt,
      user: {
        id: log.user.id,
        fullName: `${log.user.firstName} ${log.user.lastName}`.trim(),
        email: log.user.email
      },
      secret: log.companySecret
        ? {
            id: log.companySecret.id,
            title: log.companySecret.title
          }
        : null
    })),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit))
    }
  };
}

export async function getCompaniesSummary(actor: Actor) {
  if (actor.role !== UserRole.SUPER_ADMIN) {
    if (!actor.companyId) {
      throw new ApiError(403, 'Company scope is missing.', 'COMPANY_SCOPE_FORBIDDEN');
    }

    const company = await prisma.company.findUnique({
      where: { id: actor.companyId },
      select: {
        id: true,
        name: true,
        slug: true,
        isActive: true,
        createdAt: true,
        _count: {
          select: {
            users: true,
            secrets: true
          }
        }
      }
    });

    return { companies: company ? [company] : [] };
  }

  const companies = await prisma.company.findMany({
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      slug: true,
      isActive: true,
      createdAt: true,
      _count: {
        select: {
          users: true,
          secrets: true
        }
      }
    }
  });

  const pendingUsersByCompany = await prisma.user.groupBy({
    by: ['companyId'],
    where: {
      companyId: { not: null },
      status: UserStatus.PENDING
    },
    _count: {
      _all: true
    }
  });

  const pendingMap = new Map(
    pendingUsersByCompany
      .filter((item) => item.companyId)
      .map((item) => [item.companyId as string, item._count._all])
  );

  return {
    companies: companies.map((company) => ({
      ...company,
      pendingUsers: pendingMap.get(company.id) ?? 0
    }))
  };
}
