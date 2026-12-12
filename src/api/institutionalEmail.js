const ALLOWED_DOMAINS = ['cbtis122.edu.mx', 'dgeti.sems.gob.mx'];

export function isInstitutionalEmail(value) {
  const email = String(value || '').trim().toLowerCase();
  const at = email.lastIndexOf('@');
  return at > 0 && ALLOWED_DOMAINS.includes(email.slice(at + 1));
}

export const institutionalEmailHint = 'Usa tu correo institucional (@cbtis122.edu.mx o @dgeti.sems.gob.mx).';
