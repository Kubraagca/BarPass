import { AuditAction, AuditPlatform, PrismaClient, SecretType, UserRole, UserStatus, VaultKdfAlgorithm } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

import {
  decryptCompanyKey,
  encryptCompanyKey,
  encryptWithKey,
  generateRandomKey
} from '../src/modules/encryption/encryption.service';

const prisma = new PrismaClient();
const demoPrivateVaultMasterPassword = 'VaultMaster123!';

function encryptPrivateVaultField(plainText: string, password: string) {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const cipherText = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return JSON.stringify({
    iv: iv.toString('base64'),
    salt: salt.toString('base64'),
    cipherText: cipherText.toString('base64'),
    mac: authTag.toString('base64')
  });
}

async function ensureCompanyKey(companyId: string) {
  const existingCompanyKey = await prisma.companyEncryptionKey.findUnique({
    where: { companyId },
    select: {
      encryptedKey: true,
      iv: true,
      authTag: true
    }
  });

  if (existingCompanyKey) {
    return decryptCompanyKey(
      JSON.stringify({
        iv: existingCompanyKey.iv,
        authTag: existingCompanyKey.authTag,
        cipherText: existingCompanyKey.encryptedKey
      })
    );
  }

  const companyKey = generateRandomKey();
  const wrappedCompanyKey = JSON.parse(encryptCompanyKey(companyKey)) as {
    iv: string;
    authTag: string;
    cipherText: string;
  };

  await prisma.companyEncryptionKey.create({
    data: {
      companyId,
      encryptedKey: wrappedCompanyKey.cipherText,
      iv: wrappedCompanyKey.iv,
      authTag: wrappedCompanyKey.authTag,
      algorithm: 'AES-256-GCM',
      keyVersion: 1,
      wrappedByMasterKeyVersion: 1
    }
  });

  return companyKey;
}

async function main() {
  const demoPasswordHash = await bcrypt.hash('Test12345!', 12);

  const acmeCompany = await prisma.company.upsert({
    where: { slug: 'acme-inc' },
    update: { name: 'Acme Inc', isActive: true },
    create: {
      name: 'Acme Inc',
      slug: 'acme-inc'
    }
  });

  const betaCompany = await prisma.company.upsert({
    where: { slug: 'beta-labs' },
    update: { name: 'Beta Labs', isActive: true },
    create: {
      name: 'Beta Labs',
      slug: 'beta-labs'
    }
  });

  const acmeCompanyKey = await ensureCompanyKey(acmeCompany.id);
  const betaCompanyKey = await ensureCompanyKey(betaCompany.id);

  const itDepartment = await prisma.department.upsert({
    where: {
      companyId_slug: {
        companyId: acmeCompany.id,
        slug: 'it'
      }
    },
    update: {
      name: 'IT'
    },
    create: {
      companyId: acmeCompany.id,
      name: 'IT',
      slug: 'it'
    }
  });

  const operationsDepartment = await prisma.department.upsert({
    where: {
      companyId_slug: {
        companyId: acmeCompany.id,
        slug: 'operations'
      }
    },
    update: {
      name: 'Operations'
    },
    create: {
      companyId: acmeCompany.id,
      name: 'Operations',
      slug: 'operations'
    }
  });

  const engineeringDepartment = await prisma.department.upsert({
    where: {
      companyId_slug: {
        companyId: betaCompany.id,
        slug: 'engineering'
      }
    },
    update: {
      name: 'Engineering'
    },
    create: {
      companyId: betaCompany.id,
      name: 'Engineering',
      slug: 'engineering'
    }
  });

  const superAdmin = await prisma.user.upsert({
    where: { id: 'seed-super-admin' },
    update: {
      firstName: 'System',
      lastName: 'Admin',
      email: 'superadmin@Vaultora.local',
      role: UserRole.SUPER_ADMIN,
      status: UserStatus.ACTIVE,
      passwordHash: demoPasswordHash,
      mustChangePassword: false
    },
    create: {
      id: 'seed-super-admin',
      firstName: 'System',
      lastName: 'Admin',
      email: 'superadmin@Vaultora.local',
      role: UserRole.SUPER_ADMIN,
      status: UserStatus.ACTIVE,
      passwordHash: demoPasswordHash,
      mustChangePassword: false
    }
  });

  const acmeAdmin = await prisma.user.upsert({
    where: { email: 'admin@acme.local' },
    update: {
      firstName: 'Aylin',
      lastName: 'Admin',
      companyId: acmeCompany.id,
      departmentId: itDepartment.id,
      role: UserRole.COMPANY_ADMIN,
      status: UserStatus.ACTIVE,
      passwordHash: demoPasswordHash,
      mustChangePassword: false,
      approvedAt: new Date(),
      approvedByUserId: superAdmin.id
    },
    create: {
      firstName: 'Aylin',
      lastName: 'Admin',
      email: 'admin@acme.local',
      departmentId: itDepartment.id,
      role: UserRole.COMPANY_ADMIN,
      status: UserStatus.ACTIVE,
      passwordHash: demoPasswordHash,
      mustChangePassword: false,
      approvedAt: new Date(),
      approvedByUserId: superAdmin.id,
      companyId: acmeCompany.id
    }
  });

  const acmeEmployee = await prisma.user.upsert({
    where: { email: 'employee@acme.local' },
    update: {
      firstName: 'Deniz',
      lastName: 'Employee',
      companyId: acmeCompany.id,
      departmentId: operationsDepartment.id,
      role: UserRole.EMPLOYEE,
      status: UserStatus.ACTIVE,
      passwordHash: demoPasswordHash,
      mustChangePassword: true,
      approvedAt: new Date(),
      approvedByUserId: acmeAdmin.id
    },
    create: {
      firstName: 'Deniz',
      lastName: 'Employee',
      email: 'employee@acme.local',
      departmentId: operationsDepartment.id,
      role: UserRole.EMPLOYEE,
      status: UserStatus.ACTIVE,
      passwordHash: demoPasswordHash,
      mustChangePassword: true,
      approvedAt: new Date(),
      approvedByUserId: acmeAdmin.id,
      companyId: acmeCompany.id
    }
  });

  await prisma.user.upsert({
    where: { email: 'pending@acme.local' },
    update: {
      firstName: 'Pelin',
      lastName: 'Pending',
      companyId: acmeCompany.id,
      departmentId: operationsDepartment.id,
      role: UserRole.EMPLOYEE,
      status: UserStatus.PENDING,
      passwordHash: demoPasswordHash,
      mustChangePassword: false,
      approvedAt: null,
      approvedByUserId: null
    },
    create: {
      firstName: 'Pelin',
      lastName: 'Pending',
      email: 'pending@acme.local',
      companyId: acmeCompany.id,
      departmentId: operationsDepartment.id,
      role: UserRole.EMPLOYEE,
      status: UserStatus.PENDING,
      passwordHash: demoPasswordHash,
      mustChangePassword: false
    }
  });

  await prisma.user.upsert({
    where: { email: 'disabled@acme.local' },
    update: {
      firstName: 'Derya',
      lastName: 'Disabled',
      companyId: acmeCompany.id,
      departmentId: operationsDepartment.id,
      role: UserRole.EMPLOYEE,
      status: UserStatus.DISABLED,
      passwordHash: demoPasswordHash,
      mustChangePassword: false,
      approvedAt: new Date(),
      approvedByUserId: acmeAdmin.id
    },
    create: {
      firstName: 'Derya',
      lastName: 'Disabled',
      email: 'disabled@acme.local',
      companyId: acmeCompany.id,
      departmentId: operationsDepartment.id,
      role: UserRole.EMPLOYEE,
      status: UserStatus.DISABLED,
      passwordHash: demoPasswordHash,
      mustChangePassword: false,
      approvedAt: new Date(),
      approvedByUserId: acmeAdmin.id
    }
  });

  await prisma.user.upsert({
    where: { email: 'rejected@acme.local' },
    update: {
      firstName: 'Rana',
      lastName: 'Rejected',
      companyId: acmeCompany.id,
      departmentId: operationsDepartment.id,
      role: UserRole.EMPLOYEE,
      status: UserStatus.REJECTED,
      passwordHash: demoPasswordHash,
      mustChangePassword: false,
      approvedAt: null,
      approvedByUserId: null
    },
    create: {
      firstName: 'Rana',
      lastName: 'Rejected',
      email: 'rejected@acme.local',
      companyId: acmeCompany.id,
      departmentId: operationsDepartment.id,
      role: UserRole.EMPLOYEE,
      status: UserStatus.REJECTED,
      passwordHash: demoPasswordHash,
      mustChangePassword: false
    }
  });

  const betaAdmin = await prisma.user.upsert({
    where: { email: 'admin@beta.local' },
    update: {
      firstName: 'Bora',
      lastName: 'Admin',
      companyId: betaCompany.id,
      departmentId: engineeringDepartment.id,
      role: UserRole.COMPANY_ADMIN,
      status: UserStatus.ACTIVE,
      passwordHash: demoPasswordHash,
      mustChangePassword: false,
      approvedAt: new Date(),
      approvedByUserId: superAdmin.id
    },
    create: {
      firstName: 'Bora',
      lastName: 'Admin',
      email: 'admin@beta.local',
      departmentId: engineeringDepartment.id,
      role: UserRole.COMPANY_ADMIN,
      status: UserStatus.ACTIVE,
      passwordHash: demoPasswordHash,
      mustChangePassword: false,
      approvedAt: new Date(),
      approvedByUserId: superAdmin.id,
      companyId: betaCompany.id
    }
  });

  const betaEmployee = await prisma.user.upsert({
    where: { email: 'employee@beta.local' },
    update: {
      firstName: 'Berke',
      lastName: 'Employee',
      companyId: betaCompany.id,
      departmentId: engineeringDepartment.id,
      role: UserRole.EMPLOYEE,
      status: UserStatus.ACTIVE,
      passwordHash: demoPasswordHash,
      mustChangePassword: false,
      approvedAt: new Date(),
      approvedByUserId: betaAdmin.id
    },
    create: {
      firstName: 'Berke',
      lastName: 'Employee',
      email: 'employee@beta.local',
      departmentId: engineeringDepartment.id,
      role: UserRole.EMPLOYEE,
      status: UserStatus.ACTIVE,
      passwordHash: demoPasswordHash,
      mustChangePassword: false,
      approvedAt: new Date(),
      approvedByUserId: betaAdmin.id,
      companyId: betaCompany.id
    }
  });

  const googleDrivePayload = JSON.parse(
    encryptWithKey(
      JSON.stringify({
        username: 'demo@drive.local',
        password: 'Drive123!',
        notes: 'Demo seeded company secret'
      }),
      acmeCompanyKey
    )
  ) as {
    iv: string;
    authTag: string;
    cipherText: string;
  };

  const natroPayload = JSON.parse(
    encryptWithKey(
      JSON.stringify({
        username: 'hosting-admin@natro.local',
        password: 'Natro123!',
        notes: 'Seeded for Chrome extension domain-family autofill.'
      }),
      acmeCompanyKey
    )
  ) as {
    iv: string;
    authTag: string;
    cipherText: string;
  };

  const internalOnlyPayload = JSON.parse(
    encryptWithKey(
      JSON.stringify({
        username: 'erp-user',
        password: 'Erp12345!',
        notes: 'Visible in mobile/admin, filtered out from extension.'
      }),
      acmeCompanyKey
    )
  ) as {
    iv: string;
    authTag: string;
    cipherText: string;
  };

  const betaSecretPayload = JSON.parse(
    encryptWithKey(
      JSON.stringify({
        username: 'beta.admin',
        password: 'BetaSecret123!',
        notes: 'Second company demo secret for tenant isolation tests.'
      }),
      betaCompanyKey
    )
  ) as {
    iv: string;
    authTag: string;
    cipherText: string;
  };

  const googleDriveSecret = await prisma.companySecret.upsert({
    where: { id: 'seed-company-secret' },
    update: {
      companyId: acmeCompany.id,
      createdByUserId: acmeAdmin.id,
      updatedByUserId: acmeAdmin.id,
      title: 'Google Drive',
      encryptedPayload: googleDrivePayload.cipherText,
      iv: googleDrivePayload.iv,
      authTag: googleDrivePayload.authTag,
      url: 'https://drive.google.com',
      domain: 'drive.google.com',
      useInExtension: true,
      version: 1,
      keyVersion: 1,
      deletedAt: null
    },
    create: {
      id: 'seed-company-secret',
      companyId: acmeCompany.id,
      createdByUserId: acmeAdmin.id,
      updatedByUserId: acmeAdmin.id,
      title: 'Google Drive',
      encryptedPayload: googleDrivePayload.cipherText,
      iv: googleDrivePayload.iv,
      authTag: googleDrivePayload.authTag,
      url: 'https://drive.google.com',
      domain: 'drive.google.com',
      useInExtension: true,
      version: 1,
      keyVersion: 1
    }
  });

  const natroSecret = await prisma.companySecret.upsert({
    where: { id: 'seed-natro-secret' },
    update: {
      companyId: acmeCompany.id,
      createdByUserId: acmeAdmin.id,
      updatedByUserId: acmeAdmin.id,
      title: 'Natro Panel',
      encryptedPayload: natroPayload.cipherText,
      iv: natroPayload.iv,
      authTag: natroPayload.authTag,
      url: 'https://panel.natro.com',
      domain: 'natro.com',
      useInExtension: true,
      version: 1,
      keyVersion: 1,
      deletedAt: null
    },
    create: {
      id: 'seed-natro-secret',
      companyId: acmeCompany.id,
      createdByUserId: acmeAdmin.id,
      updatedByUserId: acmeAdmin.id,
      title: 'Natro Panel',
      encryptedPayload: natroPayload.cipherText,
      iv: natroPayload.iv,
      authTag: natroPayload.authTag,
      url: 'https://panel.natro.com',
      domain: 'natro.com',
      useInExtension: true,
      version: 1,
      keyVersion: 1
    }
  });

  const internalOnlySecret = await prisma.companySecret.upsert({
    where: { id: 'seed-internal-only-secret' },
    update: {
      companyId: acmeCompany.id,
      createdByUserId: acmeAdmin.id,
      updatedByUserId: acmeAdmin.id,
      title: 'Internal ERP',
      encryptedPayload: internalOnlyPayload.cipherText,
      iv: internalOnlyPayload.iv,
      authTag: internalOnlyPayload.authTag,
      url: 'https://erp.acme.local',
      domain: 'erp.acme.local',
      useInExtension: false,
      version: 1,
      keyVersion: 1,
      deletedAt: null
    },
    create: {
      id: 'seed-internal-only-secret',
      companyId: acmeCompany.id,
      createdByUserId: acmeAdmin.id,
      updatedByUserId: acmeAdmin.id,
      title: 'Internal ERP',
      encryptedPayload: internalOnlyPayload.cipherText,
      iv: internalOnlyPayload.iv,
      authTag: internalOnlyPayload.authTag,
      url: 'https://erp.acme.local',
      domain: 'erp.acme.local',
      useInExtension: false,
      version: 1,
      keyVersion: 1
    }
  });

  const betaSecret = await prisma.companySecret.upsert({
    where: { id: 'seed-beta-secret' },
    update: {
      companyId: betaCompany.id,
      createdByUserId: betaAdmin.id,
      updatedByUserId: betaAdmin.id,
      title: 'Beta Hosting',
      encryptedPayload: betaSecretPayload.cipherText,
      iv: betaSecretPayload.iv,
      authTag: betaSecretPayload.authTag,
      url: 'https://portal.beta.example.com',
      domain: 'beta.example.com',
      useInExtension: true,
      version: 1,
      keyVersion: 1,
      deletedAt: null
    },
    create: {
      id: 'seed-beta-secret',
      companyId: betaCompany.id,
      createdByUserId: betaAdmin.id,
      updatedByUserId: betaAdmin.id,
      title: 'Beta Hosting',
      encryptedPayload: betaSecretPayload.cipherText,
      iv: betaSecretPayload.iv,
      authTag: betaSecretPayload.authTag,
      url: 'https://portal.beta.example.com',
      domain: 'beta.example.com',
      useInExtension: true,
      version: 1,
      keyVersion: 1
    }
  });

  await prisma.companySecretPermission.upsert({
    where: {
      companySecretId_userId: {
        companySecretId: googleDriveSecret.id,
        userId: acmeEmployee.id
      }
    },
    update: {
      grantedByUserId: acmeAdmin.id,
      updatedByUserId: acmeAdmin.id,
      isActive: true,
      revokedAt: null
    },
    create: {
      companySecretId: googleDriveSecret.id,
      userId: acmeEmployee.id,
      grantedByUserId: acmeAdmin.id,
      updatedByUserId: acmeAdmin.id,
      isActive: true
    }
  });

  await prisma.companySecretPermission.upsert({
    where: {
      companySecretId_userId: {
        companySecretId: natroSecret.id,
        userId: acmeEmployee.id
      }
    },
    update: {
      grantedByUserId: acmeAdmin.id,
      updatedByUserId: acmeAdmin.id,
      isActive: true,
      revokedAt: null
    },
    create: {
      companySecretId: natroSecret.id,
      userId: acmeEmployee.id,
      grantedByUserId: acmeAdmin.id,
      updatedByUserId: acmeAdmin.id,
      isActive: true
    }
  });

  await prisma.companySecretPermission.upsert({
    where: {
      companySecretId_userId: {
        companySecretId: internalOnlySecret.id,
        userId: acmeEmployee.id
      }
    },
    update: {
      grantedByUserId: acmeAdmin.id,
      updatedByUserId: acmeAdmin.id,
      isActive: true,
      revokedAt: null
    },
    create: {
      companySecretId: internalOnlySecret.id,
      userId: acmeEmployee.id,
      grantedByUserId: acmeAdmin.id,
      updatedByUserId: acmeAdmin.id,
      isActive: true
    }
  });

  await prisma.companySecretPermission.upsert({
    where: {
      companySecretId_userId: {
        companySecretId: betaSecret.id,
        userId: betaEmployee.id
      }
    },
    update: {
      grantedByUserId: betaAdmin.id,
      updatedByUserId: betaAdmin.id,
      isActive: true,
      revokedAt: null
    },
    create: {
      companySecretId: betaSecret.id,
      userId: betaEmployee.id,
      grantedByUserId: betaAdmin.id,
      updatedByUserId: betaAdmin.id,
      isActive: true
    }
  });

  await prisma.personalVault.upsert({
    where: {
      userId: acmeEmployee.id
    },
    update: {
      salt: 'demo-private-salt',
      kdfAlgorithm: VaultKdfAlgorithm.ARGON2ID,
      kdfParams: {
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1
      },
      version: 1
    },
    create: {
      userId: acmeEmployee.id,
      salt: 'demo-private-salt',
      kdfAlgorithm: VaultKdfAlgorithm.ARGON2ID,
      kdfParams: {
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1
      },
      version: 1
    }
  });

  const privateSecret = await prisma.privateSecret.upsert({
    where: { id: 'seed-private-secret' },
    update: {
      userId: acmeEmployee.id,
      title: 'Instagram',
      domain: 'instagram.com',
      url: 'https://instagram.com',
      encryptedUsername: encryptPrivateVaultField('demo.instagram', demoPrivateVaultMasterPassword),
      encryptedPassword: encryptPrivateVaultField('Insta123!', demoPrivateVaultMasterPassword),
      encryptedNotes: encryptPrivateVaultField('Seeded private vault demo note', demoPrivateVaultMasterPassword),
      useInExtension: true,
      version: 1,
      deletedAt: null
    },
    create: {
      id: 'seed-private-secret',
      userId: acmeEmployee.id,
      title: 'Instagram',
      domain: 'instagram.com',
      url: 'https://instagram.com',
      encryptedUsername: encryptPrivateVaultField('demo.instagram', demoPrivateVaultMasterPassword),
      encryptedPassword: encryptPrivateVaultField('Insta123!', demoPrivateVaultMasterPassword),
      encryptedNotes: encryptPrivateVaultField('Seeded private vault demo note', demoPrivateVaultMasterPassword),
      useInExtension: true,
      version: 1
    }
  });

  await prisma.secretAccessLog.upsert({
    where: { id: 'seed-company-log' },
    update: {
      companyId: acmeCompany.id,
      userId: acmeEmployee.id,
      companySecretId: googleDriveSecret.id,
      privateSecretId: null,
      secretType: SecretType.COMPANY,
      action: AuditAction.VIEW,
      platform: AuditPlatform.MOBILE,
      ipAddress: '127.0.0.1',
      userAgent: 'PostmanRuntime/7.43.0',
      metadata: { seed: true, note: 'Seeded company secret view log' }
    },
    create: {
      id: 'seed-company-log',
      companyId: acmeCompany.id,
      userId: acmeEmployee.id,
      companySecretId: googleDriveSecret.id,
      secretType: SecretType.COMPANY,
      action: AuditAction.VIEW,
      platform: AuditPlatform.MOBILE,
      ipAddress: '127.0.0.1',
      userAgent: 'PostmanRuntime/7.43.0',
      metadata: { seed: true, note: 'Seeded company secret view log' }
    }
  });

  await prisma.secretAccessLog.upsert({
    where: { id: 'seed-private-log' },
    update: {
      companyId: acmeCompany.id,
      userId: acmeEmployee.id,
      companySecretId: null,
      privateSecretId: privateSecret.id,
      secretType: SecretType.PRIVATE,
      action: AuditAction.AUTOFILL,
      platform: AuditPlatform.CHROME_EXTENSION,
      ipAddress: '127.0.0.1',
      userAgent: 'Chrome Extension Seed',
      metadata: { seed: true, note: 'Seeded private vault autofill log' }
    },
    create: {
      id: 'seed-private-log',
      companyId: acmeCompany.id,
      userId: acmeEmployee.id,
      privateSecretId: privateSecret.id,
      secretType: SecretType.PRIVATE,
      action: AuditAction.AUTOFILL,
      platform: AuditPlatform.CHROME_EXTENSION,
      ipAddress: '127.0.0.1',
      userAgent: 'Chrome Extension Seed',
      metadata: { seed: true, note: 'Seeded private vault autofill log' }
    }
  });

  console.log('Seed completed successfully.');
  console.log('Demo companies: acme-inc, beta-labs');
  console.log('Super admin: superadmin@Vaultora.local');
  console.log('Acme admin: admin@acme.local');
  console.log('Acme employee: employee@acme.local');
  console.log('Beta admin: admin@beta.local');
  console.log('Beta employee: employee@beta.local');
  console.log('Pending user: pending@acme.local');
  console.log('Disabled user: disabled@acme.local');
  console.log('Rejected user: rejected@acme.local');
  console.log('Seeded login password for demo users: Test12345!');
  console.log(`Seeded private vault master password for employee demo: ${demoPrivateVaultMasterPassword}`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
