FROM --platform=linux/amd64 node:18 AS base
# Base Image with platform dependencies

# Create app directory
WORKDIR /app

# Install app dependencies
COPY package.json /app/
COPY package-lock.json /app/
RUN npm ci --ignore-scripts

# Copy application code
COPY .  /app/

# Build application
# RUN npm run build

# --------- Release Image ---------
# FROM base AS release
# # Create app directory
# WORKDIR /app
# COPY --from=base /app/node_modules /node_modules
# COPY --from=base /app/package.json /

# Copy built application
# COPY --from=base /app/dist /dist

CMD ["npm", "run", "start"]

# FROM release AS dev

# COPY docker/wait-for.sh /
# RUN chmod +x /wait-for.sh