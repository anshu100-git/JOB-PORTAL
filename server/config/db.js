import mongoose from 'mongoose'
import 'dotenv/config'

import dns from 'node:dns'

dns.setServers(['8.8.8.8', '1.1.1.1'])

const connectDB = async () => {
    try {
        if (!process.env.MONGODB_URL) {
            throw new Error('MONGODB_URL is missing')
        }

        await mongoose.connect(
            `${process.env.MONGODB_URL}/job-portal`
        )

        console.log('Database Connected Successfully')

    } catch (error) {
        console.error('MongoDB Connection Failed:', error.message)
        process.exit(1)
    }
}

export default connectDB