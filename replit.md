# Overview

PAVAN is a comprehensive enterprise-grade retail and business management platform designed to rival systems like IKEA POS, Walmart POS, and Amazon Seller Panel. The application combines a React/TypeScript frontend with Express.js backend, featuring role-based access control, CRM functionality, inventory management, point-of-sale operations, and reporting capabilities. The system is built with modern web technologies and follows a modular architecture with shared schemas between client and server.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript using Vite as the build tool
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent design
- **State Management**: React Query (TanStack Query) for server state management and React Context for client-side state
- **Routing**: Wouter for lightweight client-side routing
- **Forms**: React Hook Form with Zod validation schemas
- **Design System**: Custom design tokens based on Royal Blue (#0057ff) primary and Emerald Green (#00c896) accent colors with Inter/Poppins font stack

## Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Database Provider**: Neon Database (serverless PostgreSQL)
- **Validation**: Shared Zod schemas between client and server for type safety
- **API Design**: RESTful API structure with role-based endpoint protection
- **Development**: Hot module replacement with Vite integration in development mode

## Authentication & Authorization
- **Provider**: Firebase Authentication for user management
- **Strategy**: Hybrid approach combining Firebase auth with custom backend user management
- **Access Control**: Role-based permissions (Admin, Sales, Inventory, Cashier) with route-level protection
- **Session Management**: Firebase tokens with backend user validation

## Database Schema Design
- **Users**: Role-based user management with active status tracking
- **CRM**: Leads management with assignment, status tracking, and interaction history
- **Inventory**: Products with categories, suppliers, stock management, and low-stock alerts
- **POS**: Orders and order items with customer information and payment tracking
- **Relationships**: Foreign key relationships between users, leads, products, orders, and categories

## Key Features by Role
- **Admin**: Full system access including user management, reporting, and system settings
- **Sales**: CRM access with lead management and customer relationship tools
- **Inventory**: Product and stock management with supplier relationships
- **Cashier**: Point-of-sale interface with transaction processing and inventory updates

# External Dependencies

## Database & ORM
- **Neon Database**: Serverless PostgreSQL database hosting
- **Drizzle ORM**: Type-safe database operations with PostgreSQL dialect
- **Drizzle Kit**: Database migration and schema management tools

## Authentication
- **Firebase**: Authentication service providing user management, Google sign-in, and session handling
- **Firebase SDK**: Client-side authentication with redirect and popup flows

## UI & Design
- **Radix UI**: Headless component primitives for accessible UI components
- **Tailwind CSS**: Utility-first CSS framework for responsive design
- **Lucide Icons**: SVG icon library for consistent iconography
- **Embla Carousel**: Touch-friendly carousel/slider component

## Development Tools
- **Vite**: Fast development server and build tool with hot module replacement
- **TypeScript**: Static type checking across the entire application
- **ESBuild**: Fast JavaScript bundler for production builds
- **PostCSS**: CSS processing with Autoprefixer for browser compatibility

## Data Management
- **TanStack Query**: Server state management, caching, and synchronization
- **React Hook Form**: Form state management with validation
- **Zod**: Runtime type validation and schema definition
- **Date-fns**: Date manipulation and formatting utilities

## Hosting & Deployment
- **Replit**: Development environment with integrated deployment
- **Environment Variables**: Configuration management for database connections and API keys