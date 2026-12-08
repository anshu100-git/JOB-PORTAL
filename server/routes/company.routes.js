import express from "express"
import { ChangeJobApplicationsStatus, changeVisibilty, getCompanyData, getCompanyJobApplicants, getCompanyPostedJobs, loginCompany, postJob, registerCompany } from "../controllers/company.controller.js"
import upload from "../config/multer.js"
import { protectCompany } from "../middlewares/authmiddleware.js"

 const router = express.Router()

 //Register a Company 
router.post('/register',upload.single('image'),registerCompany)

//Company login
router.post('/login',loginCompany)

//Get Company data
router.get('/company',protectCompany,getCompanyData)

//Post a job
router.post('/post-job',protectCompany,postJob)

//Get Applicant data of company
router.get('/applicants',protectCompany,getCompanyJobApplicants)

//Get Company Job List
router.get('/list-jobs',protectCompany,getCompanyPostedJobs)

//Change Applications Status
router.post('/change-status',protectCompany,ChangeJobApplicationsStatus)

//Change Applications Visiblity
router.post('/change-visiblity',protectCompany,changeVisibilty)

export default router