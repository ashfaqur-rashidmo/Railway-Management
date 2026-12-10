import {Router} from 'express';
import { availabiltyRouter } from '../modules/availability/availability.route.ts';
import { searchRouter } from '../modules/search/search.route.ts';
import stationsRouter from '../Stations/stations.ts';
import trainsRouter from '../Trains/trains.ts';
import { chatRouter } from '../chat/chat.routes.ts';

const router = Router();


// Define routes
router.use("/stations", stationsRouter);
router.use("/trains", trainsRouter);
router.use("/availability", availabiltyRouter);
router.use("/search", searchRouter);
router.use("/chat", chatRouter);


export default router;