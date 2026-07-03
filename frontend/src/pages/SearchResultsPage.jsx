import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { ref, onValue } from 'firebase/database';
import { database } from '../../../backend/firebaseConfig';
import NavbarComponent from '../components/NavbarComponent';
import FooterComponent from '../components/FooterComponent';
import { formatCurrency } from '../utils/formatCurrency';
const SearchResultsPage = () => {
 const [results, setResults] = useState([]);
 const [loading, setLoading] = useState(true);
 const [error, setError] = useState(null);
 const query = new URLSearchParams(useLocation().search).get('query');
 useEffect(() => {
   if (query) {
     const listingsRef = ref(database, 'listings');
     onValue(listingsRef, (snapshot) => {
       if (snapshot.exists()) {
         const listings = snapshot.val();
         const searchResults = Object.keys(listings).filter((key) => {
           const item = listings[key];
           return Object.values(item).some(value =>
             typeof value === 'string' && value.toLowerCase().includes(query.toLowerCase()));
         }).map(key => ({ id: key, ...listings[key] }));
         setResults(searchResults);
       } else {
         setResults([]);
       }
       setLoading(false);
     }, (error) => {
       console.error('Error fetching listings:', error);
       setError('Failed to load listings.');
       setLoading(false);
     });
   }
 }, [query]);
 if (loading) return <p>Loading...</p>;
 if (error) return <p>{error}</p>;
 return (
<div>
<NavbarComponent />
<div className="container mt-4">
<h1>Search Results for "{query}"</h1>
<div className="row">
         {results.length > 0 ? (
           results.map((item) => (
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
<p>No results found.</p>
         )}
</div>
</div>
<FooterComponent />
</div>
 );
};
export default SearchResultsPage;