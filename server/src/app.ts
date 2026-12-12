import express, { type Express, type Request, type Response } from 'express';
import cors from 'cors';
import { availabiltyRouter } from './modules/availability/availability.route.ts';
import { searchRouter } from './modules/search/search.route.ts';
import stationsRouter from './Stations/stations.ts';
import trainsRouter from './Trains/trains.ts';
import { paymentsRouter } from './payment/payments.ts';
import { bookingsRouter } from './modules/bookings/bookings.route.ts';
import { usersRouter } from './modules/users/users.route.ts';
import { chatRouter } from './chat/chat.routes.ts';
import { optionalAuth } from './middleware/auth.ts';

const app: Express = express();

app.use(express.urlencoded({ extended: true }));

app.use(express.json());
// SSLCommerz posts payment callbacks as form data, not JSON.
app.use(express.urlencoded({ extended: true }));
// Only our own web app may call the API, and it may send its session
// cookie (needed by the auth-protected payment routes).
app.use(
  cors({
    origin: process.env.NEXT_PUBLIC_CLIENT_URL ?? 'http://localhost:3000',
    credentials: true,
  }),
);
// Populate res.locals.user from the Better Auth session cookie when present.
app.use(optionalAuth);

app.use("/stations", stationsRouter);
app.use("/trains", trainsRouter);
app.use("/availability", availabiltyRouter);
app.use("/search", searchRouter);
app.use("/payment", paymentsRouter);
app.use("/payments", paymentsRouter);
app.use("/bookings", bookingsRouter);
app.use("/users", usersRouter);
app.use("/user", usersRouter);
app.use("/chat", chatRouter);

app.get('/', (req: Request, res: Response) => {
  res.send('Hello Rail Buddy!');
});

export default app;