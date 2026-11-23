
import React, { useContext } from 'react'
import { assets } from '../assets/assets'
import { useClerk, UserButton, useUser } from '@clerk/react'
import { Link, useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'

const Navbar = () => {
    const { openSignIn } = useClerk()
    const { user } = useUser()
const navigate = useNavigate()
const {setShowRecruiterLogin} =useContext(AppContext)
    return (
        <div className='shadow py-3 sm:py-4'>
            <div className='container px-3 sm:px-4 2xl:px-20 mx-auto flex justify-between items-center gap-2'>

                <img
                    onClick={()=>navigate('/')}
                    src={assets.logo}
                    alt='Logo'
                    className='w-24 sm:w-32 md:w-40 shrink-0 cursor-pointer'
                />

                {
                    user
                        ? <div className='flex items-center gap-2 sm:gap-3 md:gap-5 text-xs sm:text-sm md:text-base'>

                            <Link
                                to={'/applications'}
                                className='whitespace-nowrap hover:text-blue-600'
                            >
                                Applied Jobs
                            </Link>

                            <p className='hidden sm:block text-gray-300'>|</p>

                            <p className='hidden sm:block whitespace-nowrap'>
                                Hi, {user.firstName + " " + user.lastName}
                            </p>

                            <UserButton />

                        </div>
                        :
                        <div className='flex items-center gap-2 sm:gap-3 md:gap-4 max-sm:text-xs'>

                            <button onClick={e=>setShowRecruiterLogin(true)} className='border border-gray-300 px-3 sm:px-4 md:px-6 py-2 rounded-full hover:bg-gray-100 whitespace-nowrap'>
                                Recruiter Login
                            </button>

                            <button
                                onClick={() => {
                                    openSignIn()
                                }}
                                className='bg-blue-600 text-white px-4 sm:px-6 md:px-9 py-2 rounded-full hover:bg-blue-700 whitespace-nowrap'
                            >
                                Login
                            </button>

                        </div>
                }

            </div>
        </div>
    )
}

export default Navbar





