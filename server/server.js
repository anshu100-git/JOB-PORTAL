import 'dotenv/config'
import './config/instrument.js'


import express from 'express'
import cors from 'cors'
import connectDB from './config/db.js'
import * as Sentry from '@sentry/node';
import ApiError from './utils/ApiError.js'
import errorMiddleware from './middlewares/errorMiddleware.js'
import { clerkWebhooks } from './controllers/webhooks.js'

//Initialize Express
const app = express()

// Connect to database
await connectDB()

//Middlewares
app.use(cors())

// Webhook route FIRST
app.post(
    '/webhooks',
    express.raw({ type: 'application/json' }),
    clerkWebhooks
)

// JSON Middlewares

app.use(express.json())

//Routes
app.get('/',(req,res)=>res.send('API Working'))

app.get('/test-api-error', (req, res, next) => {
    next(new ApiError(404, 'Job not found'));
});


app.get('/test-sentry', (req, res) => {
    throw new ApiError(500, 'Testing Sentry integration');
});

// Sentry error handler
Sentry.setupExpressErrorHandler(app);


// Your custom error handler (if any)
app.use(errorMiddleware);

//Port 
const PORT = process.env.PORT || 5000

app.listen(PORT,()=>{
    console.log(`Server runnning on ${PORT}`)
})