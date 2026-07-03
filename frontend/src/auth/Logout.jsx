import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAuth, signOut } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-auth.js';

const LogoutPage = () => {
    const navigate = useNavigate();
    const auth = getAuth();

    useEffect(() => {
        const handleLogout = async () => {
            try {
                await signOut(auth);
                navigate('/login');
            } catch (error) {
                console.error('Error signing out:', error);
            }
        };

        handleLogout();
    }, [auth, navigate]);

    return (
        <div className="container mt-4">
            <p>Logging out...</p>
        </div>
    );
};

export default LogoutPage;
