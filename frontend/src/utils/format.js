export const HOSPITAL_TYPE_LABELS = {
  GOVERNMENT: 'Government',
  PRIVATE: 'Private',
  TRUST_CHARITABLE: 'Charitable Trust',
  CLINIC: 'Clinic',
  DIAGNOSTIC_CENTER: 'Diagnostic Center',
};

export const VERIFICATION_LABELS = {
  SAMPLE_DEMO: 'Sample Demo',
  PENDING_REVIEW: 'Pending Review',
  VERIFIED: 'Verified',
  OSM_COMMUNITY_DATA: 'OpenStreetMap',
};

export const COST_ITEM_CATEGORY_LABELS = {
  CONSULTATION: 'Consultation',
  DIAGNOSTIC_TESTS: 'Diagnostic Tests',
  ROOM_CHARGES: 'Room Charges',
  PROCEDURE_CHARGES: 'Procedure Charges',
  MEDICINES: 'Medicines',
  ADDITIONAL_EXPENSES: 'Additional Expenses',
};

export const REMINDER_TYPE_LABELS = {
  HEALTH_CHECKUP: 'Health Checkup',
  PREVENTIVE_CARE: 'Preventive Care',
  MEDICATION_USER_ENTERED: 'Medication (User-Entered)',
  FOLLOW_UP: 'Follow-Up',
  CUSTOM: 'Custom',
};

export function formatINR(amount) {
  if (amount === null || amount === undefined || amount === '') return 'N/A';
  const num = Number(amount);
  if (Number.isNaN(num)) return 'N/A';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(dtStr) {
  if (!dtStr) return '—';
  const d = new Date(dtStr);
  if (Number.isNaN(d.getTime())) return dtStr;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
