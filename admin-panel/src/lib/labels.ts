export function formatUserRole(role: string) {
  switch (role) {
    case 'SUPER_ADMIN':
      return 'Süper Yönetici';
    case 'COMPANY_ADMIN':
      return 'Şirket Yöneticisi';
    case 'EMPLOYEE':
      return 'Çalışan';
    default:
      return role;
  }
}

export function formatUserStatus(status: string) {
  switch (status) {
    case 'ACTIVE':
      return 'Aktif';
    case 'PENDING':
      return 'Onay Bekliyor';
    case 'REJECTED':
      return 'Reddedildi';
    case 'DISABLED':
      return 'Devre Dışı';
    default:
      return status;
  }
}

export function formatCompanyApplicationStatus(status: string) {
  switch (status) {
    case 'PENDING':
      return 'Bekliyor';
    case 'APPROVED':
      return 'Onaylandı';
    case 'REJECTED':
      return 'Reddedildi';
    default:
      return status;
  }
}
