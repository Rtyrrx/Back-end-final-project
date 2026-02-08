# Product Reviews and Orders API

**Student:** Bek Madias
**Group:** SE-2430
**Course:** WEB Technologies 2 (Back End)
**Instructor:** Samat Tankeyev

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Technology Stack](#technology-stack)
3. [Architecture](#architecture)
4. [Project Structure](#project-structure)
5. [Data Models](#data-models)
6. [API Reference](#api-reference)
7. [Authentication and Authorization](#authentication-and-authorization)
8. [Middleware](#middleware)
9. [Installation and Setup](#installation-and-setup)
10. [Environment Variables](#environment-variables)
11. [Database Seeding](#database-seeding)
12. [Deployment](#deployment)

---

## Project Overview

A full-stack e-commerce platform built with Node.js and Express.js, backed by MongoDB. The application provides a RESTful API for managing products, user reviews, and orders, with a vanilla JavaScript frontend served from the same Express server. It implements JWT-based authentication, role-based access control (RBAC), and follows the MVC architectural pattern.

The system supports two user roles (user and admin) and enforces granular access control across all endpoints. Products can be browsed publicly, while creating reviews and placing orders requires authentication. Administrative operations such as product management, order status updates, and user management are restricted to admin accounts.

---

## Technology Stack

| Layer          | Technology                         |
| -------------- | ---------------------------------- |
| Runtime        | Node.js                            |
| Framework      | Express.js 4.18                    |
| Database       | MongoDB (Mongoose 8.x ODM)         |
| Authentication | JSON Web Tokens (jsonwebtoken)     |
| Password Hash  | bcryptjs                           |
| Validation     | express-validator                  |
| CORS           | cors                               |
| Environment    | dotenv                             |
| Frontend       | Vanilla JavaScript, HTML, CSS/SCSS |
| Dev Tools      | nodemon, sass                      |

---

## Architecture

The application follows the **Model-View-Controller (MVC)** pattern:

```
Client Request
    |
    v
server.js (Entry Point)
    |
    v
Middleware Layer (CORS, Auth, Rate Limiter, Security Headers, Logger)
    |
    v
Routes (authRoutes, productRoutes, reviewRoutes, orderRoutes)
    |
    v
Controllers (Business Logic)
    |
    v
Models (Mongoose Schemas -- User, Product, Review, Order)
    |
    v
MongoDB Atlas (Database)
```

Key architectural decisions:

- Centralized error handling through a custom `ApiError` class and global error handler middleware.
- Async handler wrapper to eliminate repetitive try-catch blocks in controllers.
- Barrel exports via `index.js` files in controllers, routes, middleware, and models directories.
- Static file serving from the `public/` directory, enabling a monolithic deployment where frontend and backend are served from a single Express instance.

---

## Project Structure

```
Final Project/
|-- server.js                     # Application entry point
|-- package.json                  # Dependencies and scripts
|-- .env                          # Environment variables (not committed)
|-- config/
|   |-- database.js               # MongoDB connection and lifecycle management
|   |-- index.js                  # Config barrel export
|-- controllers/
|   |-- authController.js         # User registration, login, profile management
|   |-- productController.js      # Product CRUD, search, filtering, statistics
|   |-- reviewController.js       # Review CRUD, helpful votes, rating statistics
|   |-- orderController.js        # Order CRUD, status management, cancellation
|   |-- index.js                  # Controller barrel export
|-- middleware/
|   |-- auth.js                   # JWT verification, role authorization, optional auth
|   |-- errorHandler.js           # ApiError class, global error handler, async wrapper
|   |-- logger.js                 # Request logger, security headers, rate limiter
|   |-- index.js                  # Middleware barrel export
|-- models/
|   |-- User.js                   # User schema with password hashing and token generation
|   |-- Product.js                # Product schema with rating calculation and text search
|   |-- Review.js                 # Review schema with uniqueness constraint and population
|   |-- Order.js                  # Order schema with status lifecycle and total calculation
|   |-- index.js                  # Model barrel export
|-- routes/
|   |-- authRoutes.js             # Authentication and user management routes
|   |-- productRoutes.js          # Product and nested review routes
|   |-- reviewRoutes.js           # Review routes (standalone and nested under products)
|   |-- orderRoutes.js            # Order routes (all authenticated)
|   |-- index.js                  # Route barrel export
|-- utils/
|   |-- seeder.js                 # Database seed and clear utility
|-- public/
|   |-- index.html                # Landing page
|   |-- auth.html                 # Login and registration page
|   |-- products.html             # Product listing page
|   |-- product.html              # Product detail page
|   |-- checkout.html             # Checkout page
|   |-- orders.html               # User orders page
|   |-- profile.html              # User profile page
|   |-- admin.html                # Admin dashboard
|   |-- app.js                    # Shared frontend utilities
|   |-- auth.js                   # Authentication frontend logic
|   |-- products.js               # Product listing frontend logic
|   |-- product-detail.js         # Product detail frontend logic
|   |-- checkout.js               # Checkout frontend logic
|   |-- orders.js                 # Orders frontend logic
|   |-- profile.js                # Profile frontend logic
|   |-- admin.js                  # Admin dashboard frontend logic
|   |-- styles.css                # Compiled stylesheet
|   |-- scss/                     # SCSS source files
|       |-- main.scss             # SCSS entry point
|       |-- _variables.scss       # Design tokens and variables
|       |-- _base.scss            # Reset and base styles
|       |-- _components.scss      # Reusable component styles
|       |-- _layout.scss          # Layout and grid styles
|       |-- _pages.scss           # Page-specific styles
```

---

## Data Models

### User

| Field      | Type    | Constraints                                       |
| ---------- | ------- | ------------------------------------------------- |
| name       | String  | Required, max 50 characters                       |
| email      | String  | Required, unique, lowercase, validated format     |
| password   | String  | Required, min 6 characters, excluded from queries |
| role       | String  | Enum: `user`, `admin`. Default: `user`            |
| isActive   | Boolean | Default: `true`                                   |
| timestamps | Auto    | `createdAt`, `updatedAt`                          |

Features:

- Pre-save hook hashes passwords using bcrypt with configurable salt rounds.
- Instance method `comparePassword()` for credential verification.
- Instance method `generateAuthToken()` for JWT creation.
- Virtual field `reviews` populates the user's reviews.

### Product

| Field           | Type     | Constraints                                                                                                       |
| --------------- | -------- | ----------------------------------------------------------------------------------------------------------------- |
| name            | String   | Required, max 100 characters                                                                                      |
| description     | String   | Required, max 2000 characters                                                                                     |
| price           | Number   | Required, minimum 0                                                                                               |
| category        | String   | Required, enum: `electronics`, `clothing`, `books`, `home`, `sports`, `beauty`, `toys`, `food`, `weapon`, `other` |
| brand           | String   | Max 50 characters                                                                                                 |
| stock           | Number   | Required, minimum 0, default 0                                                                                    |
| images          | Array    | Objects with `url` (required) and `alt` fields                                                                    |
| averageRating   | Number   | Range 0--5, default 0                                                                                             |
| numberOfReviews | Number   | Default 0                                                                                                         |
| isActive        | Boolean  | Default: `true`                                                                                                   |
| createdBy       | ObjectId | Reference to User, required                                                                                       |
| timestamps      | Auto     | `createdAt`, `updatedAt`                                                                                          |

Features:

- Text index on `name` and `description` for full-text search.
- Compound index on `category` and `price` for filtered queries.
- Index on `averageRating` for sorted retrieval.
- Static method `calculateAverageRating()` aggregates review data and updates product ratings.
- Virtual field `reviews` populates associated reviews.

### Review

| Field              | Type     | Constraints                    |
| ------------------ | -------- | ------------------------------ |
| title              | String   | Required, max 100 characters   |
| comment            | String   | Required, max 1000 characters  |
| rating             | Number   | Required, range 1--5           |
| product            | ObjectId | Reference to Product, required |
| user               | ObjectId | Reference to User, required    |
| isVerifiedPurchase | Boolean  | Default: `false`               |
| helpfulVotes       | Number   | Default: 0                     |
| isActive           | Boolean  | Default: `true`                |
| timestamps         | Auto     | `createdAt`, `updatedAt`       |

Features:

- Unique compound index on `product` and `user` (one review per user per product).
- Post-save hook triggers product rating recalculation.
- Post-delete hook triggers product rating recalculation.
- Pre-find hook auto-populates user information.

### Order

| Field           | Type     | Constraints                                                                            |
| --------------- | -------- | -------------------------------------------------------------------------------------- |
| user            | ObjectId | Reference to User, required                                                            |
| items           | Array    | Objects with `product` (ObjectId), `quantity`, `price`                                 |
| totalAmount     | Number   | Required, minimum 0                                                                    |
| status          | String   | Enum: `pending`, `processing`, `shipped`, `delivered`, `cancelled`. Default: `pending` |
| shippingAddress | Object   | Fields: `street`, `city`, `state`, `zipCode`, `country`                                |
| paymentMethod   | String   | Enum: `card`, `cash`, `paypal`. Default: `card`                                        |
| isPaid          | Boolean  | Default: `false`                                                                       |
| paidAt          | Date     | Set when marked as paid                                                                |
| deliveredAt     | Date     | Set when status changes to `delivered`                                                 |
| timestamps      | Auto     | `createdAt`, `updatedAt`                                                               |

Features:

- Pre-save hook recalculates `totalAmount` from item prices and quantities.
- Stock validation and deduction during order creation.
- Stock restoration on order cancellation.

### Entity Relationships

```
User (1) ----< (N) Review
User (1) ----< (N) Order
Product (1) ----< (N) Review
Product (1) ----< (N) Order.items
```

- A User can write many Reviews but only one Review per Product.
- A User can place many Orders.
- A Product can have many Reviews.
- An Order contains one or more Products (via items array).
- Deleting a Product cascades to delete all associated Reviews.

---

## API Reference

Base URL: `/api`

### Authentication Endpoints

| Method | Endpoint                    | Access | Description                   |
| ------ | --------------------------- | ------ | ----------------------------- |
| POST   | `/api/auth/register`        | Public | Register a new user account   |
| POST   | `/api/auth/login`           | Public | Authenticate and receive JWT  |
| GET    | `/api/auth/me`              | Auth   | Retrieve current user profile |
| PUT    | `/api/auth/me`              | Auth   | Update current user profile   |
| PUT    | `/api/auth/change-password` | Auth   | Change account password       |
| GET    | `/api/auth/users`           | Admin  | List all registered users     |
| DELETE | `/api/auth/users/:id`       | Admin  | Delete a user account         |

#### Register

```
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

#### Login

```
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

Response:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "...",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "user"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Product Endpoints

| Method | Endpoint                           | Access | Description                                       |
| ------ | ---------------------------------- | ------ | ------------------------------------------------- |
| GET    | `/api/products`                    | Public | List products with filtering, sorting, pagination |
| GET    | `/api/products/:id`                | Public | Retrieve a single product with reviews            |
| POST   | `/api/products`                    | Admin  | Create a new product                              |
| PUT    | `/api/products/:id`                | Admin  | Update an existing product                        |
| DELETE | `/api/products/:id`                | Admin  | Delete a product and its reviews                  |
| GET    | `/api/products/top-rated`          | Public | Get top-rated products                            |
| GET    | `/api/products/category/:category` | Public | Get products by category                          |
| GET    | `/api/products/stats`              | Admin  | Get product statistics aggregated by category     |

#### Query Parameters for Product Listing

| Parameter  | Type   | Description                                     |
| ---------- | ------ | ----------------------------------------------- |
| page       | Number | Page number (default: 1)                        |
| limit      | Number | Results per page (default: 10)                  |
| sort       | String | Sort field(s), comma-separated (e.g., `-price`) |
| fields     | String | Select specific fields, comma-separated         |
| search     | String | Full-text search on name and description        |
| category   | String | Filter by category                              |
| price[gte] | Number | Minimum price filter                            |
| price[lte] | Number | Maximum price filter                            |

### Review Endpoints

| Method | Endpoint                           | Access      | Description                      |
| ------ | ---------------------------------- | ----------- | -------------------------------- |
| GET    | `/api/reviews`                     | Public      | List all reviews with pagination |
| GET    | `/api/products/:productId/reviews` | Public      | List reviews for a product       |
| GET    | `/api/reviews/:id`                 | Public      | Retrieve a single review         |
| POST   | `/api/products/:productId/reviews` | Auth        | Create a review for a product    |
| PUT    | `/api/reviews/:id`                 | Owner/Admin | Update a review                  |
| DELETE | `/api/reviews/:id`                 | Owner/Admin | Delete a review                  |
| GET    | `/api/reviews/my-reviews`          | Auth        | Get current user's reviews       |
| PUT    | `/api/reviews/:id/helpful`         | Auth        | Vote a review as helpful         |

### Order Endpoints

| Method | Endpoint                 | Access | Description                      |
| ------ | ------------------------ | ------ | -------------------------------- |
| POST   | `/api/orders`            | Auth   | Place a new order                |
| GET    | `/api/orders`            | Admin  | List all orders                  |
| GET    | `/api/orders/my-orders`  | Auth   | Get current user's orders        |
| GET    | `/api/orders/:id`        | Auth   | Retrieve a specific order        |
| PUT    | `/api/orders/:id`        | Admin  | Update order status              |
| DELETE | `/api/orders/:id`        | Admin  | Delete an order                  |
| PUT    | `/api/orders/:id/cancel` | Auth   | Cancel an order (restores stock) |

#### Create Order

```
POST /api/orders
Authorization: Bearer <token>
Content-Type: application/json

{
  "items": [
    { "product": "<product_id>", "quantity": 2 }
  ],
  "shippingAddress": {
    "street": "123 Main St",
    "city": "Almaty",
    "state": "Almaty",
    "zipCode": "050000",
    "country": "Kazakhstan"
  },
  "paymentMethod": "card"
}
```

### Utility Endpoints

| Method | Endpoint  | Access | Description                          |
| ------ | --------- | ------ | ------------------------------------ |
| GET    | `/health` | Public | Server health check                  |
| GET    | `/api`    | Public | API information and endpoint listing |

---

## Authentication and Authorization

### Overview

The API uses JSON Web Tokens (JWT) for stateless authentication. Tokens are issued upon registration or login and must be included in the `Authorization` header for protected routes.

### Token Lifecycle

1. User sends credentials to `/api/auth/login` or `/api/auth/register`.
2. Server validates credentials and generates a JWT containing the user's ID, email, and role.
3. Token is signed with `JWT_SECRET` and returned in the response body.
4. Client stores the token and includes it in subsequent requests via the `Authorization: Bearer <token>` header.
5. Server middleware verifies the token on each protected request.
6. Token expires after the duration specified by `JWT_EXPIRE` (default: 7 days).

### Token Payload

```json
{
  "id": "<user_object_id>",
  "email": "<user_email>",
  "role": "user | admin",
  "iat": 1700000000,
  "exp": 1700604800
}
```

### Middleware Functions

- `authenticate` -- Extracts and verifies the JWT from the `Authorization` header. Attaches the decoded user object to `req.user`. Returns 401 for missing, invalid, or expired tokens, and for deactivated accounts.
- `authorize(...roles)` -- Accepts a list of permitted roles. Compares `req.user.role` against the allowed roles. Returns 403 if the user's role is not authorized.
- `optionalAuth` -- Attempts to authenticate the user without rejecting the request if no token is present. Sets `req.user` to `null` on failure.

### Access Levels

| Level  | Description                                    |
| ------ | ---------------------------------------------- |
| Public | No authentication required                     |
| Auth   | Valid JWT required                             |
| Owner  | Valid JWT required; user must own the resource |
| Admin  | Valid JWT required; user role must be `admin`  |

---

## Middleware

### Security Headers

Removes the `X-Powered-By` header and sets the following response headers:

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`

### Rate Limiter

Custom in-memory rate limiter that tracks requests per IP address. Configured with a limit of 10,000 requests per 15-minute window. Returns 429 (Too Many Requests) when the limit is exceeded.

### Request Logger

Active in development mode only (`NODE_ENV=development`). Logs the HTTP method, URL, client IP, user agent, response status code, and response time in milliseconds.

### Error Handler

Centralized error handling middleware that processes the following error types:

- Mongoose `CastError` -- invalid ObjectId format.
- MongoDB duplicate key error (code 11000) -- unique constraint violation.
- Mongoose `ValidationError` -- schema validation failure.
- `JsonWebTokenError` -- malformed or invalid token.
- `TokenExpiredError` -- expired token.

In development mode, error responses include the full stack trace and error object. In production, only the error message is returned.

### Async Handler

Utility wrapper that catches rejected promises in async route handlers and forwards them to the error handler middleware. This eliminates the need for repetitive try-catch blocks in controller functions.

---

## Installation and Setup

### Prerequisites

- Node.js (version 14 or higher)
- MongoDB Atlas account or local MongoDB instance
- npm package manager

### Steps

1. Clone the repository:

```bash
git clone https://github.com/Rtyrrx/Back-end-final-project
cd assignment-4
```

2. Install dependencies:

```bash
npm install
```

3. Create a `.env` file in the project root.

4. Seed the database with sample data:

```bash
npm run seed
```

5. Start the development server:

```bash
npm run dev
```

6. Access the application at `http://localhost:5000`.

### Available Scripts

| Script                | Command                   | Description                                   |
| --------------------- | ------------------------- | --------------------------------------------- |
| `npm start`           | `node server.js`          | Start the production server                   |
| `npm run dev`         | `nodemon server.js`       | Start the development server with auto-reload |
| `npm run seed`        | `node utils/seeder.js`    | Seed the database with sample data            |
| `npm run seed:delete` | `node utils/seeder.js -d` | Clear all data from the database              |

---

## Environment Variables

Create a `.env` file in the project root directory with the following variables:

| Variable             | Description                                      | Required | Default       |
| -------------------- | ------------------------------------------------ | -------- | ------------- |
| `PORT`               | Server port number                               | No       | `5000`        |
| `NODE_ENV`           | Environment mode (`development` or `production`) | No       | `development` |
| `MONGODB_URI`        | MongoDB connection string                        | Yes      | --            |
| `JWT_SECRET`         | Secret key for signing JSON Web Tokens           | Yes      | --            |
| `JWT_EXPIRE`         | Token expiration duration                        | No       | `7d`          |
| `BCRYPT_SALT_ROUNDS` | Number of bcrypt hashing rounds                  | No       | `12`          |
| `CORS_ORIGIN`        | Allowed origin(s) for CORS requests              | No       | `*`           |

Example configuration for local development:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
JWT_SECRET=<your-secret-key>
JWT_EXPIRE=7d
BCRYPT_SALT_ROUNDS=12
CORS_ORIGIN=http://localhost:3000
```

---

## Database Seeding

The seeder utility (`utils/seeder.js`) populates the database with sample data for development and testing.

### Seed Data

**Users (3 accounts):**

| Email             | Password | Role  |
| ----------------- | -------- | ----- |
| admin@example.com | admin123 | admin |
| john@example.com  | user123  | user  |
| jane@example.com  | user123  | user  |

**Products (5 items):** iPhone 15 Pro, Samsung Galaxy S24 Ultra, Nike Air Max 270, The Great Gatsby, Dyson V15 Detect.

**Reviews (4 entries):** Distributed across products with ratings between 4 and 5.

### Commands

```bash
# Populate the database with sample data
npm run seed

# Remove all data from the database
npm run seed:delete
```

---
