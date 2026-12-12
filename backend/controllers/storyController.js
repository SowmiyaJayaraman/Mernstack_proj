const Story = require("../Models/Story");

// Get all stories
const getAllStories = async (req, res) => {
  try {
    console.log("[STORY] Fetching all stories");

    const stories = await Story.find().sort({ createdAt: -1 }).select("-__v");

    res.status(200).json({
      success: true,
      count: stories.length,
      stories,
    });
  } catch (error) {
    console.error("[STORY] Error fetching stories:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching stories",
      error: error.message,
    });
  }
};

// Create a new story
const createStory = async (req, res) => {
  try {
    const { title, genre, content } = req.body;

    console.log(`[STORY] Creating new story: ${title}`);

    // Validate required fields
    if (!title || !genre || !content) {
      return res.status(400).json({
        success: false,
        message: "Title, genre, and content are required",
      });
    }

    // Create story
    const story = await Story.create({
      title,
      genre,
      content,
    });

    console.log(`[STORY] Story created successfully with ID: ${story._id}`);

    res.status(201).json({
      success: true,
      message: "Story created successfully",
      story: {
        _id: story._id,
        title: story.title,
        genre: story.genre,
        content: story.content,
        createdAt: story.createdAt,
      },
    });
  } catch (error) {
    console.error("[STORY] Error creating story:", error);
    res.status(500).json({
      success: false,
      message: "Error creating story",
      error: error.message,
    });
  }
};

// Delete a story by ID
const deleteStory = async (req, res) => {
  try {
    const { id } = req.params;

    console.log(`[STORY] Deleting story: ${id}`);

    const story = await Story.findByIdAndDelete(id);

    if (!story) {
      return res.status(404).json({
        success: false,
        message: "Story not found",
      });
    }

    console.log(`[STORY] Story deleted successfully: ${id}`);

    res.status(200).json({
      success: true,
      message: "Story deleted successfully",
      story,
    });
  } catch (error) {
    console.error("[STORY] Error deleting story:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting story",
      error: error.message,
    });
  }
};

module.exports = {
  getAllStories,
  createStory,
  deleteStory,
};
