# Contributing Guide

## Code Standards

### TypeScript
- Use strict mode
- Avoid `any` type
- Use meaningful variable names
- Add JSDoc comments for public APIs

### React Components
- Use functional components with hooks
- Keep components focused and small
- Extract reusable logic to custom hooks
- Use TypeScript interfaces for props

### Express Middleware
- Always pass to `next()` after processing
- Handle errors appropriately
- Log important actions
- Use async/await for cleaner code

## Git Workflow

1. Create feature branch from `main`:
   ```bash
   git checkout -b feature/feature-name
   ```

2. Commit with clear messages:
   ```bash
   git commit -m "feat: add product deletion feature"
   ```

3. Push and create Pull Request

4. Request code review before merging

## Testing Requirements

- Write unit tests for utility functions
- Test critical paths
- Mock external services
- Aim for 80%+ coverage

## Code Review Checklist

- [ ] Code follows style guidelines
- [ ] No console.log left in code
- [ ] Error handling is proper
- [ ] No security vulnerabilities
- [ ] Tests are included and passing
- [ ] Documentation is updated

## Commit Message Format

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation
- `style`: Code style changes
- `refactor`: Code refactoring
- `test`: Test additions
- `chore`: Maintenance tasks

### Example
```
feat(products): add bulk import functionality

- Implement CSV parsing
- Add validation for bulk data
- Show import progress

Closes #123
```

## Pull Request Process

1. Update README if needed
2. Update API docs if routes changed
3. Run tests locally
4. Request 2 approvals minimum
5. Squash commits before merging

## Reporting Issues

Include:
- Clear description
- Steps to reproduce
- Expected vs actual behavior
- Screenshots if applicable
- Environment info (OS, Node version, etc.)

## Performance Guidelines

- Keep bundle size < 500KB (gzipped)
- Database queries < 100ms
- API responses < 200ms
- Page load time < 2s

---

Thank you for contributing to Easy Reminder!
