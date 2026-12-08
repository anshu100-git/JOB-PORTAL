import Company from "../models/company.module.js"
import bcrypt from 'bcrypt'
import { v2 as cloudinary } from 'cloudinary'
import generateToken from "../utils/generateToken.js"
import Job from "../models/job.module.js"
import JobApplication from "../models/jobApplication.module.js"
import { removeTempFile } from "../utils/cleanupFile.js"
import { sanitizeHtml } from "../utils/sanitizeHtml.js"

const ALLOWED_APPLICATION_STATUSES = new Set(['Pending', 'Accepted', 'Rejected'])

//Register new company 
export const registerCompany = async (req, res) => {
    const { name, email, password } = req.body

    const imageFile = req.file

    if (!name || !email || !password || !imageFile) {
        await removeTempFile(imageFile?.path)
        return res.status(400).json({ success: false, message: "Missing Details" })
    }

    try {
        const companyExists = await Company.findOne({ email })

        if (companyExists) {
            return res.status(409).json({ success: false, message: "Company Already Registered" })
        }

        const salt = await bcrypt.genSalt(10)
        const hashPassword = await bcrypt.hash(password, salt)

        const imageUpload = await cloudinary.uploader.upload(imageFile.path)

        const company = await Company.create({
            name,
            email,
            password: hashPassword,
            image: imageUpload.secure_url
        })

        return res.status(201).json({
            success: true,
            company: {
                _id: company._id,
                name: company.name,
                email: company.email,
                image: company.image
            },
            token: generateToken(company._id)

        })
    } catch (error) {
        return res.status(500).json({
            success: false, message: error.message
        })
    } finally {
        await removeTempFile(imageFile?.path)
    }
}

//Login company 
export const loginCompany = async (req, res) => {

    try {

        const { email, password } = req.body

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            })
        }

        const company = await Company.findOne({ email })

        if (!company) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            })
        }

        const isPasswordMatched = await bcrypt.compare(password, company.password)

        if (!isPasswordMatched) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            })
        }

        const token = generateToken(company._id)

        return res.status(200).json({
            success: true,
            company: {
                _id: company._id,
                name: company.name,
                email: company.email,
                image: company.image
            },
            token
        })

    }
    catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

//Get company data
export const getCompanyData = async (req, res) => {

    try {
        const company = req.company
        res.json({
            success: true,
            company
        })
    }
    catch (error) {
        res.json({
            success: false,
            message: error.message
        })
    }
}

//Post a new job
export const postJob = async (req, res) => {
    const { title, description, location, salary, level, category } = req.body

    const companyId = req.company._id
    const sanitizedDescription = sanitizeHtml(description)
    const numericSalary = Number(salary)

    if (!title || !sanitizedDescription || !location || !level || !category || Number.isNaN(numericSalary) || numericSalary < 0) {
        return res.status(400).json({
            success: false,
            message: 'Please provide valid job details'
        })
    }

    try {
        const newJob = new Job({
            title: title.trim(),
            description: sanitizedDescription,
            location,
            salary: numericSalary,
            companyId,
            date: Date.now(),
            level,
            category

        })
        await newJob.save()
        return res.status(201).json({
            success: true,
            message: 'Job added successfully',
            newJob
        })
    }
    catch (error) {
        return res.status(500).json({ success: false, message: error.message })
    }
}

//Get Company Job Applicants

export const getCompanyJobApplicants = async (req, res) => {
    try {
        const companyId = req.company._id

        // Find job applications for this company
        const applications = await JobApplication.find({ companyId })
            .populate('userId', 'name image resume')
            .populate('jobId', 'title location category level salary')



        // Send successful response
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


//Get Company Posted Jobs
export const getCompanyPostedJobs = async (req, res) => {


    try {
        const companyId = req.company._id
        const jobs = await Job.find({ companyId })

        //(Todo) Adding No. of  applicants info in data 
        const jobsData = await Promise.all(jobs.map(async (job) => {
            const applicants = await JobApplication.find({ jobId: job._id })
            return { ...job.toObject(), applicants: applicants.length }
        }))

        res.json({
            success: true,
            jobsData
        })
    }
    catch (error) {
        res.json({
            success: false,
            message: error.message
        })
    }
}


//Change Job Applications Status
export const ChangeJobApplicationsStatus = async (req, res) => {
    try {
        const { id, status } = req.body
        const companyId = req.company._id

        if (!id || !ALLOWED_APPLICATION_STATUSES.has(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid application ID or status'
            })
        }

        // Find job application owned by this company and update status
        const application = await JobApplication.findOneAndUpdate(
            { _id: id, companyId },
            { status },
            { new: true }
        )

        if (!application) {
            return res.status(404).json({
                success: false,
                message: 'Job application not found'
            })
        }

        return res.status(200).json({
            success: true,
            message: 'Status changed successfully',
            application
        })

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

//Change Job Visibilty
export const changeVisibilty = async (req, res) => {


    try {
        const { id } = req.body
        const companyId = req.company._id
        const job = await Job.findById(id)

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            })
        }


        if (companyId.toString() !== job.companyId.toString()) {
            return res.status(403).json({
                success: false,
                message: "Unauthorized access"
            })
        }
        job.visible = !job.visible
        await job.save()
        res.json({
            success: true,
            job
        })
    }
    catch (error) {
        res.json({
            success: false,
            message: error.message
        })
    }

}