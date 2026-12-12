# Animora Tales Backend

A beginner-friendly Node.js and Express backend for the Animora Tales story animation project.

## Features

- REST API for story management
- MongoDB integration with Mongoose
- CORS enabled for frontend access
- Async/await error handling
- MVC folder structure for future expansion

## Backend Structure

```
backend/
  server.js
  package.json
  .env.example
  config/
    db.js
  models/
    Story.js
  controllers/
    storyController.js
  routes/
    storyRoutes.js
```

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env` file in the `backend` folder using `.env.example`:
   ```env
   MONGO_URI=mongodb://localhost:27017/animora_tales
   PORT=5000
   ```

3. Start the server:
   ```bash
   npm run dev
   ```

Server URL: `http://localhost:5000`

## API Endpoints

- `GET /api/stories` - Fetch all stories
- `POST /api/stories` - Save a new story
- `DELETE /api/stories/:id` - Delete a story by ID

## Story Model

```js
{
  title: String,
  genre: String,
  content: String,
  createdAt: Date,
}
```

## Future Ready

This backend is ready to grow with:

- login and authentication
- admin panel support
- animation generation features
- user accounts and permissions

## Notes

- Connect your frontend to `/api/stories`
- Ensure MongoDB is running before starting the server
