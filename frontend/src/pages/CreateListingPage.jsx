import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import NavbarComponent from '../components/NavbarComponent';
import { getDatabase, ref, push, set } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-database.js';
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-storage.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-auth.js';
import FooterComponent from "../components/FooterComponent.jsx";

const CreateListingPage = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [location, setLocation] = useState('');
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [condition, setCondition] = useState('New');
  const [images, setImages] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Function to handle location autocomplete from Nominatim
  const handleLocationInput = async (e) => {
    const query = e.target.value;
    setLocation(query);

    if (query.length > 2) { // Start suggesting after 3 characters
      try {
        const response = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${query}&addressdetails=1&limit=5`
        );
        const data = await response.json();
        setLocationSuggestions(data); // Store suggestions in state
      } catch (error) {
        console.error('Error fetching location suggestions:', error);
      }
    } else {
      setLocationSuggestions([]); // Clear suggestions if query is too short
    }
  };

  const handleSelectLocation = (place) => {
    setLocation(place.display_name); // Set the selected location
    setLocationSuggestions([]); // Clear suggestions
  };

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    setImages(files);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const auth = getAuth();
    const user = auth.currentUser;

    if (!user) {
      navigate('/login');
      return;
    }

    const userId = user.uid;
    const database = getDatabase();
    const storage = getStorage();

    try {
      // Upload images to Firebase Storage and get the URLs
      const imageUrls = await Promise.all(images.map(async (image) => {
        const imageRef = storageRef(storage, `images/${userId}/${image.name}`);
        await uploadBytes(imageRef, image);
        const url = await getDownloadURL(imageRef);
        return url;
      }));

      // Create a new listing with an empty messages section
      const newListingRef = push(ref(database, 'listings'));
      await set(newListingRef, {
        title,
        description,
        price,
        location,
        condition,
        status: 'Available',
        date: new Date().toISOString(),
        userId,
        images: imageUrls,
        messages: {} // Placeholder for messages
      });

      navigate('/sell');
    } catch (error) {
      console.error('Error creating listing:', error);
      setError('Failed to create listing.');
    } finally {
      setLoading(false);
    }
  };

  return (
      <div>
        <NavbarComponent />
        <div className="container mt-4">
          <h1>Create Listing</h1>
          {error && <p className="text-danger">{error}</p>}
          {loading && <p>Loading...</p>}
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label">Title</label>
              <input
                  type="text"
                  className="form-control"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Description</label>
              <textarea
                  className="form-control"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Price</label>
              <input
                  type="number"
                  className="form-control"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Location</label>
              <input
                  type="text"
                  className="form-control"
                  value={location}
                  onChange={handleLocationInput} // Call handleLocationInput on change
                  required
                  placeholder="Type to search location..."
              />
              {/* Display location suggestions */}
              {locationSuggestions.length > 0 && (
                  <ul className="list-group">
                    {locationSuggestions.map((place) => (
                        <li
                            key={place.place_id}
                            className="list-group-item"
                            onClick={() => handleSelectLocation(place)} // Select location on click
                            style={{ cursor: 'pointer' }}
                        >
                          {place.display_name}
                        </li>
                    ))}
                  </ul>
              )}
            </div>
            <div className="mb-3">
              <label className="form-label">Condition</label>
              <select
                  className="form-select"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  required
              >
                <option value="New">New</option>
                <option value="Used - Like New">Used - Like New</option>
                <option value="Used - Good">Used - Good</option>
                <option value="Used - Fair">Used - Fair</option>
              </select>
            </div>
            <div className="mb-3">
              <label className="form-label">Images</label>
              <input
                  type="file"
                  className="form-control"
                  multiple
                  onChange={handleImageUpload}
                  required
              />
            </div>
            <button type="submit" className="btn btn-primary">Create Listing</button>
          </form>
        </div>
        <FooterComponent />
      </div>
  );
};

export default CreateListingPage;
