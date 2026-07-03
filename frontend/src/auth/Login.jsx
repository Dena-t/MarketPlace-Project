import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-auth.js';
import { auth } from '../../../backend/firebaseConfig';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate('/buy');
    } catch (error) {
      setError(error.message || 'Failed to login');
    }
  };

  return (
    <div className="container-fluid min-vh-100 d-flex">
      <div className="row flex-grow-1">
        {/* Image Section */}
        <div className="col-lg-6 d-none d-lg-flex align-items-center justify-content-center">
          <img src="images/buying-selling-image.png" alt="Login" id="login-image" className="img-fluid" />
        </div>

        {/* Login Section */}
        <div className="col-lg-6 d-flex flex-column align-items-center justify-content-center">
          <h1 className="text-center mb-4">AnythingMart</h1>
          <div className="card shadow-sm p-4 w-100" style={{ maxWidth: '400px' }}>
            <h2 className="card-title text-center mb-4">Login</h2>
            {error && <div className="alert alert-danger">{error}</div>}
            <form onSubmit={handleLogin}>
              <div className="mb-3">
                <label htmlFor="email" className="form-label">Email</label>
                <input
                  id="email"
                  type="email"
                  className="form-control"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="mb-3">
                <label htmlFor="password" className="form-label">Password</label>
                <input
                  id="password"
                  type="password"
                  className="form-control"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary w-100">Login</button>
            </form>
            <div className="mt-3 text-center">
              <a href="/register" className="btn btn-link">Register as new user</a>
              <a href='/forget-password' className='btn btn-link'>Forgot Password?</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;