
import { createContext, useEffect, useState } from "react";

import { toast } from "react-toastify";
import axios from "axios";
import { useAuth, useUser } from "@clerk/react";

export const AppContext = createContext();



export const AppContextProvider = (props) => {
    const backendUrl = import.meta.env.VITE_BACKEND_URL

    const { user } = useUser()
    const { getToken } = useAuth()


    const [searchFilter, setSearchFilter] = useState({
        title: '',
        location: ''
    })
    const [isSearched, setIsSearched] = useState(false)

    const [jobs, setJobs] = useState([])
    const [showRecruiterLogin, setShowRecruiterLogin] = useState(false)

    const [companyToken, setCompanyToken] = useState(() => {
        return localStorage.getItem('companyToken') || null
    })
    const [companyData, setCompanyData] = useState(null)

    const [userData, setUserData] = useState(null)
    const [userApplications, setUserApplications] = useState([])

    //Function to fetch  jobs
    const fetchJobs = async () => {
        try {
            const { data } = await axios.get(backendUrl + '/api/jobs')


            if (data.success) {
                setJobs(data.jobs)


            } else {
                toast.error(data.message)
            }
        }
        catch (error) {
            toast.error(error.response?.data?.message || error.message)
        }
    }

    //Function to fetch company data
    const fetchCompanyData = async () => {
        try {
            const { data } = await axios.get(backendUrl + '/api/company/company', { headers: { token: companyToken } })

            if (data.success) {
                setCompanyData(data.company)

            } else {
                toast.error(data.message)
            }
        }
        catch (error) {
            toast.error(
                error.response?.data?.message || error.message
            )
        }
    }

    //Functions to fetch User Data
    const fetchUserData = async () => {
        try {
            const token = await getToken()


            const { data } = await axios.get(backendUrl + '/api/users/user',
                { headers: { Authorization: `Bearer ${token}` } }
            )
            if (data.success) {
                setUserData(data.user)
                
            } else {
                toast.error(data.message)
            }
        } catch (error) {
            toast.error(error.response?.data?.message || error.message)
        }
    }

    //Function to fetch users applied application data
    const fetchUserApplications = async () => {
        try {
            const token = await getToken()


            const { data } = await axios.get(backendUrl + '/api/users/applications',
                { headers: { Authorization: `Bearer ${token}` } }
            )

            if (data.success) {
                setUserApplications(data.applications)

            } else {
                toast.error(data.message)
            }

        } catch (error) {
            toast.error(error.response?.data?.message || error.message)
        }
    }

    useEffect(() => {
        fetchJobs()
    }, [])

    useEffect(() => {
        if (companyToken) {
            fetchCompanyData()
        }
    }, [companyToken])

    useEffect(() => {
        if (user) {
            fetchUserData()
            fetchUserApplications()
        } else {
            setUserData(null)
            setUserApplications([])
        }
    }, [user])

    const value = {
        searchFilter, setSearchFilter,
        isSearched, setIsSearched,
        jobs, setJobs,
        fetchJobs,
        showRecruiterLogin, setShowRecruiterLogin,
        companyToken, setCompanyToken,
        companyData, setCompanyData,
        backendUrl,
        userData, setUserData,
        userApplications, setUserApplications,
        fetchUserData,
        fetchUserApplications
    };

    return (
        <AppContext.Provider value={value}>
            {props.children}
        </AppContext.Provider>
    );
};
