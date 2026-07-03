import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import NavbarComponent from '../components/NavbarComponent';
import { daysAgo } from '../utils/dateUtils';
import { formatCurrency } from '../utils/formatCurrency';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-auth.js';
import { ref, get, remove, push, set, onValue, update } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-database.js';
import { database } from '../../../backend/firebaseConfig';
import { Modal, Button } from 'react-bootstrap';
import FooterComponent from "../components/FooterComponent.jsx";

const ItemPage = () => {
  const { itemId } = useParams();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [userNames, setUserNames] = useState({}); // Store user names by their uid
  const [views, setViews] = useState(0); // Track views

  const navigate = useNavigate();
  const auth = getAuth();

  useEffect(() => {
    const fetchCurrentUserId = () => {
      const user = auth.currentUser;
      if (user) {
        setCurrentUserId(user.uid);
      } else {
        navigate('/login');
      }
    };

    fetchCurrentUserId();

    const fetchItem = async () => {
      try {
        const itemRef = ref(database, `listings/${itemId}`);
        const snapshot = await get(itemRef);
        if (snapshot.exists()) {
          const itemData = snapshot.val();
          setItem(itemData);

          // Increment the view count
          incrementViewCount(itemRef, itemData.views || 0);
        } else {
          setError('Item not found.');
        }
      } catch (error) {
        console.error('Error fetching item data:', error);
        setError('Failed to load item.');
      } finally {
        setLoading(false);
      }
    };

    fetchItem();
  }, [itemId, navigate, auth]);

  // Function to increment view count
  const incrementViewCount = async (itemRef, currentViews) => {
    try {
      const newViewCount = currentViews + 1;
      await update(itemRef, { views: newViewCount });
      setViews(newViewCount); // Update the state to reflect the view count
    } catch (error) {
      console.error('Error updating view count:', error);
    }
  };

  const fetchMessages = () => {
    const user = auth.currentUser;
    const buyerId = user.uid;

    const messagesRef = ref(database, `listings/${itemId}/conversations/${buyerId}/messages`);
    onValue(messagesRef, async (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const messagesArray = Object.keys(data).map((key) => ({
          id: key,
          ...data[key],
        }));

        const usersToFetch = new Set(messagesArray.map((msg) => msg.senderId));
        const fetchedNames = {};

        for (let userId of usersToFetch) {
          const userRef = ref(database, `users/${userId}/firstName`);
          const userSnapshot = await get(userRef);
          if (userSnapshot.exists()) {
            fetchedNames[userId] = userSnapshot.val();
          }
        }

        setUserNames((prevNames) => ({ ...prevNames, ...fetchedNames }));
        setMessages(messagesArray);
      } else {
        setMessages([]);
      }
    });
  };

  const sendMessage = async () => {
    if (newMessage.trim() === '') return; // Prevent sending empty messages

    try {
      const user = auth.currentUser;
      const buyerId = user.uid;

      // Check if the listing still exists before sending the message
      const listingRef = ref(database, `listings/${itemId}`);
      const listingSnapshot = await get(listingRef);

      if (!listingSnapshot.exists()) {
        alert('This listing no longer exists. You cannot send a message.');

        setNewMessage('');
        return; // Stop the function if the listing doesn't exist
      }

      // Proceed with sending the message if the listing exists
      const messagesRef = ref(database, `listings/${itemId}/conversations/${buyerId}/messages`);
      const newMessageRef = push(messagesRef); // Create a new unique message entry
      const timestamp = Date.now();

      await set(newMessageRef, {
        senderId: buyerId,
        message: newMessage,
        timestamp,
      });

      setNewMessage(''); // Clear the input after sending
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };


  // Update lastReadTimestamp when opening a conversation
  const handleContactClick = async () => {
    try {
      // Check if the listing still exists before allowing the user to contact
      const listingRef = ref(database, `listings/${itemId}`);
      const listingSnapshot = await get(listingRef);

      if (!listingSnapshot.exists()) {
        alert('This listing no longer exists. You cannot contact the seller.');
        navigate('/buy'); // Redirect the user to the Buy page if the listing is deleted
        return;
      }

      setShowModal(true); // Open the modal if the listing exists
      fetchMessages(); // Fetch messages when opening the modal

      const user = auth.currentUser;
      if (user) {
        const buyerId = user.uid;
        const conversationRef = ref(database, `listings/${itemId}/conversations/${buyerId}/lastReadTimestamp`);
        await set(conversationRef, Date.now());
      }
    } catch (error) {
      console.error('Error checking listing existence:', error);
    }
  };


  const handleCloseModal = async () => {
    setShowModal(false); // Close the modal

    try {
      // Check if the listing still exists
      const listingRef = ref(database, `listings/${itemId}`);
      const snapshot = await get(listingRef);

      if (!snapshot.exists()) {
        // If the listing no longer exists, redirect to the BuyPage
        navigate('/buy');
      }
    } catch (error) {
      console.error('Error checking listing existence:', error);
    }
  };

  const handleDeleteListing = async () => {
    const listingRef = ref(database, `listings/${itemId}`);

    try {
      await remove(listingRef);
      navigate('/sell'); // After deletion, navigate to the 'sell' page
    } catch (error) {
      console.error('Error deleting listing:', error);
      setError('Failed to delete listing.');
    }
  };

  if (loading) return <p>Loading...</p>;
  if (error) return <p className="text-danger">{error}</p>;

  const isOwner = item && currentUserId === item.userId;

  return (
      <div>
        <NavbarComponent />
        <div className="container mt-4">
          {item ? (
              <div>
                <h1>{item.title}</h1>
                <div className="row">
                  <div className="col-md-8">
                    {item.images && item.images.length > 0 ? (
                        <div id="itemImagesCarousel" className="carousel slide" data-bs-ride="carousel">
                          <div className="carousel-inner">
                            {item.images.map((image, index) => (
                                <div key={index} className={`carousel-item ${index === 0 ? 'active' : ''}`}>
                                  <img src={image} className="d-block w-100" alt={item.title} />
                                </div>
                            ))}
                          </div>
                        </div>
                    ) : (
                        <div
                            style={{ height: '400px', backgroundColor: '#f0f0f0' }}
                            className="d-flex align-items-center justify-content-center"
                        >
                          <p className="text-center text-muted mb-0">No Image Available</p>
                        </div>
                    )}
                  </div>
                  <div className="col-md-4">
                    <h3>{formatCurrency(item.price)}</h3>
                    <p>{item.description}</p>
                    <p><strong>Location:</strong> {item.location}</p>
                    <p><strong>Condition:</strong> {item.condition}</p>
                    <p><strong>Status:</strong> {item.status}</p>
                    <p><strong>Posted:</strong> {daysAgo(item.date)} days ago</p>
                    <p><strong>Views:</strong> {views}</p> {/* Display the view count */}

                    {isOwner ? (
                        <div>
                          <button className="btn btn-primary" onClick={() => navigate(`/edit-listing/${itemId}`)}>
                            Edit Listing
                          </button>
                          <button className="btn btn-danger" onClick={handleDeleteListing}>
                            Delete Listing
                          </button>
                        </div>
                    ) : (
                        <button className="btn btn-secondary" onClick={handleContactClick}>
                          Contact
                        </button>
                    )}
                  </div>
                </div>
              </div>
          ) : (
              <p>Item not found.</p>
          )}
        </div>
        <FooterComponent />

        {/* Modal for Messaging */}
        <Modal show={showModal} onHide={handleCloseModal}>
          <Modal.Header closeButton>
            <Modal.Title>Conversation</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <div className="messages-list">
              {messages.length > 0 ? (
                  messages.map((msg) => (
                      <div key={msg.id} className={msg.senderId === currentUserId ? 'message-sent' : 'message-received'}>
                        <p><strong>{userNames[msg.senderId] || 'Unknown'}:</strong> {msg.message}</p>
                      </div>
                  ))
              ) : (
                  <p>No messages yet.</p>
              )}
            </div>
            <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message"
                className="form-control my-2"
            />
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={handleCloseModal}>
              Close
            </Button>
            <Button variant="primary" onClick={sendMessage}>
              Send Message
            </Button>
          </Modal.Footer>
        </Modal>
      </div>
  );
};

export default ItemPage;
