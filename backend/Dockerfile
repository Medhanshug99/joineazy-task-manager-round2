# Use a lightweight Node.js image
FROM node:18-alpine

# Set the working directory in the container
WORKDIR /app

# Copy package.json and package-lock.json first to leverage Docker cache
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of the backend source code
COPY . .

# Expose the API port
EXPOSE 5000

# Use nodemon or node to start the server (npm run dev for development)
CMD ["npm", "run", "dev"]
