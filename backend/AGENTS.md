# Backend Instructions

## Architecture
Follow the layered architecture:

- routes
- controllers
- services
- repositories
- dto
- middleware

## Database
- Use Prisma ORM.
- Keep database access inside repositories.
- Do not put database queries in controllers.

## Validation
- Validate incoming request data.
- Use consistent API response structures.