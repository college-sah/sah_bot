import express from "express";
import { authMiddleware } from "../middleware/authMIddleware.js";
import { createConversion, conversationList, addMessage, getMessage } from "../controllers/conversionControllers.js";

export const conversionRouter = express.Router();
conversionRouter.use(authMiddleware)

//create a conversion
conversionRouter.post('/', createConversion);

//for collection history in list forms
conversionRouter.get('/', conversationList)

//
conversionRouter.post('/:conversationId/messages', addMessage)

//get messages 
conversionRouter.get('/:conversationId', getMessage)


export default conversionRouter;