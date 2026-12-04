import express, { type Request, type Response } from 'express';

export const availabiltyRouter = express.Router();

availabiltyRouter.get('/', (req: Request, res: Response) => {
  res.send('Server is running and the availability route is working!');
});



