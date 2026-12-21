# THRIVA - Backend

## Overview

The THRIVA backend is a RESTful API developed with Java and Spring Boot. It manages the application's business logic, database operations, authentication, and communication with the frontend.

## Technologies

- Java 17
- Spring Boot 3.5.10
- Spring Security
- JWT Authentication
- Spring Data JPA
- Hibernate
- Maven
- PostgreSQL 17

## Architecture

The backend follows a layered architecture:

- **Config:** Application and security configuration.
- **Controller:** REST API endpoints.
- **DTO:** Data Transfer Objects used for API requests and responses.
- **Entity:** Database entity classes.
- **Repository:** Database access and query operations.
- **Service:** Business logic and application operations.
- **Security:** Authentication and authorization components.
- **Exception:** Exception handling.
- **Validation:** Input validation.

## Main Features

- User registration and login.
- JWT-based authentication and authorization.
- Product and category management.
- Product color and size variants.
- Variant-based stock management.
- Shopping cart operations.
- Order creation and order management.
- Payment processing.
- Order cancellation and refund management.
- Product reviews and questions.
- Administrative operations.

## Database Connection

The application uses PostgreSQL as its relational database.

Database name: `sportswear_db`

The database connection settings are configured in `src/main/resources/application.properties`.

Sensitive configuration values, such as database passwords and JWT secrets, are supplied through environment variables.

## Running the Backend

1. Make sure Java 17 and PostgreSQL are installed.
2. Configure the database connection and required environment variables.
3. Open a terminal in the backend directory.
4. Run the application using Maven:

```bash
./mvnw spring-boot:run
```

On Windows, use:

```bash
mvnw.cmd spring-boot:run
```

The backend runs on port `8080` by default.