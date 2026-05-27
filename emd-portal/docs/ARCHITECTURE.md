# Architecture Decision Records

## ADR 001: Technology Stack

### Decision
Use React + Node.js + MySQL stack with TypeScript

### Rationale
- **React**: Modern, component-based UI framework with strong ecosystem
- **Node.js + Express**: JavaScript full-stack development, extensive packages
- **MySQL**: Relational database, proven reliability for structured data
- **TypeScript**: Type safety, reduces bugs, improves code quality

### Consequences
- Faster development with JS/TS across full stack
- Larger bundle sizes (mitigated by code splitting)
- Strong community support and abundant resources

---

## ADR 002: Authentication Strategy

### Decision
Use Azure AD (Microsoft Entra ID) with JWT tokens for API

### Rationale
- Enterprise-grade security
- User requirement for Azure AD
- Seamless integration with Microsoft ecosystem
- No need to manage passwords

### Consequences
- Dependency on Azure AD availability
- Only works for Microsoft account users
- Additional configuration complexity

---

## ADR 003: Background Job Processing

### Decision
Use node-cron for scheduled jobs instead of separate job queue

### Rationale
- Simplified deployment (no separate service needed)
- Sufficient for current use case
- Easy to monitor within same process
- Lower operational overhead

### Consequences
- Job execution happens in main process
- No clustering/load balancing support
- If process dies, jobs are paused
- Consider Bull/Redis for future scaling

---

## ADR 004: Email Service

### Decision
Use Nodemailer with pluggable service support

### Rationale
- Flexible (supports Gmail, SendGrid, AWS SES, etc.)
- Simple API
- Good error handling
- User can choose their email service

### Consequences
- Email delivery depends on external service
- No built-in retry mechanism (can be added)
- Rate limiting depends on service provider

---

## ADR 005: Database Design

### Decision
Normalized schema with 6 tables and foreign keys

### Rationale
- Data integrity maintained by database
- Efficient queries with proper indexes
- Scales well for product management use case
- Easy audit trail with timestamps

### Consequences
- Slightly more complex joins
- Need for transaction management (for future updates)
- Regular backups required

---

## ADR 006: Frontend State Management

### Decision
Use React Context API with localStorage for persistence

### Rationale
- Suitable for current app size
- No additional dependencies
- Simple to understand and maintain
- Good for authentication state

### Consequences
- Limited for very large apps (consider Redux/Zustand for scaling)
- No time-travel debugging
- localStorage has security/size limitations

---

## Future Decisions Needed

1. **Scaling**: Consider Redis for session management
2. **Database**: Implement read replicas for horizontal scaling
3. **Monitoring**: Integrate APM solution (DataDog, New Relic)
4. **CI/CD**: GitHub Actions or similar for automated deployment
5. **Testing**: E2E testing framework (Cypress, Playwright)
6. **Logging**: Centralized logging (ELK stack, Splunk)
