import express from 'express'
import { getCurrentUser, login, logout, register } from '../controllers/auth.controllers.js';
import { authMiddleware } from '../middleware/authMIddleware.js';

const router = express.Router();

//register routes
router.post('/register', register)
router.post('/login', login)
router.post('/logout', logout)
//get user acess
router.get('/me', authMiddleware, getCurrentUser)

export default router;