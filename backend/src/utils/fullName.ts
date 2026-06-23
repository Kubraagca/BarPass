export function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const normalized = fullName.trim().replace(/\s+/g, ' ');
  const [firstName, ...rest] = normalized.split(' ');

  return {
    firstName,
    lastName: rest.join(' ') || '-'
  };
}
