# Security Policy

## Supported Versions

| Version | Supported |
|---------|-----------|
| 0.8.x   | ✅ |
| < 0.8.0 | ❌ |

## Reporting a Vulnerability

We take the security of better-logger seriously.

### How to Report

- **Email**: security@better-logger.dev (if available)
- **GitHub**: [Report a vulnerability](https://github.com/0xmilord/better-logger/security/advisories/new)

### What to Include

1. Description of the vulnerability
2. Steps to reproduce
3. Potential impact
4. Suggested fix (if any)

### Response Timeline

- **Acknowledgment**: Within 48 hours
- **Initial assessment**: Within 7 days
- **Fix or mitigation**: Within 30 days for critical issues

### Security Considerations

better-logger is designed to be:
- **Zero dependencies** — Reduces attack surface
- **Client-side safe** — Works in browsers without risk
- **No network by default** — Only sends data if you configure transports

### Known Limitations

- Log data may contain sensitive information — use `better.log.redact()` for PII
- File transport writes to local filesystem — ensure proper permissions
- HTTP transport sends data to external endpoints — validate URLs
