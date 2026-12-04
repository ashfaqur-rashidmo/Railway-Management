import app from './app.ts';
import {connectToMongoDB} from './db.ts';


app.listen(5000, () => {
    connectToMongoDB();
});