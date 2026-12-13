const domains = (import.meta.env.VITE_INSTITUTIONAL_EMAIL_DOMAINS ?? 'cbtis122.edu.mx')
  .split(',').map(domain => domain.trim().toLowerCase().replace(/^@/, '')).filter(Boolean);

export function isInstitutionalEmail(value) {
  const email = String(value || '').trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+$/.test(email) && domains.includes(email.split('@')[1]);
}

export const institutionalEmailHint = domains.length
  ? 'Usa tu correo institucional de ' + domains.map(domain => '@' + domain).join(' o ') + '.'
  : 'El acceso institucional está pendiente de configuración.';
export const emailExample = domains.length ? 'nombre@' + domains[0] : 'Correo institucional';
export const institutionalDomain = domains[0];
