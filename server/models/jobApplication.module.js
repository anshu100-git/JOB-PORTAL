import mongoose from 'mongoose'

const jobApplicationSchema = new mongoose.Schema({
    userId: {
        type: String, ref: 'User', required: true
    },
    companyId: {
        type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true
    }, jobId: {
        type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true
    },
    status: {
        type: String,
        enum: ['Pending', 'Accepted', 'Rejected'],
        default: 'Pending'
    },
    date: {
        type: Number, required: true
    }

})

jobApplicationSchema.index({ jobId: 1, userId: 1 }, { unique: true })
jobApplicationSchema.index({ companyId: 1 })
jobApplicationSchema.index({ userId: 1 })

const JobApplication = mongoose.model('JobApplication', jobApplicationSchema)

export default JobApplication

