export interface RawFinding {
  engine: 'opengrep' | 'gitleaks' | 'trufflehog' | 'osv' | 'nuclei'
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info'
  category: 'auth' | 'secrets' | 'dependency' | 'injection' | 'headers' | 'exposure' | 'tls' | 'misconfiguration' | 'other'
  location: string
  title: string
  rawData?: unknown
}
