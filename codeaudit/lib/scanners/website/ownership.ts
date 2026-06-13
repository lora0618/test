export interface OwnershipCheckResult {
  attested: boolean
  method: 'checkbox'
}

/**
 * MVP ownership attestation.
 * The user must check a checkbox confirming they own the website.
 * This is recorded server-side and stored with the scan.
 *
 * v2: DNS TXT record or meta-tag verification for aggressive scans.
 */
export function validateAttestation(attested: boolean): OwnershipCheckResult {
  return {
    attested,
    method: 'checkbox',
  }
}
