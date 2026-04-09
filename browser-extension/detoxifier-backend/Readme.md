# Review Log API

This is a Node.js backend project for managing review logs. It provides a RESTful API for creating, reading, updating, and deleting review log entries.

## Project Structure

project-root/
├── src/
│ ├── config/
│ │ ├── database.js
│ │ └── app.js
│ ├── models/
│ │ └── ReviewLog.js
│ ├── routes/
│ │ └── reviewLogs.js
│ ├── services/
│ │ └── reviewLogService.js
│ ├── middleware/
│ │ ├── errorHandler.js
│ │ └── validateRequest.js
│ ├── utils/
│ │ └── logger.js
│ └── app.js
├── .env
├── package.json
└── README.md

## Installation

1. Clone the repository:
   ```
   git clone https://github.com/your-username/review-log-api.git
   ```
2. Install dependencies:
   ```
   cd review-log-api
   npm install
   ```
3. Create a `.env` file and set up your environment variables:
   ```
   PORT=3000
   NODE_ENV=development
   PGHOST=your-postgres-host
   PGDATABASE=your-database-name
   PGUSER=your-postgres-user
   PGPASSWORD=your-postgres-password
   ENDPOINT_ID=your-endpoint-id
   OPENAI_API_KEY=your-openai-api-key
   OPENROUTER_API_KEY=your-openrouter-api-key
   OLLAMA_BASE_URL=http://ollama:11434
   OLLAMA_MODEL=hf.co/showvikdbz/llama-3.2-3b-teacher-4o-05-13-gguf:Q8_0
   ```

## Running the Application

1. Start the server:
   ```
   docker compose up -d
   ```
2. The server will run on `http://localhost:3000`.
3. The default Docker setup also starts an `ollama` service and warms the default model by running `ollama run hf.co/showvikdbz/llama-3.2-3b-teacher-4o-05-13-gguf:Q8_0`.

## API Endpoints

### Create a Review Log

POST `/logs`

Request Body:
