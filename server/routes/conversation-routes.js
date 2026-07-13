const express = require('express');
const router = express.Router();
const authmiddleware = require('../middleware/authmiddleware');
const {createConversation, getConversations, createGroupConversation, renameGroupConversation, addMemberToGroupConversation, removeMemberFromGroupConversation, leaveGroupConversation} = require('../controllers/conversationcontroller');

router.post('/',authmiddleware, createConversation);
router.get('/', authmiddleware, getConversations);
router.post('/group', authmiddleware, createGroupConversation);
router.patch('/:conversationId', authmiddleware, renameGroupConversation);
router.patch('/:conversationId/removemember', authmiddleware, removeMemberFromGroupConversation);
router.patch('/:conversationId/leave', authmiddleware, leaveGroupConversation);

module.exports = router;