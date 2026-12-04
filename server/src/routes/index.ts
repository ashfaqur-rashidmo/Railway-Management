import {Router} from 'express';
import { availabiltyRouter } from '../modules/availability/availability.route.ts';
import stationsRouter from '../Stations/stations.ts';
import trainsRouter from '../Trains/trains.ts';

const router = Router();


// Define routes
router.use("/stations", stationsRouter);
router.use("/trains", trainsRouter);
router.use("/availability", availabiltyRouter);


export default router;