import express from 'express'
import { getJobs, getJobsbyId } from '../controllers/job.controller.js'

const router = express.Router()

//Route to get all jobs data
router.get('/',getJobs)

//Route to get a single job data by ID
router.get('/:id',getJobsbyId)

export default router