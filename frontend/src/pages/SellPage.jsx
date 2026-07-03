import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import NavbarComponent from '../components/NavbarComponent';
import { formatCurrency } from '../utils/formatCurrency';
import { auth, database } from '../../../backend/firebaseConfig'; 
import { ref, query, orderByChild, equalTo, get } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-database.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-auth.js';
import FooterComponent from "../components/FooterComponent.jsx";

const SellPage = () => {
  const [userItems, setUserItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setCurrentUserId(currentUser.uid);
      } else {
        navigate('/login');
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (currentUserId) {
      const fetchUserItems = async () => {
        try {
          const listingsRef = ref(database, 'listings');
          const userListingsQuery = query(listingsRef, orderByChild('userId'), equalTo(currentUserId));
          const snapshot = await get(userListingsQuery);

          if (!snapshot.exists()) {
            setUserItems([]);
            return;
          }

          const data = snapshot.val();
          const listingsArray = Object.keys(data).map(key => ({
            id: key,
            ...data[key]
          }));
          setUserItems(listingsArray);
        } catch (error) {
          console.error('Error fetching item data:', error);
          setError('Failed to load items.');
        } finally {
          setLoading(false);
        }
      };

      fetchUserItems();
    }
  }, [currentUserId]);

  if (loading) return <p>Loading...</p>;
  if (error) return <p>{error}</p>;

  return (
    <div>
      <NavbarComponent />
      <div className="container mt-4">
        <h1>Your Listings</h1>
        <Link to="/create-listing" className="btn btn-primary mb-3">Create New Listing</Link>
        <div className="row">
          {userItems.length > 0 ? (
            userItems.map((item) => (
              <div className="col-lg-3 col-md-4 col-sm-6 col-12 mb-4" key={item.id}>
                <Link to={`/listing-details/${item.id}`} className="text-decoration-none">
                  <div className="card">
                    {item.images && item.images.length > 0 ? (
                      <img src={item.images[0]} className="card-img-top" alt={item.title} />
                    ) : (
                      <div className="card-img-top" style={{ height: '200px', backgroundColor: '#f0f0f0' }}>
                        <p className="text-center text-muted pt-5">No Image</p>
                      </div>
                    )}
                    <div className="card-body">
                      <h5 className="card-title">{formatCurrency(item.price)}</h5>
                      <p className="card-text">{item.title}</p>
                    </div>
                  </div>
                </Link>
              </div>
            ))
          ) : (
            <p>You have no listings.</p>
          )}
        </div>
      </div>
      <FooterComponent />
    </div>
  );
};

export default SellPage;