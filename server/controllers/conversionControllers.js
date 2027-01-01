import { User } from "../models/user.js";
import Conversation from "../models/conversion.js";
import { ChatGoogleGenerativeAI } from '@langchain/google-genai'

import mongoose from "mongoose";
import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { isValidObjectId } from "mongoose";




const maxMessageLength = 10000;
const contextMessageLimit = 20;
let chatModel;
//getmodel
// console.log("api key is ", process.env.GEMMINI_API_KEY)
const getModel = (req, res, next) => {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        throw conversionError("api key is not set", 401, "set api key is not configured ")
    }

    if (!chatModel) {
        chatModel = new ChatGoogleGenerativeAI({
            model: "gemini-3.5-flash-lite",
            apiKey

        })

    }
    return chatModel;
}

//conversion error handler
const conversionError = (message, status, publicMessage, cause) => {
    const error = new Error(message, { cause })
    error.status = status,
        error.publicMessage = publicMessage;
    return error

}


//
const sendEvent = (res, event, data) => {
    if (res.destroyed || res.writableEnded) {
        return false;
    }

    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

    return true;
};


//serialize conversions
const serializationConversion = (conversation) => {
    return {

        id: conversation.id,
        title: conversation.title,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
        message: conversation.message.map((message) => {
            return {
                id: message.id,
                role: message.role,
                content: message.content,
                createdAt: message.createdAt
            }

        })



    }




}




///data is a come in form of chunks means stream data
const startEventStream = (res, conversation) => {
    res.status(200);

    res.set({
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "Keep-alive",
        "X-Accel-Buffering": "no"
    });

    // say user lai like in react the data come in chunks /packets
    res.flushHeaders();

    sendEvent(res, "conversation", {
        conversation: {

            id: conversation.id,
            title: conversation.title,
            createdAt: conversation.createdAt,
            updatedAt: conversation.updatedAt
        }


    });


}


//check the validation of chuk
const getChunkText = (chunk) => {
    if (!chunk || typeof chunk.content !== "string") return

    return chunk.content;
}




//ai messag, human message, history of conversion
const streamReply = async (model, message, conversation, res) => {


    let reply = "";

    try {


        const chatHistory = message.map(({ role, content }) => {
            return role === "assistant" ? new AIMessage(content) : new HumanMessage(content)
        })


        const tokenStream = await model.stream(chatHistory);

        for await (const chunk of tokenStream) {
            if (res.destroyed || res.writableEnded) return;

            const token = getChunkText(chunk);
            // console.log("token", token)
            if (token) {
                reply += token;
            }
            sendEvent(res, "token", { token });


        }

    } catch (error) {
        console.log('api stream failed', error);

        sendEvent(res, "error", {
            message: "ai  response message not generated .. plz try again",
            status: 501
        })

    }

    if (res.destroyed) return;
    const assistantReply = reply.trim();

    if (!assistantReply) {
        sendEvent(res, "error", {
            message: "AI returned an empty response",
            status: 502
        });

        res.end();
        return;
    }
    conversation.message.push({ role: "assistant", content: assistantReply });

    try {
        await conversation.save()

    } catch (error) {

        sendEvent(res, "error", {
            message: "error",
            status: 500
        })


    }

    sendEvent(res,
        "done",
        { conversation: serializationConversion(conversation) }
    )

}

//chcek user message validate
const validateMessage = (value) => {
    if (typeof value !== "string" || !value.trim() || value.trim().length > maxMessageLength) {
        return null
    }
    return value.trim()
}

export const createConversion = async (req, res, next) => {
    const content = validateMessage(req.body?.message);
    if (!content) {
        return res.status(401).json({ message: `message at least most characters ${maxMessageLength}` })
    }

    try {
        const model = getModel();
        const conversation = await Conversation.create({
            userId: req.user._id,
            title: content.slice(0, 80),
            message: [{ role: "user", content }]

        });



        startEventStream(res, conversation);

        return await streamReply(model, [{ role: "user", content }], conversation, res)
    } catch (error) {

        console.log("error", error);
        if (res.headersSent) {
            sendEvent(res, 'error', {
                message: "conversion error!..",
                status: 500
            });
        }
        res.end()

        return next(error)
    }
}



//conversion list
export const conversationList = async (req, res, next) => {
    try {

        const conversations = await Conversation.find({ userId: req.user._id }).sort({ updatedAt: -1 })




        // console.log("converation:", conversations)

        res.status(201).json({
            message: "conversation lists", conversationsList: conversations.map((conversation) => {
                return {
                    id: conversation._id.toString(),
                    title: conversation.title,
                    updatedAt: conversation.updatedAt
                }

            })
        })
    } catch (error) {
        console.log("conversation list error", error)
        next(error)
    }
}


//check is id is valid or not
const isValidId = (conversationId) => {
    return mongoose.isValidObjectId(conversationId)
}
//add message
export const addMessage = async (req, res, next) => {
    try {
        const { conversationId } = req.params;

        const content = validateMessage(req.body?.message);
        if (!content) {
            return res.status(401).json({ message: `message at least most characters ${maxMessageLength}` })
        }

        if (!isValidId(conversationId)) {
            return res.status(401).json({ message: "here this id is not a valid" })

        }

        const conversation = await Conversation.findOne({
            _id: conversationId,
            userId: req.user._id
        })

        if (!conversation) {
            return res.status(400).json({
                message: "this conversation is not found.."
            })
        }

        //get chat model
        const model = getModel();

        //history save
        const history = conversation.message
            .slice(-contextMessageLimit)
            .map(({ role, content }) => ({
                role,
                content
            }));

        conversation.message.push({ role: "user", content })
        await conversation.save()

        startEventStream(res, conversation);

        return await streamReply(model, [...history, { role: "user", content }], conversation, res)


    } catch (error) {
        console.log("error on add message", error);

        if (res.headersSent) {
            sendEvent(res, 'error', {
                message: "conversion error!..",
                status: 500
            });

            res.end()
        }


        next(error)
    }
}



//get messages

export const getMessage = async (req, res, next) => {


    try {


        const { conversationId } = req.params;
        if (!isValidId(conversationId)) {
            return res.status(401).json({ message: "here this id is not a valid" })

        }

        const conversation = await Conversation.findOne({
            _id: conversationId,
            userId: req.user._id
        })

        if (!conversation) {
            return res.status(400).json({
                message: "this conversation is not found.."
            })
        }

        return res.status(201).json({
            conversation: serializationConversion(conversation)
        })



    } catch (error) {
        console.log("error in get nessage functions", error)
        next(error)

    }




}
