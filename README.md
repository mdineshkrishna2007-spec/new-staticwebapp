# Bite Express

A responsive food-ordering application with a React/Tailwind storefront, Express REST API, and MongoDB persistence. It includes customer accounts and order tracking, restaurant-owner menus and order management, admin operations, coupon discounts, cash on delivery, Razorpay checkout, and optional Cloudinary image uploads.

## Requirements

- Node.js 18.18 or newer and npm
- MongoDB (local or hosted)
- Razorpay test credentials for online payments (optional; COD works without them)
- Cloudinary credentials for direct image uploads (optional; image URLs can be used without them)

## Get started

1. Install the root and app dependencies:

   ```bash
   npm install
   npm install --prefix backend
   npm install --prefix frontend
   ```

2. Create environment files from the examples:

   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

   Set `MONGODB_URI`, a long random `JWT_SECRET`, and `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `backend/.env`. Use an admin password of at least 12 characters. Add Razorpay test keys and Cloudinary credentials when those integrations are needed. Do not commit environment files.

3. Start MongoDB, then create the initial admin account and demo content:

   ```bash
   npm run seed
   ```

   The seed command creates the eight food categories and a `WELCOME` coupon. When admin credentials are configured, it also creates the admin account (if needed) and five sample restaurants with menus. The sample restaurants are owned by the admin account; register a separate restaurant-owner account to create and manage a restaurant.

4. Start the API and frontend together:

   ```bash
   npm run dev
   ```

   Open `http://localhost:5173`. The API listens at `http://localhost:4000`; its health endpoint is `/api/health`.

For production, build the frontend with `npm run build`, serve `frontend/dist` from a static host, and run the backend with `npm start --prefix backend`. Set `CLIENT_URL` and `VITE_API_URL` to the deployed origins.

## Environment variables

| Variable | App | Purpose |
| --- | --- | --- |
| `PORT` | Backend | API port (default `4000`) |
| `MONGODB_URI` | Backend | MongoDB connection string |
| `JWT_SECRET` | Backend | Secret used to sign access tokens |
| `CLIENT_URL` | Backend | Allowed frontend origin for CORS |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Backend seed | Initial administrator credentials |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Backend | Razorpay test-mode order creation and signature verification |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Backend | Restaurant-owner image uploads |
| `VITE_API_URL` | Frontend | API base URL (default `http://localhost:4000/api`) |

Online payments are only offered when Razorpay credentials are configured. Payment signatures are verified by the API before an order is marked paid. COD orders do not need a gateway account. Image URL fields continue to work without Cloudinary.

## Application features

- **Customers:** sign up/sign in, browse and search restaurants and dishes, filter cuisines, ratings and dish prices, save a cart, manage delivery addresses, apply coupons, check out with COD or Razorpay, follow order progress, view order history, and review delivered orders.
- **Restaurant owners:** create a restaurant profile for admin approval, edit restaurant details and availability, add/edit/remove menu items, mark dishes unavailable, upload images with Cloudinary, view sales summaries, and advance paid/COD orders through the delivery statuses.
- **Administrators:** review and approve restaurants, manage customer and owner accounts, inspect orders and marketplace statistics, manage food categories, and create or deactivate discount coupons.

## REST API overview

All endpoints are prefixed with `/api`. Authenticated requests use `Authorization: Bearer <token>`.

| Area | Routes |
| --- | --- |
| Authentication | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Discovery | `GET /categories`, `GET /restaurants`, `GET /restaurants/:id`, `GET /restaurants/:id/reviews`, `GET /foods` |
| Customer | `GET/PUT /cart`, `GET/POST /addresses`, `DELETE /addresses/:id`, `POST /coupons/validate`, `POST /orders`, `GET /orders/mine`, `POST /orders/:id/reviews` |
| Payments | `POST /payments/create`, `POST /payments/verify` |
| Restaurant owner | `GET/POST/PATCH /owner/restaurant`, `/owner/foods`, `/owner/orders`, `/owner/dashboard` |
| Administrator | `/admin/stats`, `/admin/users`, `/admin/restaurants`, `/admin/orders`, `/admin/categories`, `/admin/coupons` |
| Image uploads | `POST /uploads/image` |

## MongoDB collections

Mongoose creates `users`, `restaurants`, `fooditems`, `categories`, `addresses`, `coupons`, `orders`, `payments`, and `reviews`. Schemas and validation live in `backend/src/models.js`; route authorization and input checks are in `backend/src/routes.js`.
