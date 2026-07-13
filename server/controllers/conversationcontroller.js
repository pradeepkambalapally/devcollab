
const Conversation = require('../models/Conversation');
const Message = require("../models/Message");

const createConversation = async (req, res) => {
    try{
        const {receiverId} = req.body;

        const existingConversation = await Conversation.findOne({
            participants : {
                $all : [req.user._id, receiverId]
            }
        });
        if(existingConversation){
            return res.status(200).json(existingConversation);
        }

        const newConversation = await Conversation.create({
            participants : [req.user._id, receiverId]
        })

        res.status(201).json(newConversation);
    }catch(error){
        console.error(error);
        return res.status(500).json({message: error.message
            
        });
    }
}

const getConversations = async (req, res) => {
    try{
        const conversations = await Conversation.find({
            participants : req.user._id
        }).populate('participants', 'username email avatar bio skills github')
        .populate('admin', 'username email')
        .populate({
            path: "lastMessage",
            populate: {
                path: "sender",
                select: "username avatar",
            },
        })
        .sort({ updatedAt : -1});

        res.status(200).json(conversations);
    }catch(error){
        return res.status(500).json({message: error.message
        });
    }
}

const createGroupConversation = async (req, res) => {
    try{
        const {participants, groupName} = req.body;
        if(!participants || participants.length < 2){
            return res.status(400).json({message: "At least 2 participants are required to create a group conversation."});
        }
        if(!groupName || groupName.trim() === ""){
            return res.status(400).json({message: "Group name is required."});
        }
        const members = [...new Set([...participants, req.user._id.toString()])];
        const newGroupConversation = await Conversation.create({
            type : "group",
            participants : members,
            groupName : groupName,
            admin : req.user._id
        });

        const populatedGroupConversation = await Conversation.findById(newGroupConversation._id)
        .populate('participants', 'username email avatar bio skills github')
        .populate('admin', 'username email avatar bio skills github');

        res.status(201).json(populatedGroupConversation);
    }catch(error){
        console.error(error);
        return res.status(500).json({message: error.message});
    }
}

const renameGroupConversation = async (req, res) => {

    try{
        const {conversationId} = req.params;
        const {newGroupName} = req.body;
        if(!newGroupName || newGroupName.trim() === ""){
            return res.status(400).json({message: "New group name is required."});
        }
        if (conversation.groupName === newGroupName.trim()) {
            return res.status(400).json({ message: "Group already has this name."});
        }
        const conversation = await Conversation.findById(conversationId);

        if(!conversation){
            return res.status(404).json({message: "Conversation not found."});
        }

        if(conversation.type !== "group"){
            return res.status(400).json({message: "Only group conversations can be renamed."});
        }

        if(conversation.admin.toString() !== req.user._id.toString()){
            return res.status(403).json({message: "Only the group admin can rename the group."});
        }

        conversation.groupName = newGroupName.trim();

        await conversation.save();

        const updatedConversation = await Conversation.findById(conversationId)
        .populate('participants', 'username email avatar bio skills github')
        .populate('admin', 'username email avatar bio skills github');
        return res.status(200).json(updatedConversation);
    }catch(error){
        console.error(error);
        return res.status(500).json({message: error.message});
    }
}


const addMemberToGroupConversation = async (req, res) => {
    try{
        const { conversationId } = req.params;
        const { userId } = req.body;
        if(!userId){
            return res.status(400).json({message: "User ID is required to add a member."});
        }
        const conversation = await Conversation.findById(conversationId);

        if(!conversation){
            return res.status(404).json({message: "Conversation not found."});
        }

        if(conversation.type !== "group"){
            return res.status(400).json({message: "Only group conversations can have members added."});
        }

        if(conversation.admin.toString() !== req.user._id.toString()){
            return res.status(403).json({message: "Only the group admin can add members."});
        }

        const user = await User.findById(userId);
        if(!user){
            return res.status(404).json({message: "User not found."});
        }

        const isAlreadyMember = conversation.participants.some(participantId => participantId.toString() === userId);

        if(isAlreadyMember){
            return res.status(400).json({message: "User is already a member of the group."});
        }

        conversation.participants.push(userId);
        await conversation.save();

        const updatedConversation = await Conversation.findById(conversationId)
        .populate('participants', 'username email avatar bio skills github')
        .populate('admin', 'username email avatar bio skills github');

        return res.status(200).json(updatedConversation);

    }catch(error){
        console.error(error);
        return res.status(500).json({message: error.message});
    }
}


const removeMemberFromGroupConversation = async (req, res) => {
    try{
        const { conversationId } = req.params;
        const { userId } = req.body;
        if(!userId){
            return res.status(400).json({message: "User ID is required to remove a member."});
        }
        const conversation = await Conversation.findById(conversationId);

        if(!conversation){
            return res.status(404).json({message: "Conversation not found."});
        }

        if(conversation.type !== "group"){
            return res.status(400).json({message: "Only group conversations can have members removed."});
        }

        if(conversation.admin.toString() !== req.user._id.toString()){
            return res.status(403).json({message: "Only the group admin can remove members."});
        }

        const user = await User.findById(userId);
        if(!user){
            return res.status(404).json({message: "User not found."});
        }

        const isAlreadyMember = conversation.participants.some(participantId => participantId.toString() === userId);

        if(!isAlreadyMember){
            return res.status(400).json({message: "User is not a member of the group."});
        }

        if (conversation.admin.toString() === userId) {
            return res.status(400).json({
                message: "Admin cannot remove themselves. Use Leave Group instead."
            });
        }


        conversation.participants = conversation.participants.filter(participantId => participantId.toString() !== userId);
        await conversation.save();

        const updatedConversation = await Conversation.findById(conversationId)
        .populate('participants', 'username email avatar bio skills github')
        .populate('admin', 'username email avatar bio skills github');

        return res.status(200).json(updatedConversation);

    }catch(error){
        console.error(error);
        return res.status(500).json({message: error.message});
    }
}
const leaveGroupConversation = async (req, res) => {
    try {

        const { conversationId } = req.params;

        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
            return res.status(404).json({
                message: "Conversation not found."
            });
        }

        if (conversation.type !== "group") {
            return res.status(400).json({
                message: "Only group conversations support leaving."
            });
        }

        const isMember = conversation.participants.some(
            participant =>
                participant.toString() === req.user._id.toString()
        );

        if (!isMember) {
            return res.status(400).json({
                message: "You are not a member of this group."
            });
        }

        // Remove current user
        conversation.participants =
            conversation.participants.filter(
                participant =>
                    participant.toString() !== req.user._id.toString()
            );

        // No members left -> delete group
        if (conversation.participants.length === 0) {

            await Conversation.findByIdAndDelete(conversationId);

            return res.status(200).json({
                message: "Group deleted successfully."
            });

        }

        // Admin left -> assign new admin
        if (
            conversation.admin.toString() ===
            req.user._id.toString()
        ) {
            conversation.admin =
                conversation.participants[0];
        }

        await conversation.save();

        const updatedConversation =
            await Conversation.findById(conversationId)
                .populate(
                    "participants",
                    "username email avatar bio skills github"
                )
                .populate(
                    "admin",
                    "username email avatar"
                );

        return res.status(200).json(updatedConversation);

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            message: error.message
        });

    }
};
module.exports = {
    createConversation,
    getConversations,
    createGroupConversation,
    renameGroupConversation,
    leaveGroupConversation,
    addMemberToGroupConversation,
    removeMemberFromGroupConversation
}
