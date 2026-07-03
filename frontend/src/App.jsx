
import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import BuyPage from './pages/BuyPage';
import ItemPage from './pages/ItemPage';
import SellPage from './pages/SellPage';
import EditListingPage from './pages/EditListingPage';
import NotAuthorizedPage from './pages/NotAuthorizedPage';
import Register from './auth/Register';
import Login from './auth/Login';
import Logout from './auth/Logout';
import ManageAccountPage from './pages/ManageAccountPage';
import CreateListingPage from './pages/CreateListingPage';
import ForgetPassword from './auth/ForgetPassword';
import SearchResultsPage from './pages/SearchResultsPage';



function App() {
  return (
    <Router>
      <div>
        <Routes>
          <Route path="/" element={<BuyPage />} />
          <Route path="/buy" element={<BuyPage />} />
          <Route path="/listing-details/:itemId" element={<ItemPage />} />
          <Route path="/sell" element={<SellPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/logout" element={<Logout />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forget-password" element={<ForgetPassword />} />
          <Route path="/manage-account" element={<ManageAccountPage />} />
          <Route path="/create-listing" element={<CreateListingPage />} />
          <Route path="/edit-listing/:itemId" element={<EditListingPage />} />
          <Route path="/not-authorized" element={<NotAuthorizedPage />} />
          <Route path="/search" element={<SearchResultsPage />} />

        </Routes>
      </div>
    </Router>
  );
}

export default App;
