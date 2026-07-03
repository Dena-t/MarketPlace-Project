import React from 'react';
import { Link } from 'react-router-dom';
import NavbarComponent from '../components/NavbarComponent';

const NotAuthorizedPage = () => {
  return (
    <div>
      <NavbarComponent />
      <div className="container mt-4">
        <div className="text-center">
          <h1 className="display-4">403</h1>
          <p className="lead">You do not have permission to access this page.</p>
          <p>
            <Link to="/" className="btn btn-primary">
              Go to Homepage
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default NotAuthorizedPage;
