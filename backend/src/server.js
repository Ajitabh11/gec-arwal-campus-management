import 'dotenv/config';
import {connect} from './models/index.js';
import {createApp} from './app.js';
try{
 await connect();
 const port=Number(process.env.PORT||5000);
 createApp().listen(port,'0.0.0.0',()=>console.log('CampusEvents API listening on port '+port));
}catch(error){console.error('Startup failed:',error.message);process.exit(1)}
