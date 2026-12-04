import express, { type Express, type Request, type Response } from 'express';
import { availabiltyRouter } from './modules/availability/availability.route.ts';
import stationsRouter from './Stations/stations.ts';
import trainsRouter from './Trains/trains.ts';

const app: Express = express();

app.use(express.json());

app.use("/stations", stationsRouter);
app.use("/trains", trainsRouter);
app.use("/availability", availabiltyRouter);

app.get('/', (req: Request, res: Response) => {
  res.send('Hello Rail Buddy!');
});

export default app;