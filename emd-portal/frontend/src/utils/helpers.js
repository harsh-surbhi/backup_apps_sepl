export const formatSeplReferenceNumber = (refNumber) => {
  if (!refNumber) return refNumber;
  const ref = String(refNumber).trim();

  // Handle legacy format: "SEPL - D26131001S" → "SEPL-26D131001S"
  const legacyPattern = /^SEPL\s*-\s*D(\d{2})(\d{3})(\d{3})([A-Z])$/i;
  const legacyMatch = ref.match(legacyPattern);
  if (legacyMatch) {
    return `SEPL-${legacyMatch[1]}D${legacyMatch[2]}${legacyMatch[3]}${legacyMatch[4].toUpperCase()}`;
  }

  // New format already correct: "SEPL-26D131001S"
  return ref;
};
