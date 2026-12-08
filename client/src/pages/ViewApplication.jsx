
import { assets } from '../assets/assets'
import { AppContext } from '../context/AppContext'
import { useContext, useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import axios from 'axios'
import Loading from '../components/Loading'

const ViewApplication = () => {

    const { backendUrl, companyToken } = useContext(AppContext)

    const [applicants, setApplicants] = useState(null)
    const [openMenuId, setOpenMenuId] = useState(null)

    // Function to fetch company job applicants
    const fetchCompanyJobApplications = async () => {
        try {
            const { data } = await axios.get(
                backendUrl + '/api/company/applicants',
                {
                    headers: {
                        token: companyToken
                    }
                }
            )

            if (data.success) {
                setApplicants([...data.applications].reverse())
            } else {
                toast.error(data.message)
                setApplicants([])
            }

        } catch (error) {
            toast.error(
                error.response?.data?.message || error.message
            )
            setApplicants([])
        }
    }

    //Functions to update job Applications and status
    const changeJobApplicationStatus = async (id, status) => {
        try {
            const { data } = await axios.post(
                backendUrl + '/api/company/change-status',
                { id, status },
                {
                    headers: {
                        token: companyToken
                    }
                }
            )

            if (data.success) {
                 toast.success(data.message)
                fetchCompanyJobApplications()
            } else {
                toast.error(data.message)

            }
        } catch (error) {
            toast.error(
                error.response?.data?.message || error.message
            )
        }
    }

    // Fetch applicants when company token is available
    useEffect(() => {
        if (companyToken) {
            fetchCompanyJobApplications()
        }
    }, [companyToken])

    // Loading state
    if (applicants === null) {
        return <Loading />
    }

    // Empty applicants state
    if (applicants.length === 0) {
        return (
            <div className='container mx-auto p-6 text-center text-gray-500'>
                No job applications found.
            </div>
        )
    }

    return (
        <div className='container mx-auto p-4'>

            <div className='overflow-visible'>

                <table className='w-full max-w-4xl bg-white border border-gray-200 max-sm:text-sm'>

                    <thead>
                        <tr className='border-b'>

                            <th className='py-2 px-4 text-left border-b border-gray-200'>
                                #
                            </th>

                            <th className='py-2 px-4 text-left border-b border-gray-200'>
                                User Name
                            </th>

                            <th className='py-2 px-4 text-left border-b border-gray-200 max-sm:hidden'>
                                Job Title
                            </th>

                            <th className='py-2 px-4 text-left border-b border-gray-200 max-sm:hidden'>
                                Location
                            </th>

                            <th className='py-2 px-4 text-left border-b border-gray-200'>
                                Resume
                            </th>

                            <th className='py-2 px-4 text-left border-b border-gray-200'>
                                Action
                            </th>

                        </tr>
                    </thead>

                    <tbody>

                        {applicants
                            .filter(item => item.jobId && item.userId)
                            .map((applicant, index) => (

                                <tr key={applicant._id} className='text-gray-700'>

                                    <td className='py-2 px-4 border-b border-gray-200 text-center'>
                                        {index + 1}
                                    </td>

                                    <td className='py-2 px-4 border-b border-gray-200'>
                                        <div className='flex items-center'>
                                            <img
                                                className='w-10 h-10 rounded-full mr-3 max-sm:hidden'
                                                src={applicant.userId.image}
                                                alt=''
                                            />

                                            <span>
                                                {applicant.userId.name}
                                            </span>
                                        </div>
                                    </td>

                                    <td className='py-2 px-4 border-b border-gray-200 max-sm:hidden'>
                                        {applicant.jobId.title}
                                    </td>

                                    <td className='py-2 px-4 border-b border-gray-200 max-sm:hidden'>
                                        {applicant.jobId.location}
                                    </td>

                                    <td className='py-2 px-4 border-b border-gray-200'>

                                        {applicant.userId.resume ? (
                                            <a
                                                href={applicant.userId.resume}
                                                target='_blank'
                                                rel='noopener noreferrer'
                                                className='bg-blue-50 text-blue-400 px-3 py-1 rounded inline-flex gap-2 items-center'
                                            >
                                                Resume

                                                <img
                                                    src={assets.resume_download_icon}
                                                    alt=''
                                                />
                                            </a>
                                        ) : (
                                            <span className='text-gray-400'>
                                                No Resume
                                            </span>
                                        )}

                                    </td>

                                    <td className='py-2 px-4 border-b border-gray-200 relative'>
                                        {applicant.status === 'Pending'
                                            ? <div className='relative inline-block text-left'>

                                                <button
                                                    type='button'
                                                    onClick={() => setOpenMenuId(prev => prev === applicant._id ? null : applicant._id)}
                                                    className='text-gray-500 px-2 py-1 hover:bg-gray-100 rounded cursor-pointer'
                                                    aria-label='Application actions'
                                                >
                                                    ...
                                                </button>

                                                {openMenuId === applicant._id && (
                                                    <div className='z-50 absolute left-0 top-full mt-1 w-32 bg-white border border-gray-200 rounded-md shadow-lg'>

                                                        <button
                                                            type='button'
                                                            onClick={() => {
                                                                setOpenMenuId(null)
                                                                changeJobApplicationStatus(applicant._id, 'Accepted')
                                                            }}
                                                            className='block w-full text-left px-4 py-2 text-blue-500 hover:bg-gray-100'
                                                        >
                                                            Accept
                                                        </button>

                                                        <button
                                                            type='button'
                                                            onClick={() => {
                                                                setOpenMenuId(null)
                                                                changeJobApplicationStatus(applicant._id, 'Rejected')
                                                            }}
                                                            className='block w-full text-left px-4 py-2 text-red-500 hover:bg-gray-100'
                                                        >
                                                            Reject
                                                        </button>

                                                    </div>
                                                )}

                                            </div>
                                            : <div>{applicant.status}</div>}


                                    </td>

                                </tr>

                            ))}

                    </tbody>

                </table>

            </div>

        </div>
    )
}

export default ViewApplication
