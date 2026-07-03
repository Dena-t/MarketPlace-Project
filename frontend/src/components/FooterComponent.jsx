import React from 'react';

const FooterComponent = () => {
    return (
        <footer className="bg-dark text-white py-4 mt-5">
            <div className="container text-center">
                <p>&copy; {new Date().getFullYear()} AnythingMart. All rights reserved.</p>
                <p>
                    <a href="/privacy-policy" className="text-white">Privacy Policy</a> |
                    <a href="/terms-of-service" className="text-white ms-2">Terms of Service</a>
                </p>
            </div>
        </footer>
    );
};

export default FooterComponent;
