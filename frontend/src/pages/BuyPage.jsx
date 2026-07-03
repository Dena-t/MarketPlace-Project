import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import NavbarComponent from '../components/NavbarComponent';
import { formatCurrency } from '../utils/formatCurrency';
import { ref, query, orderByChild, onValue } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-database.js';
import { database, auth } from '../../../backend/firebaseConfig';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-auth.js';
import FooterComponent from "../components/FooterComponent.jsx";

const BuyPage = () => {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        fetchListings();
      } else {
        navigate('/login');
      }
    });

    // Clean up the listener on component unmount
    return () => {
      unsubscribeAuth();
    };
  }, [navigate]);


  const fetchListings = () => {
    const listingsRef = ref(database, 'listings');
    const listingsQuery = query(listingsRef, orderByChild('date'));

    // Use onValue to listen for real-time updates
    onValue(listingsQuery, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const listingsArray = Object.keys(data).map((key) => ({
          id: key,
          ...data[key],
        }));

        // Filter out listings where the current user is the seller
        const filteredListings = listingsArray.filter(
            (listing) => listing.userId !== auth.currentUser.uid
        );

        setListings(filteredListings);
      } else {
        setListings([]);
      }

      setLoading(false);
    }, (error) => {
      console.error('Error fetching listings:', error);
      setError('Failed to load listings.');
      setLoading(false);
    });
  };

  if (loading) return <p>Loading...</p>;
  if (error) return <p>{error}</p>;

 return (
    <div>
      <NavbarComponent />
      <div className="container mt-4">
        <h1>Listings</h1>
        <div className="row">
          {listings.length > 0 ? (
            listings.map((listing) => (
              <div className="col-lg-3 col-md-4 col-sm-6 col-12 mb-4" key={listing.id}>
                <Link to={`/listing-details/${listing.id}`} className="text-decoration-none">
                  <div className="card">
                    {listing.images && listing.images.length > 0 ? (
                      <img src={listing.images[0]} className="card-img-top" alt={listing.title} />
                    ) : (
                      <div className="card-img-top" style={{ height: '200px', backgroundColor: '#f0f0f0' }}>
                        <p className="text-center text-muted pt-5">No Image</p>
                      </div>
                    )}
                    <div className="card-body">
                      <h5 className="card-title">{formatCurrency(listing.price)}</h5>
                      <p className="card-text">{listing.title}</p>
                    </div>
                  </div>
                </Link>
              </div>
            ))
          ) : (
            <p>No listings available.</p>
          )}
        </div>
      </div>
      <FooterComponent />
    </div>

  );
};

export default BuyPage;


