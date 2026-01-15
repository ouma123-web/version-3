# Multi-stage build for Apxos Backend
# C++20 + Drogon v1.9.11 on Ubuntu 22.04

# Stage 1: Build environment
FROM ubuntu:22.04 AS builder

# Set environment variables
ENV DEBIAN_FRONTEND=noninteractive
ENV TZ=UTC

# Install build dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    cmake \
    git \
    pkg-config \
    g++-12 \
    ninja-build \
    curl \
    ca-certificates \
    libjsoncpp-dev \
    uuid-dev \
    zlib1g-dev \
    libssl-dev \
    libpq-dev \
    postgresql-server-dev-all \
    libbrotli-dev \
    libboost-all-dev \
    libc-ares-dev \
    libyaml-cpp-dev \
    libgtest-dev \
    libargon2-dev \
    libhiredis-dev \
    && rm -rf /var/lib/apt/lists/*

# Set C++20 compiler
ENV CC=gcc-12
ENV CXX=g++-12

# Clone and build JWT-CPP v0.7.1 from source
RUN git config --global http.sslverify false && \
    git clone --depth 1 --branch v0.7.1 \
    https://github.com/Thalhammer/jwt-cpp.git /jwt-cpp && \
    cd /jwt-cpp && \
    # Create build directory
    mkdir build && cd build && \
    # Configure with cmake (optimized settings)
    cmake .. \
    -DCMAKE_BUILD_TYPE=Release \
    -DCMAKE_INSTALL_PREFIX=/usr/local \
    -DJWT_BUILD_EXAMPLES=OFF \
    -DJWT_BUILD_TESTS=OFF \
    -DJWT_BUILD_DOCS=OFF \
    -DJWT_EXTERNAL_PICOJSON=OFF \
    -DCMAKE_CXX_STANDARD=20 \
    -DCMAKE_CXX_STANDARD_REQUIRED=ON \
    -G Ninja && \
    # Build and install using Ninja
    ninja install && \
    ldconfig

# Clone and build Drogon v1.9.11
RUN git clone --depth 1 --branch v1.9.11 \
    https://github.com/drogonframework/drogon.git /drogon && \
    cd /drogon && \
    # Update submodules (required for Drogon)
    git submodule update --init --recursive && \
    # Create build directory
    mkdir build && cd build && \
    # Configure with cmake (optimized settings)
    cmake .. \
    -DCMAKE_BUILD_TYPE=Release \
    -DCMAKE_INSTALL_PREFIX=/usr/local \
    -DBUILD_EXAMPLES=OFF \
    -DBUILD_ORM=ON \
    -DBUILD_PLUGINS=ON \
    -DBUILD_TESTS=OFF \
    -DCMAKE_CXX_STANDARD=20 \
    -DCMAKE_CXX_STANDARD_REQUIRED=ON \
    -G Ninja && \
    # Build and install using Ninja
    ninja install && \
    ldconfig

# Download FRP server binary (v0.65.0 for Linux amd64)
RUN curl -L -o /tmp/frp.tar.gz \
    https://github.com/fatedier/frp/releases/download/v0.65.0/frp_0.65.0_linux_amd64.tar.gz && \
    tar -xzf /tmp/frp.tar.gz -C /tmp && \
    mv /tmp/frp_0.65.0_linux_amd64/frps /usr/local/bin/frps && \
    chmod +x /usr/local/bin/frps && \
    rm -rf /tmp/frp* && \
    # Verify installation
    frps --version

# Copy application source code
WORKDIR /app
COPY . .

# Build the application
RUN rm -rf build && \
    mkdir build && \
    cd build && \
    cmake .. -DCMAKE_BUILD_TYPE=Release -DCMAKE_CXX_STANDARD=20 -G Ninja && \
    ninja -j$(nproc)

# Stage 2: Runtime environment
FROM ubuntu:22.04 AS runtime

# Install runtime dependencies only
RUN apt-get update && apt-get install -y --no-install-recommends \
    libjsoncpp25 \
    libssl3 \
    libpq5 \
    libbrotli1 \
    libhiredis0.14 \
    libboost-system1.74.0 \
    libboost-filesystem1.74.0 \
    libboost-thread1.74.0 \
    libboost-chrono1.74.0 \
    libboost-atomic1.74.0 \
    libboost-date-time1.74.0 \
    libc-ares2 \
    libyaml-cpp0.7 \
    libargon2-1 \
    ca-certificates \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Create non-root user for security
RUN useradd -m -u 1000 apxos && \
    mkdir -p /app/logs && \
    chown -R apxos:apxos /app

# Copy the built application from builder stage
COPY --from=builder /app/build/apxos_backend /app/apxos_backend
COPY --from=builder /app/config/ /app/config/

# Copy FRP server binary from builder stage
COPY --from=builder /usr/local/bin/frps /usr/local/bin/frps

# Set proper permissions
RUN chown apxos:apxos /app/apxos_backend && \
    chmod +x /app/apxos_backend && \
    chmod +x /usr/local/bin/frps

# Switch to non-root user
USER apxos

# Set working directory
WORKDIR /app

# Expose the ports
EXPOSE 8080 7000 7001

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8080/health || exit 1

# Run the application
CMD ["./apxos_backend"]