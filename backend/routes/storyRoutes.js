const express = require('express');
const { getAllStories, createStory, deleteStory } = require('../controllers/storyController');

const router = express.Router();

// GET /api/stories - Fetch all stories
router.get('/', getAllStories);

// POST /api/stories - Save a new story
router.post('/', createStory);

// DELETE /api/stories/:id - Delete a story by ID
router.delete('/:id', deleteStory);

module.exports = router;
