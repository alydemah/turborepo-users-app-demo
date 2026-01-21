# Monorepo (Turborepo) Application with Angular 21 and NestJS

A fullstack monorepo application built with Angular 21 and NestJS.

## Prerequisites

- Node.js >= 22
- Yarn 4.11.0

## Installation

```bash
yarn install
```

## Environment Setup

Before running the API, you need to create a `.env` file:

```bash
# Copy the example environment file
cp apps/api/.env.example apps/api/.env

# Edit the .env file with your settings (optional for development)
```

The default values work for local development. For production, make sure to:
- Set `NODE_ENV=production`

## Running the Applications

```bash
yarn dev
```

This runs both apps simultaneously:
- API: `http://localhost:3000`
- Frontend: `http://localhost:4200`

## Available Routes

### API Endpoints

- `GET /users` - Returns list of users
- `GET /users/:id` - Returns a single user by ID
- `POST /users` - Creates a new user

### Frontend Routes

- `/users` - User list page
- `/smiley` - CSS-only smiley component

## Project Structure

```bash
apps/
  api/          # NestJS backend
  web/          # Angular frontend
packages/
  shared/       # Shared types and validation schemas
  typescript-config/
  eslint-config/
```

## Testing

```bash
# API tests
cd apps/api
yarn test

# Frontend tests
cd apps/web
yarn test
```
