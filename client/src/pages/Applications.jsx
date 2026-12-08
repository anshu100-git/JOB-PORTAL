import React, { useContext, useEffect, useState } from 'react'

import { assets } from '../assets/assets'
import moment from 'moment'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import { AppContext } from '../context/AppContext'
import { useAuth, useUser } from '@clerk/react'
import { toast } from 'react-toastify'
import axios from 'axios'

const Applications = () => {
  const { user } = useUser()
  const { getToken } = useAuth()

  const [isEdit, setIsEdited] = useState(false)
  const [resume, setResume] = useState(null)
  const [isUploading, setIsUploading] = useState(false)

  const { backendUrl, userData, userApplications, fetchUserData, fetchUserApplications } = useContext(AppContext)



  const updateResume = async () => {
    try {

      if (!resume) {
        return toast.error('Please select a resume first')
      }

      if (resume.type !== 'application/pdf') {
        return toast.error('Please upload a PDF file')
      }

      setIsUploading(true)

      const formData = new FormData()
      formData.append('resume', resume)



      const token = await getToken()


      const { data } = await axios.post(backendUrl + '/api/users/update-resume',
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      )

      if (data.success) {
        toast.success(data.message)
        await fetchUserData()
        setIsEdited(false)
        setResume(null)
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    }

    finally {
      setIsUploading(false)
    }
  }

  useEffect(() => {
    if (user) {
      fetchUserApplications()
    }
  }, [user])

  
  return (
    <>
      <Navbar />
      <div className='container px-4 min-h-[65vh] 2xl:px-20 mx-auto my-10'>
        <h2 className='text-xl font-semibold'>Your Resume</h2>
        <div className='flex gap-2 mb-6 mt-3'>
          {isEdit || userData && userData.resume === ""
            ? <>
              <label className='flex items-center' htmlFor='resumeUpload'>
                <p className='bg-blue-100 text-blue-600 px-4 py-2 rounded-lg mr-2'>{resume ? resume.name : "Select Resume"}</p>
                <input id='resumeUpload' onChange={e => setResume(e.target.files[0])} accept='application/pdf' type='file' hidden />
                <img src={assets.profile_upload_icon} />
              </label>
              <button onClick={updateResume} disabled={isUploading || !resume} className='bg-green-100 border border-green-400 rounded-lg px-4 py-2'>Save</button>
            </>
            : <div className='flex gap-2'>
              {userData?.resume && (
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  href={userData.resume}
                  className="bg-blue-100 text-blue-600 px-4 py-2 rounded-lg"
                >
                  Resume
                </a>
              )}
              <button onClick={() => setIsEdited(true)} className='text-gray-500 border border-gray-300 rounded-lg px-4 py-2'>
                Edit
              </button>
            </div>

          }
        </div>
        <h2 className='text-xl font-semibold mb-4'>Jobs Applied</h2>
        <table className='min-w-full bg-white border border-gray-300 rounded-lg'>
          <thead>
            <tr>
              <th className='py-3 px-4 border-b border-gray-300  text-left'>Company</th>
              <th className='py-3 px-4 border-b border-gray-300  text-left'>Job Title</th>
              <th className='py-3 px-4 border-b border-gray-300  text-left max-sm:hidden'>Location</th>
              <th className='py-3 px-4 border-b border-gray-300  text-left max-sm:hidden'>Date</th>
              <th className='py-3 px-4 border-b border-gray-300  text-left'>Status</th>
            </tr>
          </thead>
          <tbody>
            {userApplications.filter(job => job.companyId && job.jobId).map((job, index) => {
              const normalizedStatus = job.status?.trim().toLowerCase()
              const statusBadgeClass =
                normalizedStatus === 'accepted' || normalizedStatus === 'accept'
                  ? 'bg-green-100 text-green-700'
                  : normalizedStatus === 'rejected' || normalizedStatus === 'reject'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-blue-100 text-blue-700'

              return (
                <tr key={job._id || index}>
                  <td className='py-3 px-4 flex items-center gap-2 border-b border-gray-300 '>
                    <img className='w-8 h-8' src={job.companyId.image} alt='' />
                    {job.companyId.name}
                  </td>
                  <td className='py-2 px-4 border-b border-gray-300 '>{job.jobId.title}</td>
                  <td className='py-2 px-4 border-b  border-gray-300 max-sm:hidden' >{job.jobId.location}</td>
                  <td className='py-2 px-4 border-b border-gray-300  max-sm:hidden'>{moment(job.date).format('ll')}</td>
                  <td className='py-2 px-4 border-b border-gray-300 '>
                    <span className={`px-4 py-1.5 rounded ${statusBadgeClass}`}>
                      {job.status}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <Footer />
    </>
  )
}

export default Applications