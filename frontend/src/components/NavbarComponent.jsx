import React from 'react';
import { Link,useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';

import { getAuth } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-auth.js';
import { ref, onValue, set } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-database.js';
import { database } from '../../../backend/firebaseConfig';


function NavbarComponent() {
    const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
    const [notifications, setNotifications] = useState([]); // To store listings with unread messages
   const [searchQuery, setSearchQuery] = useState('');
   const navigate = useNavigate();


  const auth = getAuth();
  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim() !== '') {
      navigate(`/search?query=${encodeURIComponent(searchQuery)}`);
    }
  };

  useEffect(() => {
    // Listen for authentication state changes and run check for new messages
        const unsubscribe = auth.onAuthStateChanged((currentUser) => {
            if (currentUser) {
                console.log("User logged in, fetching messages for userId:", currentUser.uid);
                checkForNewMessages(currentUser.uid);  // Only call this if currentUser is valid
            } else {
                console.log("No user logged in.");
            }
        });

        return () => unsubscribe();
    }, [auth]);

    // Function to update the lastReadTimestamp when user reads messages
    const updateLastReadTimestamp = (listingId, userId) => {
        const lastReadTimestampRef = ref(database, `listings/${listingId}/conversations/${userId}/lastReadTimestamp`);
        const timestamp = Date.now(); // This returns a number (Unix timestamp)

        set(lastReadTimestampRef, timestamp)  // Save as a number, not an object
            .then(() => {
                console.log("Last read timestamp updated:", timestamp);
            })
            .catch((error) => {
                console.error("Error updating last read timestamp:", error);
            });
    };

    const checkForNewMessages = (userId) => {
        console.log("Fetching listings for userId:", userId);
        const listingsRef = ref(database, 'listings');

        onValue(listingsRef, (snapshot) => {
            if (snapshot.exists()) {
                const listingsData = snapshot.val();
                console.log("Fetched listings data:", listingsData);  // Debugging log
                let totalUnreadMessages = 0;
                const notificationsArray = [];

                Object.entries(listingsData).forEach(([listingId, listing]) => {
                    const conversations = listing.conversations || {};
                    const isSeller = listing.userId === userId;
                    const isBuyer = Object.hasOwn(conversations, userId);

                    if (isSeller || isBuyer) {
                        const messages = conversations[userId]?.messages || {};
                        const lastRead = conversations[userId]?.lastReadTimestamp || 0;  // Ensure this is a number

                        // Debugging logs for timestamp values
                        console.log(`Listing: ${listing.title}, Last Read (as timestamp):`, lastRead, "Messages:", messages);

                        if (messages && userId) {
                            const unreadMessages = Object.values(messages).filter(
                                (msg) => {
                                    console.log(`Message timestamp: ${msg.timestamp}, lastRead: ${lastRead}`);
                                    return msg.timestamp > lastRead && msg.senderId !== userId;
                                }
                            ).length;

                            console.log(`Listing: ${listing.title}, Unread Messages Count: ${unreadMessages}`);

                            if (unreadMessages > 0) {
                                notificationsArray.push({
                                    listingId: listingId,
                                    listingName: listing.title,
                                    messageCount: unreadMessages,
                                });
                                totalUnreadMessages += unreadMessages;
                            }
                        }
                    }
                });

                setUnreadMessagesCount(totalUnreadMessages);
                setNotifications(notificationsArray);
                console.log("Total unread messages:", totalUnreadMessages, "Notifications:", notificationsArray);
            } else {
                console.log("No listings found.");
            }
        });
    };

    // Add an onClick handler to update lastReadTimestamp when the user views the listing
    const handleViewListing = (listingId) => {
        const currentUser = auth.currentUser;

        // Ensure that the user is authenticated before updating the lastReadTimestamp and navigating to the listing
        if (currentUser) {
            updateLastReadTimestamp(listingId, currentUser.uid); // Update the timestamp
            navigate(`/listing-details/${listingId}`); // Navigate to the listing details page
        } else {
            console.log("No user logged in, redirecting to login.");
            navigate('/login'); // Redirect to login page if no user is authenticated
        }
    };

    return (
 <nav className="navbar navbar-expand-lg navbar-dark bg-dark">
 <div className="container">
 <Link className="navbar-brand" to="/">AnythingMart</Link>
 <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav" aria-controls="navbarNav" aria-expanded="false" aria-label="Toggle navigation">
 <span className="navbar-toggler-icon"></span>
 </button>
 <div className="collapse navbar-collapse" id="navbarNav">
 <ul className="navbar-nav ms-auto">
 <li className="nav-item">
 <Link className="nav-link" to="/buy">Buy</Link>
 </li>
 <li className="nav-item">
 <Link className="nav-link" to="/sell">Sell</Link>
 </li>
 <li className="nav-item">
<form className="d-flex" onSubmit={handleSearch}>
<input
                 className="form-control me-2"
                 type="search"
                 placeholder="Search"
                 aria-label="Search"
                 value={searchQuery}
                 onChange={(e) => setSearchQuery(e.target.value)}
               />
<button className="btn btn-outline-success" type="submit">Search</button>
</form>
</li>
 <li className="nav-item dropdown">
 <a className="nav-link dropdown-toggle" href="#" id="accountDropdown" role="button" data-bs-toggle="dropdown" aria-expanded="false">
                Account
 </a>
 <ul className="dropdown-menu" aria-labelledby="accountDropdown">
 <li><Link className="dropdown-item" to="/manage-account">Manage Account</Link></li>
 <li><hr className="dropdown-divider" /></li>
 <li><Link className="dropdown-item" to="/logout">Logout</Link></li>
 </ul>
 </li>
     <li className="nav-item dropdown">
         <a className="nav-link position-relative dropdown-toggle" href="#" id="notificationDropdown" role="button"
            data-bs-toggle="dropdown" aria-expanded="false">
             <i className={`bi bi-bell ${unreadMessagesCount > 0 ? 'text-danger' : ''}`}></i> {/* Make the bell red if there are unread messages */}
             {unreadMessagesCount > 0 && (
                 <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                    {unreadMessagesCount}
                     <span className="visually-hidden">unread messages</span>
                  </span>
             )}
         </a>
         <ul className="dropdown-menu dropdown-menu-end" aria-labelledby="notificationDropdown">
             {notifications.length > 0 ? (
                 notifications.map((notification, index) => (
                     <li key={index}>
        <span
            className="dropdown-item"
            onClick={() => handleViewListing(notification.listingId)} // Handle navigation here
        >
          {notification.messageCount} new message(s) for &quot;{notification.listingName}&quot;
        </span>
                     </li>
                 ))
             ) : (
                 <li>
                     <span className="dropdown-item-text">No new messages</span>
                 </li>
             )}
         </ul>


     </li>
 </ul>
 </div>
 </div>
 </nav>
  );
}

export default NavbarComponent;

//   const [newMessagesCount, setNewMessagesCount] = useState(0);
//     const auth = getAuth();
//     useEffect(() => {
//       const user = auth.currentUser;
//       if (user) {
//         const userId = user.uid;
//         const listingsRef = ref(database, 'listings');
//         onValue(listingsRef, (snapshot) => {
//           if (snapshot.exists()) {
//             const listingsData = snapshot.val();
//             let totalNewMessages = 0;
//             Object.keys(listingsData).forEach((key) => {
//               if (listingsData[key].userId === userId) {
//                 const conversations = listingsData[key].conversations || {};
//                 Object.values(conversations).forEach((conversation) => {
//                   const messages = conversation.messages || {};
//                   const lastReadTimestamp = listingsData[key].lastReadTimestamp || 0;
//                   totalNewMessages += Object.values(messages).filter(
//                     (msg) => msg.timestamp > lastReadTimestamp && msg.senderId !== userId
//                   ).length;
//                 });
//               }
//             });
//             setNewMessagesCount(totalNewMessages);
//           }
//         });
//       }
//     }, [auth]);

//     return (
//       <nav className="navbar navbar-expand-lg navbar-dark bg-dark">
//       <div className="container">
//       <Link className="navbar-brand" to="/">AnythingMart</Link>
//       <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav" aria-controls="navbarNav" aria-expanded="false" aria-label="Toggle navigation">
//       <span className="navbar-toggler-icon"></span>
//       </button>
//       <div className="collapse navbar-collapse" id="navbarNav">
//       <ul className="navbar-nav ms-auto">
//       <li className="nav-item">
//       <Link className="nav-link" to="/buy">Buy</Link>
//       </li>
//       <li className="nav-item">
//       <Link className="nav-link" to="/sell">Sell</Link>
//       </li>
//       <li className="nav-item dropdown">
//       <a className="nav-link dropdown-toggle" href="#" id="accountDropdown" role="button" data-bs-toggle="dropdown" aria-expanded="false">
//                         Account
//       </a>
//       <ul className="dropdown-menu" aria-labelledby="accountDropdown">
//       <li><Link className="dropdown-item" to="/manage-account">Manage Account</Link></li>
//       <li><hr className="dropdown-divider" /></li>
//       <li><Link className="dropdown-item" to="/logout">Logout</Link></li>
//       </ul>
//       </li>
//       <li className="nav-item">
//       <a className="nav-link position-relative" href="#">
//       <i className="bi bi-bell"></i> {/* Bootstrap Icon for the bell */}
//                         {newMessagesCount > 0 && (
//       <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
//                             {newMessagesCount}
//       <span className="visually-hidden">unread messages</span>
//       </span>
//                         )}
//       </a>
//       </li>
//       </ul>
//       </div>
//       </div>
//       </nav>
//           );
//         }
//         export default NavbarComponent;