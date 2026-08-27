# Use a lightweight Node.js image
FROM node:18-alpine

WORKDIR /app

# Copy package config and install dependencies
COPY package*.json ./
RUN npm install

# Copy source code
COPY . .

# Expose Vite's default dev port
EXPOSE 5173

# Start Vite dev server and bind to 0.0.0.0 to make it accessible outside the container
CMD ["npm", "run", "dev", "--", "--host"]
