# THRIVA – Women's Activewear E-Commerce Platform

THRIVA is a full-stack women's activewear e-commerce platform developed as an individual university project.

The platform provides a complete online shopping experience with product management, variant-based inventory tracking, shopping cart, checkout, order management and customer interaction features.

## Features

### Customer Features
- User registration and login
- Product browsing and product details
- Product search and filtering
- Color and size selection
- Variant-based stock tracking
- Quick Add modal
- Shopping cart management
- Checkout and payment process
- Order history and order details
- Order cancellation and refund requests
- Product reviews and ratings
- Product questions and answers

### Admin Features
- Role-based authentication and authorization
- Product creation, editing and deletion
- Product and variant stock management
- Order management
- Customer question management and answers

## Technologies

**Frontend:** React, JavaScript, Material UI, HTML5, CSS3, Vite

**Backend:** Java, Spring Boot, Spring Security, REST API, Maven

**Database:** PostgreSQL, Spring Data JPA, Hibernate

## Project Structure

```text
Sportswear-Store/
├── ecommerce-frontend/
│   ├── public/
│   └── src/
├── ecommerce-backend/
│   ├── src/
│   └── pom.xml
└── README.md
```

## Installation and Setup

### Requirements
- Node.js and npm
- Java JDK
- PostgreSQL
- Git

### Database
Create a PostgreSQL database named `sportswear_db`.

### Backend

Configure these environment variables:

```powershell
$env:DB_PASSWORD="your_database_password"
$env:JWT_SECRET="your_long_random_secret"
$env:ALLOWED_ORIGIN="http://localhost:5173"
```

Run the backend:

```powershell
cd ecommerce-backend
.\mvnw.cmd spring-boot:run
```

### Frontend

Open another terminal:

```bash
cd ecommerce-frontend
npm install
npm run dev
```

The frontend runs at:

`http://localhost:5173/`

## Security

- Database credentials and JWT secrets are provided through environment variables.
- Sensitive credentials should never be committed to the repository.
- Administrative endpoints are protected with role-based authorization.

## Project Purpose

This project was developed for a university Web Design and Programming course to demonstrate full-stack development, database management, REST API design, authentication, authorization and e-commerce workflows.

---

**THRIVA – Women's Activewear E-Commerce Platform**