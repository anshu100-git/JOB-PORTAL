import React from 'react'
import { useNavigate } from 'react-router-dom'
import { stripHtml } from '../utils/sanitizeHtml'

const JobCard = ({ job }) => {
    const Navigate = useNavigate()
    const plainSummary = stripHtml(job.description)
    const previewText = plainSummary.length > 150 ? `${plainSummary.slice(0, 150)}...` : plainSummary

    return (
        <div className='shadow-sm p-6 rounded' >
            <div className='flex justify-between items-center'>
                <img className='h-8' src={job.companyId?.image} alt='' />
            </div>
            <h4 className='font-medium text-xl mt-2'>{job.title}</h4>
            <div className='flex items-center gap-3 mt-2  text-xs'>
                <span className='bg-blue-50 border border-blue-200 px-4 py-1.5 rounded'>
                    {job.location}
                </span>
                <span className='bg-red-50 border border-red-200 px-4 py-1.5 rounded'>
                    {job.level}
                </span>
            </div>
            <p className='text-gray-500 text-sm mt-4'>{previewText}</p>
            <div className='mt-4 flex gap-4 text-sm'>
                <button onClick={()=>{Navigate(`/apply-job/${job._id}`); scrollTo(0,0)}} className='bg-blue-600 text-white px-4 py-2 rounded'>
                    Apply now
                </button>
                <button onClick={()=>{Navigate(`/apply-job/${job._id}`); scrollTo(0,0)}} className='text-gray-500 border border-gray-500 rounded px-4 py-2'>
                    Learn more
                </button>
            </div>
        </div>
    )
}

export default JobCard