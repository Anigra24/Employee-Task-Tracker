const express = require('express');

const {
    getComments,
    createComment
} = require('../controllers/commentController');

const authenticate = require('../middleware/authMiddleware');

const {
    taskIdRules,
    createCommentValidation,
    listCommentRules
} = require('../validators/commentValidators');

const router = express.Router();

router.use(authenticate);

// Retrieve comments in chronological order.
router.get(
    '/:taskId/comments',
    taskIdRules,
    listCommentRules,
    getComments
);

// Add a comment.
router.post(
    '/:taskId/comments',
    taskIdRules,
    createCommentValidation,
    createComment
);

module.exports = router;