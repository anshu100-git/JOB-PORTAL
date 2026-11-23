import React from 'react'

import Hero from '../components/Hero'
import Joblisting from '../components/Joblisting'
import AppDownload from '../components/AppDownload'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const Home = () => {
  return (
    <div>
      <Navbar/>
    <Hero/>
    <Joblisting/>
    <AppDownload/>
    <Footer/>
    </div>
  )
}

export default Home