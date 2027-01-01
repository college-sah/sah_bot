import mongoose from "mongoose";




const messageScema = mongoose.Schema({
    role: {
        type: String,
        enum: ["user", "assistant"],
        required: true
    },
    content: {
        type: String,
        MaxLength: 3000,
        required: true
    }

}, {
    timestamps: true
});

const conversionSchema = mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true

    },

    title: {
        type: String,
        required: true,
        maxlength: 60,
        trim: true
    },
    message: {
        type: [messageScema],
        default: []
    }

}, {
    timestamps: true
})


conversionSchema.index({ userId: 1, updatedAt: -1 });
const Conversation = mongoose.model("Conversion", conversionSchema);
export default Conversation;