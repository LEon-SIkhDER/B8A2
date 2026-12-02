import config from './config/config';
import app from './app/app';
import { connectToDatabase } from './database/database';









app.listen(config.PORT, () => {
     connectToDatabase()
    console.log(`Server is running on port ${config.PORT}`);
});
export default app