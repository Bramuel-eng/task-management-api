FROM node:18-alpine

# Create app directory
WORKDIR /usr/src/app

# Create necessary directories
RUN mkdir -p logs data

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY src/ ./src/

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nextjs -u 1001

# Change ownership of app directory
RUN chown -R nextjs:nodejs /usr/src/app
USER nextjs

# Expose port
EXPOSE 3000

# Start the application
CMD ["node", "src/app.js"]
