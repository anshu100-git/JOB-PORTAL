import { getAuth } from '@clerk/express'
import Job from '../models/job.module.js'
import JobApplication from '../models/jobApplication.module.js'
import User from '../models/UserSchema.module.js'
import { v2 as cloudinary } from 'cloudinary'
import path from 'node:path'
import { removeTempFile } from '../utils/cleanupFile.js'

//get user data

export const getUserData = async (req, res) => {
    try {
        const { isAuthenticated, userId } = getAuth(req)



        if (!isAuthenticated || !userId) {
            return res.status(401).json({
                success: false,
                message: 'User not authenticated'
            })
        }

        const user = await User.findById(userId)



        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            })
        }

        return res.status(200).json({
            success: true,
            user
        })

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

//Apply for a job

export const applyForJob = async (req, res) => {
    try {
        const { isAuthenticated, userId } = getAuth(req)
        const { jobId } = req.body

        if (!isAuthenticated || !userId) {
            return res.status(401).json({
                success: false,
                message: 'User not authenticated'
            })
        }

        if (!jobId) {
            return res.status(400).json({
                success: false,
                message: 'Job ID is required'
            })
        }

        const isAlreadyApplied = await JobApplication.findOne({
            jobId,
            userId
        })

        if (isAlreadyApplied) {
            return res.status(409).json({
                success: false,
                message: 'Already Applied'
            })
        }

        const jobData = await Job.findById(jobId)

        if (!jobData || !jobData.visible) {
            return res.status(404).json({
                success: false,
                message: 'Job Not Found'
            })
        }

        await JobApplication.create({
            companyId: jobData.companyId,
            userId,
            jobId,
            date: Date.now()
        })

        return res.status(201).json({
            success: true,
            message: 'Applied Successfully'
        })

    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'Already Applied'
            })
        }
        console.error('APPLY JOB ERROR:', error)

        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

//get user applied applications
export const getUserJobApplications = async (req, res) => {
    try {
        const { isAuthenticated, userId } = getAuth(req)

        if (!isAuthenticated || !userId) {
            return res.status(401).json({
                success: false,
                message: 'User not authenticated'
            })
        }

        const applications = await JobApplication.find({
            userId
        })
            .populate('companyId', 'name email image')
            .populate('jobId', 'title description location category level salary')

        return res.status(200).json({
            success: true,
            applications
        })

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

//update user profile(resume)
export const updateUserResume = async (req, res) => {
    const resumeFile = req.file

    try {
        const { isAuthenticated, userId } = getAuth(req)

        if (!isAuthenticated || !userId) {
            return res.status(401).json({
                success: false,
                message: 'User not authenticated'
            })
        }

        if (!resumeFile) {
            return res.status(400).json({
                success: false,
                message: 'Please upload a resume'
            })
        }

        const userData = await User.findById(userId)

        if (!userData) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            })
        }

        const fileExtension = path.extname(resumeFile.originalname)

        const resumeUpload = await cloudinary.uploader.upload(
            resumeFile.path,
            {
                resource_type: 'raw',
                public_id: `resumes/${userId}/${Date.now()}${fileExtension}`
            }
        )

        userData.resume = resumeUpload.secure_url

        await userData.save()

        return res.status(200).json({
            success: true,
            message: 'Resume Updated',
            resume: userData.resume
        })

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    } finally {
        await removeTempFile(resumeFile?.path)
    }
}