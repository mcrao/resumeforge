# ResumeForge LaTeX Compilation Service
# Uses Tectonic (Rust-based LaTeX compiler) for fast, dependency-free compilation
FROM debian:bookworm-slim

# Install runtime dependencies
RUN apt-get update && apt-get install -y \
    curl \
    ca-certificates \
    python3 \
    python3-pip \
    --no-install-recommends && \
    rm -rf /var/lib/apt/lists/*

# Install Tectonic
RUN curl --proto '=https' --tlsv1.2 -fsSL https://drop.fullyjustified.net/setup.sh | sh
ENV PATH="/root/.cargo/bin:${PATH}"

# Verify Tectonic is installed
RUN tectonic --version || (curl -L https://github.com/tectonic-typesetting/tectonic/releases/latest/download/tectonic-x86_64-unknown-linux-musl.tar.gz | tar -xz -C /usr/local/bin && chmod +x /usr/local/bin/tectonic)

# Install Flask for the HTTP service
RUN pip3 install flask gunicorn --break-system-packages

WORKDIR /app

COPY server.py .

# Pre-warm Tectonic by compiling a test document
COPY warmup.tex .
RUN tectonic warmup.tex 2>/dev/null || true

EXPOSE 8080

CMD ["gunicorn", "--bind", "0.0.0.0:8080", "--workers", "2", "--timeout", "60", "server:app"]
