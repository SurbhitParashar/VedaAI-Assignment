# Security Policy & Best Practices

## Overview

This document outlines security best practices for the VedaAI Assessment Creator project. Please follow these guidelines when contributing and deploying this application.

## Environment Variables & Secrets

### Local Development

All sensitive configuration should be managed through environment variables:

- **Never commit `.env` or `.env.local` files** — they are listed in `.gitignore`
- **Create local `.env` files from `.env.example`** templates:
  ```bash
  cp apps/api/.env.example apps/api/.env
  cp apps/web/.env.example apps/web/.env.local
  ```
- **Keep API keys private** — never share GEMINI_API_KEY or database credentials

### Production Deployment

1. **Set environment variables securely** using your hosting platform's secrets management:
   - AWS Secrets Manager, Azure Key Vault, Google Cloud Secret Manager, etc.
   - Never hardcode secrets in configuration files or repository

2. **Rotate credentials regularly**:
   - Update GEMINI_API_KEY periodically
   - Rotate MongoDB and Redis credentials
   - Use service-specific key rotation policies

3. **Use strong, unique credentials**:
   - Generate secure random passwords for database access
   - Use API keys with appropriate scoping/permissions

## API Security

### Authentication & Authorization

- **API Routes**: Currently in development without authentication. For production:
  - Implement JWT or OAuth 2.0 for API authentication
  - Validate user permissions before returning/modifying assignments
  - Implement rate limiting

### CORS Configuration

- **Current Setup**: WEB_ORIGIN is configurable via environment variable
  - Default: `http://localhost:3000` for development
  - Update to your production domain in `.env`
- **Never use wildcard (`*`)** in CORS on production

### Input Validation

- All endpoints validate input using Zod schemas
- Request payloads are validated before processing
- File uploads should include size limits and type checking

## Dependencies & Vulnerabilities

### Checking for Vulnerabilities

Regularly audit dependencies:

```bash
# Check for known vulnerabilities
npm audit

# Fix vulnerabilities automatically
npm audit fix

# Show detailed vulnerability report
npm audit --audit-level=moderate
```

### Updating Dependencies

Keep packages up to date:

```bash
# Check for outdated packages
npm outdated

# Update to latest compatible versions
npm update
```

### Critical Packages

Monitor these security-critical packages:
- `express` — web framework
- `mongoose` — database ODM
- `dotenv` — environment variable management
- `@google/generative-ai` — external API integration

## Database Security

### MongoDB

- **Connection String**: Stored in `MONGODB_URI` environment variable
- **Authentication**: Use username/password with strong credentials
- **Network Access**: Restrict access to specific IPs (production)
- **Backups**: Implement regular automated backups
- **Encryption**: Enable TLS/SSL for connections in production

### Redis

- **Connection String**: Stored in `REDIS_URL` environment variable
- **Authentication**: Use `requirepass` in production
- **Persistence**: Configured with `--appendonly yes` in docker-compose
- **Network Security**: Bind to localhost in development; restrict in production

## Data Protection

### Personal Data

- Implement data minimization — collect only what's necessary
- Ensure compliance with GDPR, CCPA, or applicable privacy laws
- Provide data deletion mechanisms for user requests

### PDF Generation

- Sensitive data in PDFs should be handled securely
- Consider encrypting PDFs if they contain sensitive exam content
- Implement access controls for PDF downloads

## Logging & Monitoring

### What to Log

- ✅ API request errors and validation failures
- ✅ Database connection issues
- ✅ Job generation status and errors
- ❌ API keys or sensitive parameters
- ❌ User passwords or authentication tokens

### Best Practices

- **Sanitize logs** — remove sensitive data before logging
- **Centralize logs** — use a dedicated logging service in production
- **Set retention policies** — delete old logs after a specified period
- **Monitor suspicious activity** — set up alerts for unusual patterns

## Deployment Security

### Docker & Containers

- Use minimal base images (`alpine` variants when possible)
- Scan images for vulnerabilities:
  ```bash
  docker scan image-name
  ```
- Run containers with minimal privileges
- Don't commit container credentials

### Build Artifacts

- **Never commit** `dist/`, `build/`, `.next/` directories
- These are already in `.gitignore`
- Rebuild in deployment environment for reproducibility

### HTTPS/TLS

- **Always use HTTPS** in production
- Use strong cipher suites
- Implement HSTS headers
- Keep certificates updated

## Code Security

### Input Sanitization

- All form inputs are validated with Zod
- Sanitize HTML/CSS in rendered content
- Prevent XSS by using React's built-in escaping

### SQL Injection & NoSQL Injection

- Use Mongoose ORM which prevents injection attacks
- Never concatenate user input into queries
- Use parameterized queries/methods provided by the ORM

### Rate Limiting

- Implement rate limiting for API endpoints (production)
- Protect against brute force attacks
- Consider using middleware like `express-rate-limit`

## Third-Party Integrations

### Gemini API

- **API Key Security**:
  - Store only in environment variables
  - Rotate keys if compromised
  - Monitor API usage for suspicious activity

- **Data Handling**:
  - Review Gemini's privacy policy
  - Ensure compliance with data protection regulations
  - Don't send PII to external APIs

## Access Control

### Repository Access

- Use branch protection rules
- Require code reviews before merging
- Restrict deployment permissions
- Audit who has repository access

### Principle of Least Privilege

- Grant only necessary permissions to service accounts
- Use separate credentials for different environments
- Rotate credentials for departed team members

## Incident Response

### If Credentials Are Compromised

1. **Immediately revoke** the compromised credential
2. **Generate new credentials** with strong entropy
3. **Audit logs** for suspicious activity
4. **Notify relevant parties** (team, users if applicable)
5. **Update all systems** using the old credential
6. **Document the incident** for review

## Security Checklist for Deployment

- [ ] All `.env` files are configured with production secrets
- [ ] `.env.example` files contain no real secrets
- [ ] `.gitignore` includes all sensitive files
- [ ] No secrets are committed to git history
- [ ] npm audit shows no critical vulnerabilities
- [ ] Database credentials are strong and unique
- [ ] API credentials (Gemini) are secured
- [ ] CORS is configured for your domain only
- [ ] HTTPS/TLS is enabled
- [ ] Logging is configured to exclude sensitive data
- [ ] Backups are automated and tested
- [ ] Monitoring and alerting are in place
- [ ] Team members have gone through security training

## Reporting Security Issues

If you discover a security vulnerability:

1. **Do NOT open a public GitHub issue**
2. **Email security details** to the project maintainers
3. **Include detailed reproduction steps**
4. **Allow time for a fix** before public disclosure (90 days is standard)

## Additional Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/nodejs-security/)
- [Express Security Practices](https://expressjs.com/en/advanced/best-practice-security.html)
- [MongoDB Security Checklist](https://docs.mongodb.com/manual/security/)
- [NIST Cybersecurity Framework](https://www.nist.gov/cyberframework/)

---

**Last Updated:** 2026-05-26  
**Version:** 1.0
