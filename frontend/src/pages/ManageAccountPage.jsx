import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-auth.js';
import { getDatabase, ref, get, remove, onValue, push, set } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-database.js';
import NavbarComponent from '../components/NavbarComponent';
import { Modal, Button } from 'react-bootstrap';
import FooterComponent from "../components/FooterComponent.jsx";

const ManageAccountPage = () => {
  const [profile, setProfile] = useState({});
  const [isEditing, setIsEditing] = useState(false);
  const [listings, setListings] = useState([]);
  const [buyers, setBuyers] = useState([]); // List of buyers for a listing
  const [selectedBuyerId, setSelectedBuyerId] = useState(null); // Track the selected buyer ID
  const [messages, setMessages] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedListingId, setSelectedListingId] = useState(null); // Track the listing ID being viewed
  const [selectedListingTitle, setSelectedListingTitle] = useState(null); // Track the listing title being displayed
  const [replyMessage, setReplyMessage] = useState(''); // For storing the seller's reply
  const navigate = useNavigate();
  const auth = getAuth();
  const database = getDatabase();
  const [newMessagesStatus, setNewMessagesStatus] = useState({});  // To track new messages status

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) {
      navigate('/login');
      return;
    }

    fetchListings();

    const userId = user.uid;
    const userRef = ref(database, `users/${userId}`);

    // Fetch user profile
    get(userRef)
        .then(snapshot => {
          if (snapshot.exists()) {
            const userData = snapshot.val();
            userData.registeredDate = new Date(userData.registeredDate).toLocaleDateString();
            setProfile(userData);
          } else {
            console.log('No data available');
          }
        })
        .catch(error => console.error('Error fetching profile:', error));
  }, [auth, database, navigate]);

  // Define the missing fetchListings function
  const fetchListings = async () => {
    const user = auth.currentUser;
    if (!user) {
      navigate('/login');
      return;
    }

    const userId = user.uid;
    const listingsRef = ref(database, 'listings');

    try {
      const snapshot = await get(listingsRef);
      if (snapshot.exists()) {
        const listingsData = snapshot.val();
        const userListings = Object.keys(listingsData)
            .filter((key) => listingsData[key].userId === userId)
            .map((key) => ({
              id: key,
              ...listingsData[key],
            }));
        setListings(userListings);

        // Check for new messages
        checkForNewMessages(userListings);
      } else {
        setListings([]);
      }
    } catch (error) {
      console.error('Error fetching listings:', error);
    }
  };

  const checkForNewMessages = (userListings) => {
    userListings.forEach((listing) => {
      const conversationsRef = ref(database, `listings/${listing.id}/conversations`);
      onValue(conversationsRef, async (snapshot) => {
        if (snapshot.exists()) {
          const conversations = snapshot.val();
          const newMessageBuyers = [];
          const buyerNames = {};

          for (const buyerId of Object.keys(conversations)) {
            const messages = conversations[buyerId]?.messages || {};
            const lastReadTimestamp = conversations[buyerId]?.lastReadTimestamp || 0; // Use buyer's lastReadTimestamp

            // Safeguard: Check if messages exist before processing
            const hasMessages = messages && Object.keys(messages).length > 0;
            if (hasMessages) {
              const hasNewMessages = Object.keys(messages).some(
                  (msgId) => messages[msgId].timestamp > lastReadTimestamp &&
                      messages[msgId].senderId !== auth.currentUser.uid
              );

              if (hasNewMessages) {
                newMessageBuyers.push(buyerId);
                const name = await fetchBuyerName(buyerId);
                buyerNames[buyerId] = name;
              }
            }
          }

          setNewMessagesStatus((prev) => ({
            ...prev,
            [listing.id]: {
              buyers: newMessageBuyers,
              buyerNames,
            },
          }));
        }
      });
    });
  };



  const handleDeleteListing = (listingId) => {
    const listingRef = ref(database, `listings/${listingId}`);
    remove(listingRef)
        .then(() => {
          setListings(listings.filter(listing => listing.id !== listingId));
        })
        .catch(error => console.error('Error deleting listing:', error));
  };

  const handleViewMessages = async (listingId, listingTitle) => {
    const conversationsRef = ref(database, `listings/${listingId}/conversations`);
    const user = auth.currentUser;

    if (user) {
      const userId = user.uid;

      // Fetch conversations for the listing
      const snapshot = await get(conversationsRef);
      if (snapshot.exists()) {
        const conversationsData = snapshot.val();
        const buyerList = await Promise.all(
            Object.keys(conversationsData)
                .filter(buyerId => buyerId !== userId) // Exclude the current user from buyers list
                .map(async (buyerId) => ({
                  buyerId,
                  buyerName: await fetchBuyerName(buyerId),
                }))
        );

        setBuyers(buyerList);

        // Automatically select the first buyer if available
        if (buyerList.length > 0) {
          const firstBuyerId = buyerList[0].buyerId;
          setSelectedBuyerId(firstBuyerId);
          fetchMessages(listingId, firstBuyerId);

          // Update lastReadTimestamp for the current buyer
          const lastReadTimestampRef = ref(database, `listings/${listingId}/conversations/${firstBuyerId}/lastReadTimestamp`);
          await set(lastReadTimestampRef, Date.now());
        } else {
          setMessages([]); // Clear messages if no buyers are found
        }
      } else {
        setBuyers([]);
        setMessages([]);
      }

      setSelectedListingId(listingId);
      setSelectedListingTitle(listingTitle);
      setShowModal(true);

      // Clear the new message status for this listing
      setNewMessagesStatus((prev) => ({
        ...prev,
        [listingId]: { buyers: [], buyerNames: {} },
      }));
    }
  };



  const fetchBuyerName = async (buyerId) => {
    const userRef = ref(database, `users/${buyerId}/firstName`);
    const snapshot = await get(userRef);
    return snapshot.exists() ? snapshot.val() : 'Unknown';
  };

  const fetchMessages = (listingId, buyerId) => {
    const messagesRef = ref(database, `listings/${listingId}/conversations/${buyerId}/messages`);
    onValue(messagesRef, async (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const messagesArray = Object.keys(data).map((key) => ({
          id: key,
          ...data[key],
        }));

        const fetchedNames = {};
        await Promise.all(
            messagesArray.map(async (msg) => {
              const senderRef = ref(database, `users/${msg.senderId}/firstName`);
              const senderSnapshot = await get(senderRef);
              fetchedNames[msg.senderId] = senderSnapshot.exists() ? senderSnapshot.val() : 'Unknown';
            })
        );

        const messagesWithNames = messagesArray.map((msg) => ({
          ...msg,
          senderName: fetchedNames[msg.senderId],
        }));

        setMessages(messagesWithNames);
      } else {
        setMessages([]);
      }
    });
  };

  const handleBuyerSelection = (buyerId) => {
    if (buyerId !== selectedBuyerId) {
      setSelectedBuyerId(buyerId);
      fetchMessages(selectedListingId, buyerId);
    }
  };

  const sendMessage = async () => {
    if (replyMessage.trim() === '') return;

    try {
      const messagesRef = ref(database, `listings/${selectedListingId}/conversations/${selectedBuyerId}/messages`);
      const newMessageRef = push(messagesRef);
      const timestamp = Date.now();

      const user = auth.currentUser;
      if (user) {
        await set(newMessageRef, {
          senderId: user.uid,
          message: replyMessage,
          timestamp,
        });

        setMessages((prevMessages) => [
          ...prevMessages,
          {
            id: newMessageRef.key,
            senderId: user.uid,
            message: replyMessage,
            timestamp,
            senderName: 'You',
          },
        ]);

        setReplyMessage('');
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    fetchListings();
  };

  return (
      <div>
        <NavbarComponent />
        <div className="container mt-4">
          <h1>Manage Account</h1>
          <div className="table-responsive">
            <table className="table">
              <tbody>
              <tr>
                <td>First Name</td>
                <td>{isEditing ? <input type="text" name="firstName" value={profile.firstName} onChange={(e) => setProfile({ ...profile, firstName: e.target.value })} className="form-control" /> : profile.firstName}</td>
              </tr>
              <tr>
                <td>Last Name</td>
                <td>{isEditing ? <input type="text" name="lastName" value={profile.lastName} onChange={(e) => setProfile({ ...profile, lastName: e.target.value })} className="form-control" /> : profile.lastName}</td>
              </tr>
              <tr>
                <td>Phone Number</td>
                <td>{isEditing ? <input type="text" name="phoneNumber" value={profile.phoneNumber} onChange={(e) => setProfile({ ...profile, phoneNumber: e.target.value })} className="form-control" /> : profile.phoneNumber}</td>
              </tr>
              <tr>
                <td>Email</td>
                <td>{profile.email}</td>
              </tr>
              </tbody>
            </table>
          </div>
          {isEditing ? (
              <button className="btn btn-primary" onClick={() => setIsEditing(false)}>Save</button>
          ) : (
              <button className="btn btn-secondary" onClick={() => setIsEditing(true)}>Edit</button>
          )}

          <h2 className="mt-4">My Listings</h2>
          {listings.length > 0 ? (
              <div className="table-responsive">
                <table className="table">
                  <thead>
                  <tr>
                    <th>Title</th>
                    <th>Description</th>
                    <th>Price</th>
                    <th>Actions</th>
                  </tr>
                  </thead>
                  <tbody>
                  {listings.map((listing) => {
                    const messageInfo = newMessagesStatus[listing.id] || { buyers: [], buyerNames: {} };
                    const { buyers, buyerNames } = messageInfo;
                    return (
                        <tr key={listing.id}>
                          <td>
                            <Link to={`/listing-details/${listing.id}`}>{listing.title}</Link>
                            {buyers.length === 1 && (
                                <span className="badge bg-warning ms-2">New message from {buyerNames[buyers[0]] || 'Buyer'}</span>
                            )}
                            {buyers.length > 1 && (
                                <span className="badge bg-warning ms-2">New messages from {buyers.length} buyers</span>
                            )}
                          </td>
                          <td>{listing.description}</td>
                          <td>{listing.price}</td>
                          <td>
                            <button className="btn btn-danger" onClick={() => handleDeleteListing(listing.id)}>Delete</button>
                            <button className="btn btn-info ms-2" onClick={() => handleViewMessages(listing.id, listing.title)}>View Messages</button>
                          </td>
                        </tr>
                    );
                  })}
                  </tbody>
                </table>
              </div>
          ) : (
              <p>No listings available.</p>
          )}
        </div>
        <FooterComponent />

        <Modal show={showModal} onHide={handleCloseModal}>
          <Modal.Header closeButton>
            <Modal.Title>Messages for {selectedListingTitle}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <div>
              <label>Select Buyer:</label>
              <select className="form-select" onChange={(e) => handleBuyerSelection(e.target.value)} value={selectedBuyerId}>
                {buyers.map((buyer) => (
                    <option key={buyer.buyerId} value={buyer.buyerId}>{buyer.buyerName}</option>
                ))}
              </select>
            </div>

            <div className="messages-list mt-3">
              {messages.length > 0 ? (
                  messages.map((msg) => (
                      <div key={msg.id} className={msg.senderId === auth.currentUser.uid ? 'message-sent' : 'message-received'}>
                        <p><strong>{msg.senderName || 'Unknown'}:</strong> {msg.message}</p>
                      </div>
                  ))
              ) : (
                  <p>No messages for this buyer.</p>
              )}
            </div>

            <div className="mt-3">
              <input
                  type="text"
                  className="form-control"
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  placeholder="Type your reply"
              />
            </div>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={handleCloseModal}>Close</Button>
            <Button variant="primary" onClick={sendMessage}>Send Message</Button>
          </Modal.Footer>
        </Modal>
      </div>
  );
};

export default ManageAccountPage;
