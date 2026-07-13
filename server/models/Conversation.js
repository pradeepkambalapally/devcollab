
const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
    type : {
        type : String,
        enum : ['direct', 'group'],
        default : 'direct',
    },
    participants : [
        {
            type : mongoose.Schema.Types.ObjectId,
            ref : "User",
            required : true
        },
    ],
    lastMessage : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "Message",
        default : null
    },
    groupName : {
        type : String,
        trim : true,
    },
    groupAvatar : {
        url : {
            type : String,
            trim : true
        },
        public_id : {
            type : String,
        }
    },
    admin : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "User"
    }

}, {
    timestamps : true
})

module.exports = mongoose.model('Conversation', conversationSchema);