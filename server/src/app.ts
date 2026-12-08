import express, { type Express, type Request, type Response } from 'express';
import cors from 'cors';
import { availabiltyRouter } from './modules/availability/availability.route.ts';
import { searchRouter } from './modules/search/search.route.ts';
import stationsRouter from './Stations/stations.ts';
import trainsRouter from './Trains/trains.ts';
import { paymentsRouter } from './payment/payments.ts';

const app: Express = express();

app.use(express.json());
app.use(cors({ origin: 'http://localhost:3000' }));

app.use("/stations", stationsRouter);
app.use("/trains", trainsRouter);
app.use("/availability", availabiltyRouter);
app.use("/search", searchRouter);
app.use("/payment", paymentsRouter);

app.get('/', (req: Request, res: Response) => {
  res.send('Hello Rail Buddy!');
});

export default app;