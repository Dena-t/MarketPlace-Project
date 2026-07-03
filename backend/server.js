const express = require('express');
const cors = require('cors');
const firebaseAdmin = require('firebase-admin');
const { initializeApp } = require('firebase/app');
const { getFirestore } = require('firebase-admin/firestore');//changed from firebase to firebase-admin

const { getStorage } = require('firebase-admin/storage');

const { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } = require('firebase/auth');
const serviceAccount = require('./firebase-adminsdk.json');

const multer = require('multer');
const { v4: uuidv4 } = require('uuid'); // To generate unique IDs for images

// Initialize Firebase Admin SDK
firebaseAdmin.initializeApp({
 credential: firebaseAdmin.credential.cert(serviceAccount),
 storageBucket: "integrationlm.appspot.com" // Add your Firebase Storage bucket here
});
// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyCxFcQ6vJodZQEdXVFjlrmNyoHXomULeno",
  authDomain: "integrationlm.firebaseapp.com",
  databaseURL: "https://integrationlm-default-rtdb.firebaseio.com",
  projectId: "integrationlm",
  storageBucket: "integrationlm.appspot.com",
  messagingSenderId: "926764714414",
  appId: "1:926764714414:web:aec0690f23d77d4a3ca03f",
  measurementId: "G-E6QY45TZYG"
};
// Initialize Firebase App
const firebaseApp = initializeApp(firebaseConfig);
//const db = getFirestore(firebaseApp);
const db = getFirestore();
db.settings({ ignoreUndefinedProperties: true }); 
const auth = getAuth(firebaseApp);
const app = express();
const PORT = 5000;
app.use(cors());
app.use(express.json());

const upload = multer({ storage: multer.memoryStorage() }); // Configure Multer to use memory storage
const storage = firebaseAdmin.storage().bucket(); //  initialize Firebase Storage 

// Register User
app.post('/register', async (req, res) => {
 const { email, password } = req.body;
 try {
   const userCredential = await createUserWithEmailAndPassword(auth, email, password);
   const userProfile = {
    email,
    registeredDate: new Date().toISOString()  };
    await db.collection('profiles').doc(userCredential.user.uid).set(userProfile);
   res.status(201).json(userCredential.user);
 } catch (error) {
   res.status(400).json({ message: error.message });
 }
});
// Login User
app.post('/login', async (req, res) => {
 const { email, password } = req.body;
 try {
   const userCredential = await signInWithEmailAndPassword(auth, email, password);
   const idToken = await userCredential.user.getIdToken();
   res.json({ token: idToken });
 } catch (error) {
   res.status(401).json({ message: error.message });
 }
});
// Middleware to verify Firebase ID token
async function verifyToken(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];

//  const token = req.headers.authorization;
 if (!token) {
   return res.status(403).send('Unauthorized');
 }
 try {
   const decodedToken = await firebaseAdmin.auth().verifyIdToken(token);
   req.user = decodedToken;
   next();
 } catch (error) {
   res.status(403).send('Unauthorized');
 }
}
// Add/Edit User Profile
app.post('/profile', verifyToken, async (req, res) => {
  const { name, address1, address2, city, postalCode, phoneNumber } = req.body;
  const userId = req.user.uid;
  try {
    const userProfile = {
      name,
      address1,
      address2,
      city,
      postalCode,
      phoneNumber,
      registeredDate: new Date().toISOString(),
      userId
    };
    await db.collection('profiles').doc(userId).set(userProfile, { merge: true });
    res.status(200).json(userProfile);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
 });
 // Get User Profile
app.get('/profile', verifyToken, async (req, res) => {
  const userId = req.user.uid;
  try {
    const profileDoc = await db.collection('profiles').doc(userId).get();
    if (!profileDoc.exists) {
      return res.status(404).send('Profile not found');
    }
    res.status(200).json(profileDoc.data());
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
 });
 
 
 
// Add Listing
app.post('/listings', verifyToken, upload.array('images'), async (req, res) => {
  const { title, description, price, location, condition, date, status } = req.body;
  const userId = req.user.uid;

  try {
    const imageUrls = await Promise.all(req.files.map(async (file) => {
      const blob = storage.file(`images/${uuidv4()}`);
      const blobStream = blob.createWriteStream({
        metadata: {
          contentType: file.mimetype
        }
      });

      blobStream.end(file.buffer);

      await new Promise((resolve, reject) => {
        blobStream.on('finish', resolve);
        blobStream.on('error', reject);
      });
      await blob.makePublic();

      const publicUrl = `https://storage.googleapis.com/${storage.name}/${blob.name}`;
      return publicUrl;
    }));

    const newListing = {
      title: title || '',
      description: description || '',
      price: parseFloat(price) || 0,
      location: location || '',
      condition: condition || 'New',
      date: date || new Date().toISOString(),
      status: status || 'Available',
      images: imageUrls,
      userId,
    };

    const docRef = await db.collection('listings').add(newListing);
    res.status(201).json({ id: docRef.id, ...newListing });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

 
// Edit Listing
app.put('/listings/:id', verifyToken, upload.array('images'), async (req, res) => {
  const { id } = req.params;
  const { title, description, price, location, condition, status } = req.body;
  const userId = req.user.uid;
  try {
    const listingRef = db.collection('listings').doc(id);
    const listing = await listingRef.get();
    if (!listing.exists) {
      return res.status(404).send('Listing not found');
    }
    if (listing.data().userId !== userId) {
      return res.status(403).send('Unauthorized');
    }
 
    const updatedListing = {
      title: title || listing.data().title,
      description: description || listing.data().description,
      price: parseFloat(price) || listing.data().price,
      location: location || listing.data().location,
      condition: condition || listing.data().condition,
      status: status || listing.data().status,
      images: req.files.length > 0 ? req.files.map(file => ({
        id: uuidv4(),
        buffer: file.buffer,
        mimetype: file.mimetype,
      })) : listing.data().images,
    };
    await listingRef.update(updatedListing);
   res.status(200).json(updatedListing);
 } catch (error) {
   res.status(400).json({ message: error.message });
 }
});

 // Delete Listing
 app.delete('/listings/:id', verifyToken, async (req, res) => {
  const { id } = req.params;
  const userId = req.user.uid;
  try {
    const listingRef = db.collection('listings').doc(id);
    const listing = await listingRef.get();
    if (!listing.exists) {
      return res.status(404).send('Listing not found');
    }
    if (listing.data().userId !== userId) {
      return res.status(403).send('Unauthorized');
    }
    await listingRef.delete();
    res.status(200).send('Listing deleted');
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
 });
 
 // Get All Listings
 app.get('/listings', async (req, res) => {
  try {
    const listingsSnapshot = await db.collection('listings').get();
    const listings = listingsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(listings);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
 });
 
 // Get Listings by User
 app.get('/my-listings', verifyToken, async (req, res) => {
  const userId = req.user.uid;
  try {
    const listingsSnapshot = await db.collection('listings').where('userId', '==', userId).get();
    const listings = listingsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.status(200).json(listings);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
 });
 


 // Get Listing by ID
 app.get('/listings/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const listingDoc = await db.collection('listings').doc(id).get();
    if (!listingDoc.exists) {
      return res.status(404).send('Listing not found');
    }
    res.status(200).json(listingDoc.data());
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
 });
 
 app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
 });
 