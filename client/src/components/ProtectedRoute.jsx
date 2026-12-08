
import React, { useContext } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { AppContext } from '../context/AppContext'

const ProtectedRoute = () => {

    const { companyToken } = useContext(AppContext)

    if (!companyToken) {
        return <Navigate to="/" replace />
    }

    return <Outlet />
}

export default ProtectedRoute
