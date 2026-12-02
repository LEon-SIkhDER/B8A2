import config from './config/config';
import app from './app/app';
import { connectToDatabase } from './database/database';
import type { Request, Response } from 'express';




app.get('/', (req: Request, res: Response) => {
    res.send('Hello World!');
});




app.listen(config.PORT, () => {
     connectToDatabase()
    console.log(`Server is running on port ${config.PORT}`);
});
export default app