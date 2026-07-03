import React, { useState } from 'react';
import { sendPasswordResetEmail } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-auth.js';
import { auth } from '../../../backend/firebaseConfig';
import NavbarComponent from '../components/NavbarComponent';
import FooterComponent from '../components/FooterComponent';
const ForgotPassword = () => {
 const [email, setEmail] = useState('');
 const [message, setMessage] = useState('');
 const [error, setError] = useState('');
 const handlePasswordReset = async () => {
   try {
     await sendPasswordResetEmail(auth, email);
     setMessage('A password reset link has been sent to your email.');
     setError('');
   } catch (error) {
     setError('Failed to send password reset email. Please check your email address.');
     setMessage('');
   }
 };
 return (
    <div className="container mt-4">
        <div className="container">
        <h1 className="text-center mb-4">Forgot Password</h1>

                </div>
<div className="forgot-password-container col-lg-6 d-flex flex-column  justify-content-center">
<div className="col-lg-6 d-flex flex-column align-items-center justify-content-center">
          
          <div className="card shadow-sm p-4 w-100" style={{ maxWidth: '400px' }}>
<input
         type="email"
         placeholder="Enter your email"
         value={email}
         onChange={(e) => setEmail(e.target.value)}
         className="form-control"
       />
</div>
<button onClick={handlePasswordReset} className="btn btn-primary mt-2">
       Send Password Reset Email
</button>
     {message && <p className="text-success mt-2">{message}</p>}
     {error && <p className="text-danger mt-2">{error}</p>}
     <div className="mt-3 text-center">
              <a href='/login' className='btn btn-link'>Login</a>
      </div>         </div>
</div>

<FooterComponent />
 
</div>
 );
};
export default ForgotPassword;