import React from 'react';
import Head from 'next/head';

const Layout = ({ children }) => {
  return (
    <div className="layout">
      <Head>
        <title>Sweet Shop Management System</title>
        <meta name="description" content="Comprehensive management system for confectionery businesses" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <main>
        {children}
      </main>
    </div>
  )
}

export default Layout