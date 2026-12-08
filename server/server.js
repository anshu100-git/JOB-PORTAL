import 'dotenv/config'
import './config/instrument.js'


import express from 'express'
import cors from 'cors'
import connectDB from './config/db.js'
import * as Sentry from '@sentry/node';
import ApiError from './utils/ApiError.js'
import errorMiddleware from './middlewares/errorMiddleware.js'
import { clerkWebhooks } from './controllers/webhooks.js'
import companyRoutes from './routes/company.routes.js'
import connectCloudinary from './config/cloudinary.js'
import jobRoutes from './routes/job.routes.js'
import userRoutes from './routes/user.routes.js'
import {clerkMiddleware} from '@clerk/express'


//Initialize Express
const app = express()

// Connect to database
await connectDB()

//Connect Cloudianry
await connectCloudinary()

// CORS
const allowedOrigins = process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(',').map((origin) => origin.trim()).filter(Boolean)
    : null

app.use(cors(allowedOrigins ? { origin: allowedOrigins } : undefined))

// Clerk Middleware
app.use(clerkMiddleware())

// Webhook route FIRST - before express.json()
app.post(
    '/webhooks',
    express.raw({ type: 'application/json' }),
    clerkWebhooks
)

// JSON Middleware
app.use(express.json())

// API Routes
app.use('/api/company', companyRoutes)
app.use('/api/jobs', jobRoutes)
app.use('/api/users', userRoutes)

//Routes
app.get('/',(req,res)=>res.send('API Working'))

app.get('/test-api-error', (req, res, next) => {
    next(new ApiError(404, 'Job not found'));
});


app.get('/test-sentry', (req, res) => {
    throw new ApiError(500, 'Testing Sentry integration');
});

app.get('/test', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Server is working'
    })
})

// Sentry error handler
Sentry.setupExpressErrorHandler(app);


// Your custom error handler (if any)
app.use(errorMiddleware);

//Port 
const PORT = process.env.PORT || 5000

app.listen(PORT,()=>{
    console.log(`Server runnning on ${PORT}`)
})