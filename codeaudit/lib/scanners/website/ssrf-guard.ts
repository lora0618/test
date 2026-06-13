import dns from 'dns'
import { promisify } from 'util'
import net from 'net'

const lookup = promisify(dns.lookup)

// Private/reserved IP ranges to block (SSRF protection)
const BLOCKED_CIDRS = [
  // Loopback
  { start: ipToLong('127.0.0.0'), end: ipToLong('127.255.255.255') },
  // Private Class A
  { start: ipToLong('10.0.0.0'), end: ipToLong('10.255.255.255') },
  // Private Class B
  { start: ipToLong('172.16.0.0'), end: ipToLong('172.31.255.255') },
  // Private Class C
  { start: ipToLong('192.168.0.0'), end: ipToLong('192.168.255.255') },
  // Link-local (cloud metadata, e.g. AWS 169.254.169.254)
  { start: ipToLong('169.254.0.0'), end: ipToLong('169.254.255.255') },
  // Carrier-grade NAT
  { start: ipToLong('100.64.0.0'), end: ipToLong('100.127.255.255') },
  // Documentation/test
  { start: ipToLong('192.0.2.0'), end: ipToLong('192.0.2.255') },
  { start: ipToLong('198.51.100.0'), end: ipToLong('198.51.100.255') },
  { start: ipToLong('203.0.113.0'), end: ipToLong('203.0.113.255') },
  // Multicast
  { start: ipToLong('224.0.0.0'), end: ipToLong('239.255.255.255') },
  // Broadcast
  { start: ipToLong('255.255.255.255'), end: ipToLong('255.255.255.255') },
]

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'metadata.google.internal',
  'instance-data',
])

export interface SsrfCheckResult {
  safe: boolean
  reason?: string
  resolvedIp?: string
}

export async function checkSsrfSafety(urlStr: string): Promise<SsrfCheckResult> {
  let parsed: URL

  try {
    parsed = new URL(urlStr)
  } catch {
    return { safe: false, reason: 'Invalid URL format' }
  }

  // Only allow HTTP/HTTPS
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    return { safe: false, reason: `Protocol '${parsed.protocol}' is not allowed. Only HTTP and HTTPS are permitted.` }
  }

  const hostname = parsed.hostname.toLowerCase()

  // Block known bad hostnames
  if (BLOCKED_HOSTNAMES.has(hostname)) {
    return { safe: false, reason: `Hostname '${hostname}' is not allowed.` }
  }

  // Block IPv6 loopback
  if (hostname === '::1' || hostname === '[::1]') {
    return { safe: false, reason: 'IPv6 loopback address is not allowed.' }
  }

  // If it's already an IP address, check it directly
  if (net.isIP(hostname)) {
    const blocked = isBlockedIp(hostname)
    if (blocked) {
      return { safe: false, reason: `IP address ${hostname} is in a reserved/private range and cannot be scanned.` }
    }
    return { safe: true, resolvedIp: hostname }
  }

  // Resolve hostname and check all returned IPs
  try {
    const result = await lookup(hostname, { all: true }) as Array<{ address: string; family: number }>
    
    for (const addr of result) {
      const ip = addr.address

      // Check IPv6 loopback
      if (ip === '::1' || ip === '0:0:0:0:0:0:0:1') {
        return { safe: false, reason: `Hostname '${hostname}' resolves to IPv6 loopback address.` }
      }

      // Skip IPv6 non-loopback for now (safe to allow)
      if (addr.family === 6) continue

      if (isBlockedIp(ip)) {
        return {
          safe: false,
          reason: `Hostname '${hostname}' resolves to a private/reserved IP address (${ip}). Only public websites can be scanned.`,
          resolvedIp: ip,
        }
      }
    }

    const firstIp = result.find(r => r.family === 4)?.address || result[0]?.address
    return { safe: true, resolvedIp: firstIp }
  } catch {
    return { safe: false, reason: `Could not resolve hostname '${hostname}'. Please check the URL.` }
  }
}

function isBlockedIp(ip: string): boolean {
  if (!net.isIPv4(ip)) return false
  const long = ipToLong(ip)
  return BLOCKED_CIDRS.some(cidr => long >= cidr.start && long <= cidr.end)
}

function ipToLong(ip: string): number {
  const parts = ip.split('.').map(Number)
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0
}
