// The choices shown in the "Add trail" form and on the site. Keep in step with .pages.yml.
export const LEVELS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'slightly-moderate', label: 'Slightly Moderate' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'slightly-hard', label: 'Slightly Hard' },
  { value: 'hard', label: 'Hard' },
  { value: 'extreme', label: 'Extreme' },
];

export const REGIONS = [
  { value: 'selangor', label: 'Selangor' },
  { value: 'kuala-lumpur', label: 'Kuala Lumpur' },
  { value: 'negeri-sembilan', label: 'Negeri Sembilan' },
  { value: 'pahang', label: 'Pahang' },
  { value: 'perak', label: 'Perak' },
  { value: 'penang', label: 'Penang' },
  { value: 'johor', label: 'Johor' },
  { value: 'sabah', label: 'Sabah' },
  { value: 'sarawak', label: 'Sarawak' },
  { value: 'other-malaysia', label: 'Other Malaysia' },
  { value: 'overseas', label: 'Overseas' },
];

export const levelLabel = (v) => LEVELS.find((l) => l.value === v)?.label ?? 'Not rated';
export const regionLabel = (v) => REGIONS.find((r) => r.value === v)?.label ?? 'Other';
