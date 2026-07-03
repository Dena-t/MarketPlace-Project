import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import NavbarComponent from '../components/NavbarComponent';
import { getDatabase, ref, get, update } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-database.js';
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-storage.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-auth.js';
import FooterComponent from "../components/FooterComponent.jsx";

const EditListingPage = () => {
  const { itemId } = useParams();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [location, setLocation] = useState('');
  const [locationSuggestions, setLocationSuggestions] = useState([]); // Store location suggestions
  const [condition, setCondition] = useState('New');
  const [status, setStatus] = useState('Available');
  const [images, setImages] = useState([]);
  const [imageUrls, setImageUrls] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const auth = getAuth();
  const database = getDatabase();
  const storage = getStorage();

  useEffect(() => {
    const fetchListing = async () => {
      const user = auth.currentUser;
      if (!user) {
        navigate('/login');
        return;
      }

      try {
        const listingRef = ref(database, `listings/${itemId}`);
        const snapshot = await get(listingRef);
        if (snapshot.exists()) {
          const data = snapshot.val();
          if (data.userId === user.uid) {
            setTitle(data.title);
            setDescription(data.description);
            setPrice(data.price);
            setLocation(data.location);
            setCondition(data.condition);
            setStatus(data.status);
            setExistingImages(data.images);
            setImageUrls(data.images);
          } else {
            navigate('/not-authorized');
          }
        } else {
          setError('Listing not found.');
        }
      } catch (error) {
        console.error('Error fetching listing:', error);
        setError('Failed to load listing.');
      } finally {
        setLoading(false);
      }
    };

    fetchListing();
  }, [itemId, navigate, auth, database]);

  const handleLocationInput = async (e) => {
    const query = e.target.value;
    setLocation(query);

    if (query.length > 2) {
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

    const user = auth.currentUser;
    if (!user) {
      navigate('/login');
      return;
    }

    try {
      const updatedImageUrls = await Promise.all(images.map(async (image) => {
        const imageRef = storageRef(storage, `images/${user.uid}/${image.name}`);
        await uploadBytes(imageRef, image);
        const url = await getDownloadURL(imageRef);
        return url;
      }));

      const newImageUrls = [...existingImages, ...updatedImageUrls];
      const listingRef = ref(database, `listings/${itemId}`);
      await update(listingRef, {
        title,
        description,
        price,
        location,
        condition,
        status,
        images: newImageUrls
      });

      navigate('/sell');
    } catch (error) {
      console.error('Error updating listing:', error);
      setError('Failed to update listing.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <p>Loading...</p>;
  if (error) return <p className="text-danger">{error}</p>;

  return (
      <div>
        <NavbarComponent />
        <div className="container mt-4">
          <h1>Edit Listing</h1>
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
                  onChange={handleLocationInput} // Use handleLocationInput for location search
                  required
                  placeholder="Type to search location..."
              />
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
              <label className="form-label">Status</label>
              <select
                  className="form-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  required
              >
                <option value="Available">Available</option>
                <option value="Pending">Pending</option>
                <option value="Sold">Sold</option>
              </select>
            </div>
            <div className="mb-3">
              <label className="form-label">Images</label>
              <input
                  type="file"
                  className="form-control"
                  multiple
                  onChange={handleImageUpload}
              />
              <div className="mt-3">
                <p><strong>Existing Images:</strong></p>
                {existingImages.map((url, index) => (
                    <img key={index} src={url} alt={`existing-img-${index}`} style={{ width: '100px', height: '100px', margin: '5px' }} />
                ))}
              </div>
            </div>
            <button type="submit" className="btn btn-primary">Update Listing</button>
          </form>
        </div>
        <FooterComponent />
      </div>
  );
};

export default EditListingPage;
