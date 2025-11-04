# Use a lightweight Nginx image to serve the static files
FROM nginx:alpine

# Set the working directory inside the container
WORKDIR /usr/share/nginx/html

# Remove the default Nnginx welcome page
RUN rm index.html

# Copy all project files from your local folder (the build context)
# into the Nginx web root directory.
# This is more robust than copying files one-by-one.
COPY . .

# Expose port 80 for Nginx
EXPOSE 80

# The default Nginx command will start the server
CMD ["nginx", "-g", "daemon off;"]

